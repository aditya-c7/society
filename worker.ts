import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import type { Request, Response } from 'express';
import { createApiApp, setRuntimeEnvGetter } from './serverApp.ts';

setRuntimeEnvGetter((key: string): string | undefined => {
  const cfEnv = env as unknown as Record<string, unknown>;
  const cfVal = cfEnv?.[key];
  if (typeof cfVal === 'string') {
    return cfVal;
  }
  return typeof process !== 'undefined' && process.env ? process.env[key] : undefined;
});

function resolveRequestOrigin(req: Request): string {
  const forwardedHost = (req.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || (req.get('host') || '').split(',')[0].trim() || 'localhost';
  const isLocal =
    host.startsWith('localhost') || host.startsWith('127.0.0.1') || host.startsWith('0.0.0.0');
  const forwardedProto = (req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const proto =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : isLocal
        ? 'http'
        : 'https';
  return `${proto}://${host}`;
}

function injectAbsoluteLinkPreviewOrigin(html: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '').replace(/["<>]/g, '');
  let updated = html.replace(/content="\/og-banner\.jpg"/g, `content="${cleanOrigin}/og-banner.jpg"`);
  if (!updated.includes('property="og:url"')) {
    const extraMeta = [
      `    <link rel="canonical" href="${cleanOrigin}/" />`,
      `    <meta property="og:url" content="${cleanOrigin}/" />`,
      `    <meta property="og:image:secure_url" content="${cleanOrigin}/og-banner.jpg" />`,
    ].join('\n');
    updated = updated.replace('</head>', `${extraMeta}\n  </head>`);
  }
  return updated;
}

const app = createApiApp();

// Fallback to Cloudflare's ASSETS binding (dist/) for HTML routes and non-/api paths
app.use(async (req: Request, res: Response) => {
  const cfEnv = env as unknown as {
    ASSETS?: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<globalThis.Response>;
    };
  };
  if (!cfEnv?.ASSETS) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  try {
    const origin = resolveRequestOrigin(req);
    const assetPath = req.path === '/' ? '/index.html' : req.originalUrl;
    const assetResponse = await cfEnv.ASSETS.fetch(`${origin}${assetPath}`);
    const contentType = assetResponse.headers.get('content-type') || '';

    res.status(assetResponse.status);
    assetResponse.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower !== 'content-encoding' && lower !== 'transfer-encoding' && lower !== 'content-length') {
        res.setHeader(key, value);
      }
    });

    if (contentType.includes('text/html')) {
      const rawHtml = await assetResponse.text();
      res.send(injectAbsoluteLinkPreviewOrigin(rawHtml, origin));
      return;
    }

    const bodyBuffer = Buffer.from(await assetResponse.arrayBuffer());
    res.send(bodyBuffer);
  } catch {
    res.status(404).json({ error: 'Asset not found' });
  }
});

const PORT = 8080;
app.listen(PORT);

export default httpServerHandler({ port: PORT });
