declare module 'cloudflare:workers' {
  export interface CloudflareAssetFetcher {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<globalThis.Response>;
  }

  export interface WorkerRuntimeEnv {
    ASSETS?: CloudflareAssetFetcher;
    GROQ_API_KEY?: string;
    OPENROUTER_API_KEY?: string;
    CLOUDFLARE_ACCOUNT_ID?: string;
    CLOUDFLARE_API_TOKEN?: string;
    PRIMARY_AI_PROVIDER?: string;
    APP_URL?: string;
    [key: string]: unknown;
  }

  export const env: WorkerRuntimeEnv;
}

declare module 'cloudflare:node' {
  import type { Server } from 'node:http';

  export type HttpServerHandlerOptions = number | { port: number } | Server;

  export interface CloudflareExportedHandler {
    fetch(
      request: Request,
      env: Record<string, unknown>,
      ctx: { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void }
    ): Promise<Response>;
  }

  export function httpServerHandler(options: HttpServerHandlerOptions): CloudflareExportedHandler;
}
