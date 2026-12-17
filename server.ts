import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApiApp } from './serverApp.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveRequestOrigin(req: Request): string {
  const forwardedHost = (req.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || (req.get('host') || '').split(',')[0].trim();
  const envUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
  const isLocal =
    !host ||
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('0.0.0.0');

  if (isLocal && envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }

  const forwardedProto = (req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const proto =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : isLocal
        ? 'http'
        : 'https';
  return `${proto}://${host || 'localhost:3000'}`;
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

async function startServer() {
  const app = createApiApp();
  const server = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const cachedHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : null;

    app.get('/', (req: Request, res: Response) => {
      if (!cachedHtml) {
        res.status(404).send('Not found');
        return;
      }
      res.type('html').send(injectAbsoluteLinkPreviewOrigin(cachedHtml, resolveRequestOrigin(req)));
    });

    app.use(express.static(distDir, { index: false }));

    app.use((req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      if (!cachedHtml) {
        res.status(404).send('Not found');
        return;
      }
      res.type('html').send(injectAbsoluteLinkPreviewOrigin(cachedHtml, resolveRequestOrigin(req)));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
