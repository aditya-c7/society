import { resolveIndianCropName } from '../constants';
import {
  InterStateMarketResponse,
  MarketPriceFormData,
  MarketPriceResponse,
} from '../types';

const CLIENT_TIMEOUT_MS = 65_000;
const PRICE_CACHE_STORAGE_KEY = 'lfmis_price_cache_v1';
const PRICE_CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_CACHED_PRICES = 20;

interface CachedPriceRecord {
  key: string;
  cachedAtMs: number;
  response: MarketPriceResponse;
}

function getIndiaIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function formatInrSimple(value: number): string {
  const rounded = Math.round(value);
  const absFormatted = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

function makePriceCacheKey(data: MarketPriceFormData): string {
  const resolved = resolveIndianCropName(data.cropName).canonical.trim().toLowerCase();
  const cropKey = resolved || data.cropName.trim().toLowerCase();
  const stateKey = data.state.trim().toLowerCase();
  const districtKey = (data.district || '').trim().toLowerCase();
  const unitKey = data.unit || 'Quintal';
  const dateKey = getIndiaIsoDate();
  return `${cropKey}::${stateKey}::${districtKey}::${unitKey}::${dateKey}`;
}

function readPriceCacheMap(): CachedPriceRecord[] {
  try {
    const raw = window.localStorage.getItem(PRICE_CACHE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter(
      (item): item is CachedPriceRecord =>
        Boolean(
          item &&
            typeof item.key === 'string' &&
            typeof item.cachedAtMs === 'number' &&
            now - item.cachedAtMs < PRICE_CACHE_TTL_MS &&
            item.response,
        ),
    );
  } catch {
    return [];
  }
}

function writePriceCacheRecord(key: string, response: MarketPriceResponse): void {
  try {
    const existing = readPriceCacheMap().filter((item) => item.key !== key);
    const next: CachedPriceRecord[] = [
      { key, cachedAtMs: Date.now(), response },
      ...existing,
    ].slice(0, MAX_CACHED_PRICES);
    window.localStorage.setItem(PRICE_CACHE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode failures cleanly
  }
}

function recomputeNetProfitLocally(
  cached: MarketPriceResponse,
  data: MarketPriceFormData,
): MarketPriceResponse {
  const qtyNum = Number(data.quantity);
  const qty = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 10;
  const avgNum = cached.livePrice?.averageNumeric ?? 0;
  const feePct =
    typeof cached.netProfit?.estimatedFeePercent === 'number' &&
    Number.isFinite(cached.netProfit.estimatedFeePercent)
      ? cached.netProfit.estimatedFeePercent
      : 3;

  const userTransportStr = String(data.transportCost ?? '').trim();
  const userTransportNum = userTransportStr !== '' ? Number(userTransportStr) : NaN;
  const transportNum =
    Number.isFinite(userTransportNum) && userTransportNum >= 0
      ? userTransportNum
      : cached.netProfit?.estimatedTransportNumeric ?? 0;

  const originalFetchedAt = cached.summary?.fetchedAt || new Date().toISOString();
  const unit = cached.summary?.unit || data.unit || 'Quintal';

  if (avgNum <= 0) {
    return {
      ...cached,
      summary: {
        ...cached.summary,
        cachedAt: originalFetchedAt,
      },
    };
  }

  const gross = Math.round(qty * avgNum);
  const fees = Math.round((gross * feePct) / 100);
  const netIncome = Math.round(gross - transportNum - fees);

  return {
    ...cached,
    summary: {
      ...cached.summary,
      cachedAt: originalFetchedAt,
    },
    netProfit: {
      ...cached.netProfit,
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

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The request timed out on a slow connection. Please try again.');
    }
    throw new Error('Unable to reach the server. Please check your mobile internet connection and try again.');
  } finally {
    window.clearTimeout(timer);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload as T;
}

export async function fetchIndianMandiPrice(
  data: MarketPriceFormData,
  options?: { forceRefresh?: boolean },
): Promise<MarketPriceResponse> {
  const cacheKey = makePriceCacheKey(data);
  const forceRefresh = Boolean(options?.forceRefresh);

  if (!forceRefresh) {
    const cachedRecord = readPriceCacheMap().find((item) => item.key === cacheKey);
    if (cachedRecord) {
      return recomputeNetProfitLocally(cachedRecord.response, data);
    }
  }

  const fresh = await postJson<MarketPriceResponse>('/api/market-price', {
    ...data,
    ...(forceRefresh ? { forceRefresh: true } : {}),
  });

  writePriceCacheRecord(cacheKey, fresh);
  return fresh;
}

export async function fetchInterStateOpportunities(
  data: MarketPriceFormData,
): Promise<InterStateMarketResponse> {
  return postJson<InterStateMarketResponse>('/api/export-opportunities', data);
}
