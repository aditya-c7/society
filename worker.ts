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

const app = createApiApp();

// Fallback to Cloudflare's ASSETS binding (dist/) if any non-/api route hits Express directly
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
    const host = req.get('host') || 'localhost';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    const assetResponse = await cfEnv.ASSETS.fetch(`${proto}://${host}${req.originalUrl}`);
    const bodyBuffer = Buffer.from(await assetResponse.arrayBuffer());

    res.status(assetResponse.status);
    assetResponse.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower !== 'content-encoding' && lower !== 'transfer-encoding' && lower !== 'content-length') {
        res.setHeader(key, value);
      }
    });
    res.send(bodyBuffer);
  } catch {
    res.status(404).json({ error: 'Asset not found' });
  }
});

const PORT = 8080;
app.listen(PORT);

export default httpServerHandler({ port: PORT });
