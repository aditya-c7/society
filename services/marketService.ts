import {
  InterStateMarketResponse,
  MarketPriceFormData,
  MarketPriceResponse,
} from '../types';

const CLIENT_TIMEOUT_MS = 65_000;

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
): Promise<MarketPriceResponse> {
  return postJson<MarketPriceResponse>('/api/market-price', data);
}

export async function fetchInterStateOpportunities(
  data: MarketPriceFormData,
): Promise<InterStateMarketResponse> {
  return postJson<InterStateMarketResponse>('/api/export-opportunities', data);
}
