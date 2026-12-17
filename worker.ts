import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import { createApiApp, setRuntimeEnvGetter } from './serverApp.ts';
import { resolveIndianCropName } from './constants.ts';

setRuntimeEnvGetter((key: string): string | undefined => {
  const cfEnv = env as unknown as Record<string, unknown>;
  const cfVal = cfEnv?.[key];
  if (typeof cfVal === 'string') {
    return cfVal;
  }
  return typeof process !== 'undefined' && process.env ? process.env[key] : undefined;
});

const app = createApiApp();
const PORT = 8080;
app.listen(PORT);

const nodeHandler = httpServerHandler({ port: PORT });

const CACHE_TTL_SECONDS = 7200; // 2 hours

function getIndiaIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function formatInrSimple(value: number): string {
  const rounded = Math.round(value);
  const absFormatted = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

interface MarketPricePostBody {
  state?: unknown;
  district?: unknown;
  cropName?: unknown;
  quantity?: unknown;
  unit?: unknown;
  transportCost?: unknown;
  forceRefresh?: unknown;
}

function buildEdgeCacheKey(body: MarketPricePostBody): Request | null {
  const rawCrop = typeof body.cropName === 'string' ? body.cropName.trim() : '';
  const state = typeof body.state === 'string' ? body.state.trim().toLowerCase() : '';
  const district = typeof body.district === 'string' ? body.district.trim().toLowerCase() : '';
  const unit = body.unit === 'Kg' || body.unit === 'Ton' ? body.unit : 'Quintal';

  if (!rawCrop || !state) return null;

  const resolvedCrop = resolveIndianCropName(rawCrop).canonical.trim().toLowerCase() || rawCrop.toLowerCase();
  const cacheUrl = new URL('https://cloudserve.tech/__cache/market-price');
  cacheUrl.searchParams.set('crop', resolvedCrop);
  cacheUrl.searchParams.set('state', state);
  cacheUrl.searchParams.set('district', district);
  cacheUrl.searchParams.set('unit', unit);
  cacheUrl.searchParams.set('date', getIndiaIsoDate());

  return new Request(cacheUrl.toString(), { method: 'GET' });
}

function recomputeNetProfitForCaller(
  payload: Record<string, unknown>,
  body: MarketPricePostBody,
): Record<string, unknown> {
  const summary = (payload.summary as Record<string, unknown>) || {};
  const livePrice = (payload.livePrice as Record<string, unknown>) || {};
  const netProfit = (payload.netProfit as Record<string, unknown>) || {};

  const qtyRaw = Number(body.quantity);
  const qty = Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 10;

  const avgNum = typeof livePrice.averageNumeric === 'number' ? livePrice.averageNumeric : 0;
  const feePct =
    typeof netProfit.estimatedFeePercent === 'number' && Number.isFinite(netProfit.estimatedFeePercent)
      ? netProfit.estimatedFeePercent
      : 3;

  const callerTransportStr =
    typeof body.transportCost === 'string' || typeof body.transportCost === 'number'
      ? String(body.transportCost).trim()
      : '';
  const callerTransportNum = callerTransportStr !== '' ? Number(callerTransportStr) : NaN;
  const transportNum =
    Number.isFinite(callerTransportNum) && callerTransportNum >= 0
      ? callerTransportNum
      : typeof netProfit.estimatedTransportNumeric === 'number' &&
          Number.isFinite(netProfit.estimatedTransportNumeric)
        ? netProfit.estimatedTransportNumeric
        : 0;

  const fetchedAt = typeof summary.fetchedAt === 'string' ? summary.fetchedAt : new Date().toISOString();

  if (avgNum <= 0) {
    return {
      ...payload,
      summary: {
        ...summary,
        cachedAt: fetchedAt,
      },
    };
  }

  const gross = Math.round(qty * avgNum);
  const fees = Math.round((gross * feePct) / 100);
  const netIncome = Math.round(gross - transportNum - fees);
  const unit = summary.unit === 'Kg' || summary.unit === 'Ton' ? summary.unit : 'Quintal';

  return {
    ...payload,
    summary: {
      ...summary,
      cachedAt: fetchedAt,
    },
    netProfit: {
      ...netProfit,
      grossRevenue: formatInrSimple(gross),
      estimatedTransport: formatInrSimple(transportNum),
      estimatedFees: formatInrSimple(fees),
      netIncome: formatInrSimple(netIncome),
      estimatedTransportNumeric: transportNum,
      estimatedFeePercent: feePct,
      message: `Estimated for ${qty} ${unit} after ${formatInrSimple(transportNum)} transport and ${feePct}% APMC fees.`,
    },
  };
}

export default {
  async fetch(
    request: Request,
    workerEnv: Record<string, unknown>,
    ctx: { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void },
  ): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'POST' && url.pathname === '/api/market-price') {
      try {
        const edgeCache = (globalThis.caches as unknown as { default?: Cache } | undefined)?.default;
        const body = (await request.clone().json().catch(() => null)) as MarketPricePostBody | null;
        const cacheKey = body ? buildEdgeCacheKey(body) : null;
        const forceRefresh = Boolean(body?.forceRefresh);

        if (edgeCache && cacheKey && !forceRefresh) {
          const cached = await edgeCache.match(cacheKey);
          if (cached) {
            const cachedPayload = (await cached.json().catch(() => null)) as Record<string, unknown> | null;
            if (cachedPayload && body) {
              const adjusted = recomputeNetProfitForCaller(cachedPayload, body);
              return new Response(JSON.stringify(adjusted), {
                status: 200,
                headers: {
                  'Content-Type': 'application/json; charset=utf-8',
                  'Cache-Control': 'no-store',
                  'X-Cache': 'HIT',
                },
              });
            }
          }
        }

        const originResponse = await nodeHandler.fetch(request, workerEnv, ctx);

        if (edgeCache && cacheKey && originResponse.status === 200) {
          const bodyText = await originResponse.text();
          const cacheHeaders = new Headers({
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
          });
          ctx.waitUntil(
            edgeCache.put(cacheKey, new Response(bodyText, { status: 200, headers: cacheHeaders })),
          );

          const clientHeaders = new Headers(originResponse.headers);
          clientHeaders.set('Cache-Control', 'no-store');
          clientHeaders.set('X-Cache', 'MISS');

          return new Response(bodyText, {
            status: 200,
            headers: clientHeaders,
          });
        }

        return originResponse;
      } catch {
        return nodeHandler.fetch(request, workerEnv, ctx);
      }
    }

    return nodeHandler.fetch(request, workerEnv, ctx);
  },
};
