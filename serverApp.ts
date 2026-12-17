import express from 'express';
import type { Express, Request, Response } from 'express';
import { resolveIndianCropName } from './constants.ts';

type ProviderName = 'groq' | 'openrouter' | 'cloudflare';
type AvailabilityStatus = 'In Season' | 'Limited / Cold Storage' | 'Off-Season';

const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

const SEARCH_TIMEOUT_MS = 18_000;
const FAST_TIMEOUT_MS = 16_000;
const MODELS_DISCOVERY_TIMEOUT_MS = 8_000;

// Tier 1: Live web-search capable models (always tried across configured providers first)
const GROQ_LIVE_SEARCH_MODELS = [
  'groq/compound',
  'groq/compound-mini',
  'compound-beta',
  'compound-beta-mini',
  'openai/gpt-oss-120b',
];

const OPENROUTER_LIVE_SEARCH_MODELS = [
  'openai/gpt-4o-mini:online',
  'perplexity/sonar',
];

// Tier 2: Fast non-search fallback models (each has its own independent rate-limit bucket)
const GROQ_FAST_MODELS = [
  'llama-3.3-70b-versatile',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'llama-3.1-8b-instant',
  'moonshotai/kimi-k2-instruct',
  'qwen/qwen3-32b',
  'openai/gpt-oss-20b',
];

const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

const OPENROUTER_FAST_MODELS = [
  'openai/gpt-4o-mini',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
  'openrouter/free',
];

let cachedOpenRouterFreeModels: string[] = [];
let cachedOpenRouterModelsAt = 0;

// Ordered by lowest Neuron cost among legitimate structured-JSON capable Workers AI models:
// 1. IBM Granite 4.0 H Micro (~$0.017/$0.112 per 1M tokens)
// 2. Llama 3.1 8B Instruct FP8 Fast (~$0.045/$0.384 per 1M tokens)
// 3. Llama 3.2 3B Instruct (~$0.051/$0.335 per 1M tokens)
// 4. Llama 3.1 8B Instruct (standard fallback)
const CLOUDFLARE_CHEAP_MODELS = [
  '@cf/ibm-granite/granite-4.0-h-micro',
  '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
  '@cf/meta/llama-3.2-3b-instruct',
  '@cf/meta/llama-3.1-8b-instruct',
];

interface SeasonalCropRule {
  canonical: string;
  aliases: string[];
  peakMonths: number[]; // 1 = Jan .. 12 = Dec
  limitedMonths?: number[];
  peakLabel: string;
  offSeasonNote: string;
  limitedNote?: string;
}

// Deterministic Indian agricultural arrival calendar so no AI model can fabricate
// fake "rising" mandi trends during strict off-season months (e.g. Mango in December).
const INDIA_SEASONAL_CROPS: SeasonalCropRule[] = [
  {
    canonical: 'Mango',
    aliases: ['mango', 'aam', 'amba', 'keri', 'kairi', 'alphonso', 'hapus', 'kesar', 'dasheri', 'dussehri', 'langra', 'banganapalli', 'totapuri', 'mallika', 'badami mango', 'himayat', 'mamidi', 'mambazham', 'mavu'],
    peakMonths: [3, 4, 5, 6, 7],
    limitedMonths: [2, 8],
    peakLabel: 'March - July',
    offSeasonNote: 'Fresh Indian mangoes arrive in APMC markets primarily from March to July. Outside this window, regular market auctions do not run and only stray off-season or imported lots appear.',
    limitedNote: 'Early/late-season arrivals only. Supplies are sparse and prices vary widely by variety and region.',
  },
  {
    canonical: 'Litchi',
    aliases: ['litchi', 'lychee', 'lichi', 'shahi litchi'],
    peakMonths: [5, 6],
    limitedMonths: [7],
    peakLabel: 'May - June',
    offSeasonNote: 'Indian litchi is a short summer crop traded in APMC markets almost exclusively during May and June.',
    limitedNote: 'Tail-end litchi arrivals only; regular wholesale supply ends by early July.',
  },
  {
    canonical: 'Watermelon',
    aliases: ['watermelon', 'tarbooz', 'tarbuj', 'kalingad', 'puchakaya', 'tharpoosani', 'kallangadi'],
    peakMonths: [3, 4, 5, 6],
    limitedMonths: [2, 7],
    peakLabel: 'March - June',
    offSeasonNote: 'Watermelon is primarily a summer APMC crop in India (March - June). Winter market arrivals are minimal or absent in most districts.',
    limitedNote: 'Shoulder-season watermelon arrivals; volumes are limited outside summer months.',
  },
  {
    canonical: 'Muskmelon',
    aliases: ['muskmelon', 'kharbooza', 'kharbuja', 'kharbuj', 'karbuja', 'cantaloupe'],
    peakMonths: [3, 4, 5, 6],
    limitedMonths: [2, 7],
    peakLabel: 'March - June',
    offSeasonNote: 'Muskmelon is a summer crop in India with active APMC trading between March and June.',
    limitedNote: 'Shoulder-season muskmelon supply is limited.',
  },
  {
    canonical: 'Grapes',
    aliases: ['grape', 'grapes', 'angoor', 'angur', 'draksha', 'drakshe', 'thiratchai', 'thompson seedless'],
    peakMonths: [1, 2, 3, 4],
    limitedMonths: [12, 5],
    peakLabel: 'January - April',
    offSeasonNote: 'Fresh Indian table grapes (Nashik, Sangli, Vijayapura) are harvested and traded in markets from January to April. Monsoon/autumn months are off-season.',
    limitedNote: 'Early harvest or late cold-storage grape lots only.',
  },
  {
    canonical: 'Strawberry',
    aliases: ['strawberry', 'strawberries'],
    peakMonths: [12, 1, 2, 3, 4],
    limitedMonths: [11, 5],
    peakLabel: 'December - April',
    offSeasonNote: 'Indian strawberries (Mahabaleshwar, Panchgani, Himachal) are harvested in winter and spring (December - April) and are off-season during summer and monsoon.',
    limitedNote: 'Early or end-of-season strawberry lots with thin market volume.',
  },
  {
    canonical: 'Custard Apple',
    aliases: ['custard apple', 'sitaphal', 'sitafal', 'sharifa', 'seethaphal'],
    peakMonths: [9, 10, 11, 12],
    limitedMonths: [8, 1],
    peakLabel: 'September - December',
    offSeasonNote: 'Custard apple (Sitaphal) arrives in Indian markets from September to December and is off-season during late winter, summer, and early monsoon.',
    limitedNote: 'Early or late-season custard apple arrivals only.',
  },
  {
    canonical: 'Jamun',
    aliases: ['jamun', 'jambul', 'neredu', 'naval', 'nerale', 'java plum', 'black plum'],
    peakMonths: [5, 6, 7],
    peakLabel: 'May - July',
    offSeasonNote: 'Jamun is a short summer/early-monsoon fruit traded in Indian markets only between May and July.',
  },
  {
    canonical: 'Jackfruit',
    aliases: ['jackfruit', 'kathal', 'fanas', 'phanas', 'panasa', 'palapazham', 'halasu'],
    peakMonths: [3, 4, 5, 6, 7],
    limitedMonths: [2, 8],
    peakLabel: 'March - July',
    offSeasonNote: 'Fresh jackfruit arrives in Indian markets mainly from March to July; winter months are off-season in most states.',
    limitedNote: 'Early tender jackfruit or tail-end ripe arrivals only.',
  },
  {
    canonical: 'Kinnow / Orange',
    aliases: ['kinnow', 'nagpur orange', 'santra', 'santre', 'narangi', 'mandarin', 'orange'],
    peakMonths: [11, 12, 1, 2, 3],
    limitedMonths: [10, 4],
    peakLabel: 'November - March',
    offSeasonNote: 'Indian Kinnow and Nagpur oranges are winter citrus crops (November - March). Summer and monsoon arrivals are largely off-season or cold-stored/imported.',
    limitedNote: 'Transition-month citrus supply (early Mrig bahar or late cold storage).',
  },
  {
    canonical: 'Apple',
    aliases: ['apple', 'seb', 'safarchand', 'sufferchand', 'himachal apple', 'kashmir apple'],
    peakMonths: [8, 9, 10, 11],
    limitedMonths: [12, 1, 2, 3, 4, 5, 6, 7],
    peakLabel: 'August - November (Fresh)',
    offSeasonNote: 'Fresh Indian apples arrive from August to November; during other months markets trade CA/cold-storage Indian apples and imports.',
    limitedNote: 'Outside the August-November harvest, Indian markets primarily trade CA/cold-storage apples (Himachal/Kashmir) and imported lots.',
  },
  {
    canonical: 'Green Peas',
    aliases: ['green peas', 'matar', 'mutter', 'vatana', 'watana', 'peas', 'hara matar'],
    peakMonths: [11, 12, 1, 2, 3],
    limitedMonths: [4, 5, 6, 7, 8, 9, 10],
    peakLabel: 'November - March (Fresh Plains)',
    offSeasonNote: 'Fresh plains green peas arrive in winter (November - March); during warmer months supply is limited to hill/Himachal or frozen peas.',
    limitedNote: 'Off-peak for plains crop. Market supply is mostly hill-grown (Himachal/Uttarakhand) or cold-stored at higher rates.',
  },
  {
    canonical: 'Plum / Peach / Cherry',
    aliases: ['plum', 'peach', 'apricot', 'cherry', 'aadu', 'aloo bukhara'],
    peakMonths: [4, 5, 6, 7],
    limitedMonths: [8],
    peakLabel: 'April - July',
    offSeasonNote: 'Indian temperate stone fruits (plum, peach, apricot, cherry) arrive strictly in April - July and are off-season the rest of the year.',
    limitedNote: 'Late-season hill arrivals only.',
  },
];

interface IndiaDateContext {
  now: Date;
  month: number; // 1..12
  year: number;
  monthName: string;
  displayDate: string;
}

function getIndiaDateContext(): IndiaDateContext {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now);

  const month = Number(parts.find((p) => p.type === 'month')?.value || now.getMonth() + 1);
  const year = Number(parts.find((p) => p.type === 'year')?.value || now.getFullYear());
  const monthName = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'long',
  }).format(now);
  const displayDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  return { now, month, year, monthName, displayDate };
}

function evaluateCropSeasonality(
  cropName: string,
  month: number
): { status: AvailabilityStatus; peakMonths: string; note: string; isStrictRule: boolean } | null {
  const normalized = cropName.trim().toLowerCase();
  if (!normalized) return null;

  const matched = INDIA_SEASONAL_CROPS.find((rule) =>
    rule.aliases.some(
      (alias) =>
        normalized === alias ||
        normalized.includes(alias) ||
        alias.includes(normalized)
    )
  );
  if (!matched) return null;

  if (matched.peakMonths.includes(month)) {
    return {
      status: 'In Season',
      peakMonths: matched.peakLabel,
      note: `${matched.canonical} is currently in its active Indian APMC arrival season (${matched.peakLabel}).`,
      isStrictRule: true,
    };
  }
  if (matched.limitedMonths?.includes(month)) {
    return {
      status: 'Limited / Cold Storage',
      peakMonths: matched.peakLabel,
      note: matched.limitedNote || matched.offSeasonNote,
      isStrictRule: true,
    };
  }
  return {
    status: 'Off-Season',
    peakMonths: matched.peakLabel,
    note: matched.offSeasonNote,
    isStrictRule: true,
  };
}

interface ProviderHealthState {
  cooldownUntil: number;
  lastError: string | null;
  lastSuccessAt: number | null;
  lastModel: string | null;
}

const providerHealth: Record<ProviderName, ProviderHealthState> = {
  groq: { cooldownUntil: 0, lastError: null, lastSuccessAt: null, lastModel: null },
  openrouter: { cooldownUntil: 0, lastError: null, lastSuccessAt: null, lastModel: null },
  cloudflare: { cooldownUntil: 0, lastError: null, lastSuccessAt: null, lastModel: null },
};

let cachedGroqModelIds: string[] = [];
let cachedGroqModelsAt = 0;
let openRouterSearchDisabledUntil = 0;
let openRouterPaidDisabledUntil = 0;
const modelCooldownUntil = new Map<string, number>();
const recentFailoverEvents: Array<{ at: string; provider: ProviderName; model: string; status: number; reason: string }> = [];

function recordFailoverEvent(provider: ProviderName, model: string, status: number, reason: string): void {
  recentFailoverEvents.push({
    at: new Date().toISOString(),
    provider,
    model,
    status,
    reason: reason.slice(0, 140),
  });
  if (recentFailoverEvents.length > 20) {
    recentFailoverEvents.shift();
  }
}

type RuntimeEnvGetter = (key: string) => string | undefined;

let runtimeEnvGetter: RuntimeEnvGetter | null = null;

export function setRuntimeEnvGetter(getter: RuntimeEnvGetter): void {
  runtimeEnvGetter = getter;
}

function getEnvVar(key: string): string | undefined {
  if (runtimeEnvGetter) {
    const val = runtimeEnvGetter(key);
    if (typeof val === 'string' && val.length > 0) {
      return val;
    }
  }
  return typeof process !== 'undefined' && process.env ? process.env[key] : undefined;
}

function sanitizeEnvSecret(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '');
}

function getGroqApiKey(): string {
  return sanitizeEnvSecret(getEnvVar('GROQ_API_KEY'));
}

function getOpenRouterApiKey(): string {
  return sanitizeEnvSecret(getEnvVar('OPENROUTER_API_KEY'));
}

function getCloudflareCredentials(): { accountId: string; apiToken: string } | null {
  const accountId = sanitizeEnvSecret(getEnvVar('CLOUDFLARE_ACCOUNT_ID'));
  const apiToken = sanitizeEnvSecret(getEnvVar('CLOUDFLARE_API_TOKEN'));
  if (!accountId || !apiToken) return null;
  if (!/^[a-fA-F0-9]{16,64}$/.test(accountId)) return null;
  return { accountId, apiToken };
}

function isProviderConfigured(provider: ProviderName): boolean {
  if (provider === 'groq') return Boolean(getGroqApiKey());
  if (provider === 'openrouter') return Boolean(getOpenRouterApiKey());
  return Boolean(getCloudflareCredentials());
}

function formatProviderLabel(provider: ProviderName): string {
  if (provider === 'groq') return 'Groq';
  if (provider === 'openrouter') return 'OpenRouter';
  return 'Cloudflare Workers AI';
}

function getPreferredProviderOrder(): ProviderName[] {
  const preferred = sanitizeEnvSecret(getEnvVar('PRIMARY_AI_PROVIDER')).toLowerCase();
  if (preferred === 'openrouter') return ['openrouter', 'groq', 'cloudflare'];
  if (preferred === 'cloudflare') return ['cloudflare', 'groq', 'openrouter'];
  if (preferred === 'groq') return ['groq', 'openrouter', 'cloudflare'];

  // Sticky healthy routing: if a provider recently succeeded while another was rate-limited,
  // keep routing to the recently proven provider first to avoid hitting known TPD limits.
  const base: ProviderName[] = ['openrouter', 'groq', 'cloudflare'];
  return [...base].sort((a, b) => {
    const aSucc = providerHealth[a].lastSuccessAt || 0;
    const bSucc = providerHealth[b].lastSuccessAt || 0;
    if (aSucc !== bSucc) return bSucc - aSucc;
    return base.indexOf(a) - base.indexOf(b);
  });
}

function isProviderInCooldown(provider: ProviderName): boolean {
  return Date.now() < providerHealth[provider].cooldownUntil;
}

function markProviderSuccess(provider: ProviderName, model: string): void {
  providerHealth[provider].cooldownUntil = 0;
  providerHealth[provider].lastError = null;
  providerHealth[provider].lastSuccessAt = Date.now();
  providerHealth[provider].lastModel = model;
}

function markProviderFailure(provider: ProviderName, status: number, message: string, retryAfterMs?: number): void {
  const defaultCooldownMs =
    status === 401 || status === 403
      ? 10 * 60 * 1000
      : status === 402 || status === 429
        ? 5 * 60 * 1000
        : 60 * 1000;
  const cooldownMs = retryAfterMs ? Math.max(defaultCooldownMs, retryAfterMs) : defaultCooldownMs;
  providerHealth[provider].cooldownUntil = Date.now() + cooldownMs;
  providerHealth[provider].lastError = message;
}

function getOrderedProviders(): ProviderName[] {
  const configured = getPreferredProviderOrder().filter(isProviderConfigured);
  const healthy = configured.filter((p) => !isProviderInCooldown(p));
  const coolingDown = configured.filter((p) => isProviderInCooldown(p));
  return [...healthy, ...coolingDown];
}

function parseRetryAfterMs(response: globalThis.Response, message: string): number {
  const headerVal = response.headers.get('retry-after');
  if (headerVal) {
    const secs = Number(headerVal);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(60 * 60 * 1000, Math.max(4_000, Math.ceil(secs * 1000) + 1_500));
    }
  }

  // Parse durations such as "Please try again in 8.7s", "15m51.696s", or "1h2m3s"
  const match = message.match(/try again in\s+(?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/i);
  if (match && (match[1] || match[2] || match[3])) {
    const hours = Number(match[1] || 0);
    const mins = Number(match[2] || 0);
    const secs = Number(match[3] || 0);
    const totalMs = Math.ceil((hours * 3600 + mins * 60 + secs) * 1000);
    if (totalMs > 0) {
      return Math.min(60 * 60 * 1000, Math.max(3_000, totalMs + 1_500));
    }
  }

  // Daily token limit (TPD) fallback cooldown: 15 minutes
  if (/tokens per day|\bTPD\b/i.test(message)) {
    return 15 * 60 * 1000;
  }

  // Per-minute rate limit (RPM/TPM/OTPM) fallback cooldown: 20 seconds
  if (/per minute|\bRPM\b|\bTPM\b|\bOTPM\b/i.test(message)) {
    return 20_000;
  }

  return 60_000;
}

interface ProviderErrorPayload {
  error?: {
    message?: string;
    type?: string;
    code?: string | number;
  };
  errors?: Array<{
    code?: number;
    message?: string;
  }>;
}

class ProviderApiError extends Error {
  provider: ProviderName;
  status: number;
  retryAfterMs?: number;
  constructor(provider: ProviderName, status: number, message: string, retryAfterMs?: number) {
    super(message);
    this.provider = provider;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

async function getAvailableOpenRouterFreeModels(): Promise<string[]> {
  const now = Date.now();
  if (cachedOpenRouterFreeModels.length > 0 && now - cachedOpenRouterModelsAt < 15 * 60 * 1000) {
    return cachedOpenRouterFreeModels;
  }

  try {
    const resp = await fetch(OPENROUTER_MODELS_URL, {
      signal: AbortSignal.timeout(MODELS_DISCOVERY_TIMEOUT_MS),
    });
    if (!resp.ok) return cachedOpenRouterFreeModels;
    const json = (await resp.json().catch(() => ({}))) as {
      data?: Array<{
        id?: string;
        pricing?: { prompt?: string; completion?: string };
        context_length?: number;
      }>;
    };

    const freeIds = (json.data || [])
      .filter((m) => {
        if (!m.id) return false;
        const lower = m.id.toLowerCase();
        const isFreeSlug = lower.endsWith(':free');
        const isZeroPrice =
          Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0;
        const excluded =
          lower.startsWith('~') ||
          lower.includes('recursive/') ||
          lower.includes('muse-ember') ||
          lower.includes('scaledown/') ||
          lower.includes('particle-ai/') ||
          lower.includes('lyria') ||
          lower.includes('nemotron-3') ||
          lower.includes('vl-') ||
          lower.includes('-vl') ||
          lower.includes('vision') ||
          lower.includes('embed') ||
          lower.includes('thinking') ||
          lower.includes('reasoning') ||
          lower.includes('r1') ||
          lower.includes('qwq') ||
          lower.includes('lfm-3-1.7b');
        return (isFreeSlug || isZeroPrice) && !excluded && (m.context_length || 0) >= 16_000;
      })
      .map((m) => m.id as string);

    // Prioritize reliable direct-output JSON instruct models
    const preferredKeywords = [
      'gemma-4-31b-it',
      'gemma-4-26b',
      'openrouter/free',
      'llama-3.3-70b',
      'mistral-small',
      'gemma-3-27b',
      'qwen-2.5',
      'llama-3.2',
    ];
    const scored = [...new Set(freeIds)].sort((a, b) => {
      const aPref = preferredKeywords.findIndex((k) => a.toLowerCase().includes(k));
      const bPref = preferredKeywords.findIndex((k) => b.toLowerCase().includes(k));
      const aScore = aPref === -1 ? 20 : aPref;
      const bScore = bPref === -1 ? 20 : bPref;
      return aScore - bScore;
    });

    if (scored.length > 0) {
      cachedOpenRouterFreeModels = scored.slice(0, 8);
      cachedOpenRouterModelsAt = now;
    }
    return cachedOpenRouterFreeModels;
  } catch {
    return cachedOpenRouterFreeModels;
  }
}

async function getAvailableGroqModels(): Promise<string[]> {
  const now = Date.now();
  if (cachedGroqModelIds.length > 0 && now - cachedGroqModelsAt < 10 * 60 * 1000) {
    return cachedGroqModelIds;
  }

  const apiKey = getGroqApiKey();
  if (!apiKey) return [];

  try {
    const resp = await fetch(GROQ_MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(MODELS_DISCOVERY_TIMEOUT_MS),
    });
    if (!resp.ok) return cachedGroqModelIds;
    const json = (await resp.json().catch(() => ({}))) as { data?: Array<{ id?: string }> };
    const ids = (json.data || []).map((m) => m.id).filter((id): id is string => Boolean(id));
    if (ids.length > 0) {
      cachedGroqModelIds = ids;
      cachedGroqModelsAt = now;
    }
    return ids;
  } catch {
    return cachedGroqModelIds;
  }
}

async function pickGroqModel(priorityList: string[], fallback: string): Promise<string> {
  const available = await getAvailableGroqModels();
  if (available.length > 0) {
    const found = priorityList.find((m) => available.includes(m));
    if (found) return found;
  }
  return fallback;
}

function isFreeOpenRouterModel(model: string): boolean {
  return model.endsWith(':free') || model === 'openrouter/free';
}

function isWebSearchOpenRouterModel(model: string): boolean {
  return model.endsWith(':online') || model.startsWith('perplexity/');
}

async function callGroqChat(params: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  useBrowserSearch?: boolean;
  forceJson?: boolean;
  timeoutMs?: number;
}): Promise<string> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new ProviderApiError('groq', 500, 'GROQ_API_KEY is not configured.');
  }

  const body: Record<string, unknown> = {
    model: params.model,
    messages: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt },
    ],
    max_tokens: 2000,
  };

  if (typeof params.temperature === 'number') {
    body.temperature = params.temperature;
  }
  if (params.useBrowserSearch) {
    body.tools = [{ type: 'browser_search' }];
    body.tool_choice = 'auto';
  } else if (params.forceJson) {
    body.response_format = { type: 'json_object' };
  }

  let response: globalThis.Response;
  try {
    response = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(params.timeoutMs ?? FAST_TIMEOUT_MS),
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network or timeout error';
    throw new ProviderApiError('groq', 504, `Groq request failed: ${reason}`);
  }

  const payload = (await response.json().catch(() => ({}))) as ProviderErrorPayload & {
    choices?: Array<{ message?: { content?: string; reasoning?: string } }>;
  };

  if (!response.ok) {
    const rawMsg = payload?.error?.message || `Groq API request failed (${response.status}).`;
    if (response.status === 401 || response.status === 403) {
      throw new ProviderApiError('groq', response.status, `Groq API key error (${rawMsg}).`);
    }
    if (response.status === 429) {
      const retryMs = parseRetryAfterMs(response, rawMsg);
      throw new ProviderApiError('groq', 429, `Groq rate limit reached (${rawMsg}).`, retryMs);
    }
    throw new ProviderApiError('groq', response.status, rawMsg);
  }

  const msg = payload.choices?.[0]?.message;
  const content =
    msg?.content?.trim() ||
    (typeof msg?.reasoning === 'string' && msg.reasoning.includes('{') ? msg.reasoning : '');
  if (!content) {
    throw new ProviderApiError('groq', 502, 'Groq returned an empty response.');
  }
  return content;
}

async function callOpenRouterChat(params: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  timeoutMs?: number;
}): Promise<string> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) {
    throw new ProviderApiError('openrouter', 500, 'OPENROUTER_API_KEY is not configured.');
  }

  const isFreeModel = isFreeOpenRouterModel(params.model);
  const body: Record<string, unknown> = {
    model: params.model,
    messages: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt },
    ],
    // Keep paid model max_tokens compact so low credit balances do not trigger OpenRouter 402 pre-reservations.
    max_tokens: isFreeModel ? 2000 : 1200,
  };

  if (typeof params.temperature === 'number') {
    body.temperature = params.temperature;
  }

  const referer = sanitizeEnvSecret(getEnvVar('APP_URL')) || 'http://localhost:3000';

  let response: globalThis.Response;
  try {
    response = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': referer,
        'X-Title': "Farmer's Swag",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(params.timeoutMs ?? FAST_TIMEOUT_MS),
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network or timeout error';
    throw new ProviderApiError('openrouter', 504, `OpenRouter request failed: ${reason}`);
  }

  const payload = (await response.json().catch(() => ({}))) as ProviderErrorPayload & {
    choices?: Array<{
      message?: {
        content?: string | Array<{ type?: string; text?: string }>;
        reasoning?: string;
        reasoning_content?: string;
      };
    }>;
  };

  if (!response.ok) {
    const rawMsg = payload?.error?.message || `OpenRouter API request failed (${response.status}).`;
    if (response.status === 401 || response.status === 403) {
      throw new ProviderApiError('openrouter', response.status, `OpenRouter API key error (${rawMsg}).`);
    }
    if (response.status === 402) {
      throw new ProviderApiError('openrouter', 402, `OpenRouter insufficient credits (${rawMsg}).`);
    }
    if (response.status === 429) {
      const retryMs = parseRetryAfterMs(response, rawMsg);
      throw new ProviderApiError('openrouter', 429, `OpenRouter rate limit reached (${rawMsg}).`, retryMs);
    }
    throw new ProviderApiError('openrouter', response.status, rawMsg);
  }

  const msg = payload.choices?.[0]?.message;
  const rawContent = msg?.content;
  let content =
    typeof rawContent === 'string'
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((part) => (typeof part?.text === 'string' ? part.text : '')).join('')
        : '';

  if (!content.trim() && typeof msg?.reasoning_content === 'string' && msg.reasoning_content.includes('{')) {
    content = msg.reasoning_content;
  } else if (!content.trim() && typeof msg?.reasoning === 'string' && msg.reasoning.includes('{')) {
    content = msg.reasoning;
  }

  if (!content.trim()) {
    throw new ProviderApiError('openrouter', 502, 'OpenRouter returned an empty response.');
  }
  return content;
}

async function callCloudflareChat(params: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<string> {
  const creds = getCloudflareCredentials();
  if (!creds) {
    throw new ProviderApiError(
      'cloudflare',
      500,
      'CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are not configured.'
    );
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${creds.accountId}/ai/v1/chat/completions`;
  const body: Record<string, unknown> = {
    model: params.model,
    messages: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt },
    ],
    max_tokens: 2400,
  };

  if (typeof params.temperature === 'number') {
    body.temperature = params.temperature;
  }

  let response: globalThis.Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${creds.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(FAST_TIMEOUT_MS),
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network or timeout error';
    throw new ProviderApiError('cloudflare', 504, `Cloudflare Workers AI request failed: ${reason}`);
  }

  const payload = (await response.json().catch(() => ({}))) as ProviderErrorPayload & {
    choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
    result?: { response?: string | Record<string, unknown> };
  };

  if (!response.ok) {
    const rawMsg =
      payload?.errors?.[0]?.message ||
      payload?.error?.message ||
      `Cloudflare Workers AI request failed (${response.status}).`;
    if (response.status === 401 || response.status === 403) {
      throw new ProviderApiError('cloudflare', response.status, `Cloudflare API token error (${rawMsg}).`);
    }
    if (response.status === 429) {
      const retryMs = parseRetryAfterMs(response, rawMsg);
      throw new ProviderApiError('cloudflare', 429, `Cloudflare Workers AI rate limit reached (${rawMsg}).`, retryMs);
    }
    throw new ProviderApiError('cloudflare', response.status, rawMsg);
  }

  const openAiContent = payload.choices?.[0]?.message?.content;
  let content = '';
  if (typeof openAiContent === 'string') {
    content = openAiContent;
  } else if (Array.isArray(openAiContent)) {
    content = openAiContent.map((part) => (typeof part?.text === 'string' ? part.text : '')).join('');
  } else if (typeof payload.result?.response === 'string') {
    content = payload.result.response;
  } else if (payload.result?.response && typeof payload.result.response === 'object') {
    content = JSON.stringify(payload.result.response);
  }

  if (!content.trim()) {
    throw new ProviderApiError('cloudflare', 502, 'Cloudflare Workers AI returned an empty response.');
  }
  return content;
}

function tryParseJsonRelaxed(candidate: string): unknown {
  try {
    return JSON.parse(candidate);
  } catch {
    // Strip trailing commas before } or ] and control characters inside strings
    const cleaned = candidate
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u0000-\u001F]+/g, ' ');
    return JSON.parse(cleaned);
  }
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return tryParseJsonRelaxed(trimmed);
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch?.[1]) {
      try {
        return tryParseJsonRelaxed(fenceMatch[1].trim());
      } catch {
        // continue
      }
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return tryParseJsonRelaxed(trimmed.slice(start, end + 1));
    }
    throw new Error('Response did not contain a valid JSON object.');
  }
}

interface ModelAttempt {
  provider: ProviderName;
  model: string;
  webSearch: boolean;
}

function isGroqChatModel(modelId: string): boolean {
  const lower = modelId.toLowerCase();
  const excluded = [
    'whisper',
    'tts',
    'orpheus',
    'playai',
    'guard',
    'safeguard',
    'embed',
    'rerank',
    'moderation',
    'audio',
    'speech',
    'vision-preview',
    'allam',
  ];
  return !excluded.some((token) => lower.includes(token));
}

async function buildAttemptQueue(): Promise<ModelAttempt[]> {
  const orderedProviders = getOrderedProviders();
  const [groqAvailable, openRouterFree] = await Promise.all([
    isProviderConfigured('groq') ? getAvailableGroqModels() : Promise.resolve([]),
    isProviderConfigured('openrouter') ? getAvailableOpenRouterFreeModels() : Promise.resolve([]),
  ]);
  const now = Date.now();

  const searchTier: ModelAttempt[] = [];
  const groqFastTier: ModelAttempt[] = [];
  const cheapPaidFastTier: ModelAttempt[] = [];
  const freeFastTier: ModelAttempt[] = [];
  const cloudflareFastTier: ModelAttempt[] = [];
  const cooldownFallbackTier: ModelAttempt[] = [];

  for (const provider of orderedProviders) {
    if (provider === 'groq') {
      const searchModels =
        groqAvailable.length > 0
          ? GROQ_LIVE_SEARCH_MODELS.filter((m) => groqAvailable.includes(m))
          : ['openai/gpt-oss-120b'];
      for (const model of searchModels) {
        const attempt: ModelAttempt = { provider: 'groq', model, webSearch: true };
        if ((modelCooldownUntil.get(`groq:${model}`) || 0) <= now) {
          searchTier.push(attempt);
        } else {
          cooldownFallbackTier.push(attempt);
        }
      }

      const preferredFast =
        groqAvailable.length > 0
          ? GROQ_FAST_MODELS.filter((m) => groqAvailable.includes(m))
          : GROQ_FAST_MODELS;
      const discoveredExtraFast = groqAvailable.filter(
        (m) =>
          isGroqChatModel(m) &&
          !searchModels.includes(m) &&
          !preferredFast.includes(m)
      );
      const fastModels = [...preferredFast, ...discoveredExtraFast].slice(0, 8);
      for (const model of fastModels) {
        const attempt: ModelAttempt = { provider: 'groq', model, webSearch: false };
        if ((modelCooldownUntil.get(`groq:${model}`) || 0) <= now) {
          groqFastTier.push(attempt);
        } else {
          cooldownFallbackTier.push(attempt);
        }
      }
    } else if (provider === 'openrouter') {
      if (now >= openRouterSearchDisabledUntil && now >= openRouterPaidDisabledUntil) {
        for (const model of OPENROUTER_LIVE_SEARCH_MODELS) {
          const attempt: ModelAttempt = { provider: 'openrouter', model, webSearch: true };
          if ((modelCooldownUntil.get(`openrouter:${model}`) || 0) <= now) {
            searchTier.push(attempt);
          } else {
            cooldownFallbackTier.push(attempt);
          }
        }
      }

      // Ultra-cheap non-search gpt-4o-mini (~40x cheaper than :online search)
      if (now >= openRouterPaidDisabledUntil) {
        const cheapAttempt: ModelAttempt = { provider: 'openrouter', model: 'openai/gpt-4o-mini', webSearch: false };
        if ((modelCooldownUntil.get('openrouter:openai/gpt-4o-mini') || 0) <= now) {
          cheapPaidFastTier.push(cheapAttempt);
        }
      }

      const dynamicFreeList = [
        ...openRouterFree,
        ...OPENROUTER_FAST_MODELS.filter((m) => isFreeOpenRouterModel(m)),
      ].filter((m, idx, arr) => arr.indexOf(m) === idx);

      for (const model of dynamicFreeList.slice(0, 4)) {
        const attempt: ModelAttempt = { provider: 'openrouter', model, webSearch: false };
        if ((modelCooldownUntil.get(`openrouter:${model}`) || 0) <= now) {
          freeFastTier.push(attempt);
        }
      }
    } else if (provider === 'cloudflare') {
      if (!isProviderInCooldown('cloudflare')) {
        for (const model of CLOUDFLARE_CHEAP_MODELS) {
          const attempt: ModelAttempt = { provider: 'cloudflare', model, webSearch: false };
          if ((modelCooldownUntil.get(`cloudflare:${model}`) || 0) <= now) {
            cloudflareFastTier.push(attempt);
          }
        }
      }
    }
  }

  // Order:
  // 1. Live web-search models (OpenRouter :online, Groq compound/120b)
  // 2. Fast reliable JSON models: Groq fast models + ultra-cheap OpenRouter gpt-4o-mini
  // 3. Cloudflare cheap models (if healthy)
  // 4. Verified working OpenRouter :free models (Gemma 4 31B/26B, Nemotron Lightning, etc.)
  const activeQueue = [
    ...searchTier,
    ...groqFastTier,
    ...cheapPaidFastTier,
    ...cloudflareFastTier,
    ...freeFastTier,
  ];
  if (activeQueue.length > 0) {
    return activeQueue;
  }
  return cooldownFallbackTier.slice(0, 2);
}

async function callSingleAttempt(
  attempt: ModelAttempt,
  systemPrompt: string,
  userPrompt: string,
  temperature: number
): Promise<string> {
  if (attempt.provider === 'groq') {
    const isCompound = attempt.model.includes('compound');
    const useBrowserSearch = attempt.webSearch && attempt.model === 'openai/gpt-oss-120b';
    const forceJson =
      !isCompound &&
      !useBrowserSearch &&
      !attempt.model.includes('gpt-oss') &&
      !attempt.model.includes('qwen3');
    return callGroqChat({
      model: attempt.model,
      systemPrompt,
      userPrompt,
      useBrowserSearch,
      forceJson,
      temperature: isCompound ? undefined : temperature,
      timeoutMs: attempt.webSearch ? SEARCH_TIMEOUT_MS : FAST_TIMEOUT_MS,
    });
  }
  if (attempt.provider === 'openrouter') {
    const isFree = isFreeOpenRouterModel(attempt.model);
    return callOpenRouterChat({
      model: attempt.model,
      systemPrompt,
      userPrompt,
      temperature,
      timeoutMs: attempt.webSearch ? SEARCH_TIMEOUT_MS : isFree ? 15_000 : FAST_TIMEOUT_MS,
    });
  }
  return callCloudflareChat({
    model: attempt.model,
    systemPrompt,
    userPrompt,
    temperature,
  });
}

async function generateStructuredWithFailover<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  schemaDescription: string;
  validate?: (value: unknown) => boolean;
}): Promise<{ data: T; provider: ProviderName; model: string; groundedWithWebSearch: boolean }> {
  const configuredProviders = getOrderedProviders();
  if (configuredProviders.length === 0) {
    throw new ProviderApiError(
      'groq',
      500,
      'No AI provider credentials configured. Set GROQ_API_KEY, OPENROUTER_API_KEY, or CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN as runtime secrets.'
    );
  }

  const queue = await buildAttemptQueue();
  const formattedPrompt = `${params.userPrompt}\n\nIMPORTANT: Return ONLY a single valid JSON object (no markdown fences, no commentary outside the JSON object) matching this exact structure:\n${params.schemaDescription}`;

  const deadProvidersThisReq = new Set<ProviderName>();
  const failures: Array<{ provider: ProviderName; status: number; message: string }> = [];
  let shortestRateLimitRetry: { attempt: ModelAttempt; retryAt: number } | null = null;

  const executeAttempt = async (attempt: ModelAttempt) => {
    const rawOutput = await callSingleAttempt(
      attempt,
      params.systemPrompt,
      formattedPrompt,
      0.2
    );

    let parsed: unknown;
    try {
      parsed = extractJsonObject(rawOutput);
    } catch {
      const repairedRaw = await callSingleAttempt(
        { ...attempt, webSearch: false },
        'You convert Indian agricultural mandi research into strict, valid JSON matching the exact required schema. Output ONLY raw JSON with no markdown.',
        `Convert the following Indian APMC market research into the exact JSON structure below. Preserve all real numbers and details.\n\nSCHEMA:\n${params.schemaDescription}\n\nRESEARCH DATA:\n${rawOutput}`,
        0.1
      );
      parsed = extractJsonObject(repairedRaw);
    }

    if (params.validate && !params.validate(parsed)) {
      throw new ProviderApiError(
        attempt.provider,
        502,
        `${formatProviderLabel(attempt.provider)} returned an incomplete response.`
      );
    }

    markProviderSuccess(attempt.provider, attempt.model);
    modelCooldownUntil.delete(`${attempt.provider}:${attempt.model}`);
    return {
      data: parsed as T,
      provider: attempt.provider,
      model: attempt.model,
      groundedWithWebSearch: attempt.webSearch,
    };
  };

  for (const attempt of queue) {
    if (deadProvidersThisReq.has(attempt.provider)) continue;
    if (attempt.provider === 'openrouter') {
      const now = Date.now();
      if (isWebSearchOpenRouterModel(attempt.model) && now < openRouterSearchDisabledUntil) {
        continue;
      }
      if (!isFreeOpenRouterModel(attempt.model) && now < openRouterPaidDisabledUntil) {
        continue;
      }
    }

    try {
      return await executeAttempt(attempt);
    } catch (err) {
      const status = err instanceof ProviderApiError ? err.status : 502;
      const retryAfterMs = err instanceof ProviderApiError ? err.retryAfterMs : undefined;
      const message = err instanceof Error ? err.message : 'Provider request failed.';

      if (status === 401 || status === 403) {
        deadProvidersThisReq.add(attempt.provider);
        markProviderFailure(attempt.provider, status, message, retryAfterMs);
      } else if (status === 402 && attempt.provider === 'openrouter') {
        const isNeverPurchased = /never purchased/i.test(message);
        const isTransientInFlight = /in-flight/i.test(message);
        if (isNeverPurchased) {
          openRouterPaidDisabledUntil = Date.now() + 60 * 60 * 1000;
          openRouterSearchDisabledUntil = Date.now() + 60 * 60 * 1000;
        } else if (isWebSearchOpenRouterModel(attempt.model)) {
          openRouterSearchDisabledUntil = Date.now() + (isTransientInFlight ? 15_000 : 5 * 60 * 1000);
        } else {
          openRouterPaidDisabledUntil = Date.now() + (isTransientInFlight ? 15_000 : 10 * 60 * 1000);
        }
      } else if (status === 429 || status === 504) {
        const cooldownMs = retryAfterMs ?? 60_000;
        const retryAt = Date.now() + cooldownMs;
        modelCooldownUntil.set(`${attempt.provider}:${attempt.model}`, retryAt);
        if (status === 429 && retryAfterMs && retryAfterMs <= 45_000) {
          if (!shortestRateLimitRetry || retryAt < shortestRateLimitRetry.retryAt) {
            shortestRateLimitRetry = { attempt, retryAt };
          }
        }
      } else if (status === 502 && attempt.provider === 'openrouter' && isFreeOpenRouterModel(attempt.model)) {
        modelCooldownUntil.set(`${attempt.provider}:${attempt.model}`, Date.now() + 3 * 60 * 1000);
      }

      failures.push({ provider: attempt.provider, status, message });
      recordFailoverEvent(attempt.provider, attempt.model, status, message);
      console.log(
        `[AI Failover] ${attempt.provider}/${attempt.model} skipped (${status}): ${message.slice(0, 140)}`
      );
    }
  }

  // If every immediate attempt failed, check if a healthy fast model is just waiting briefly
  // for a per-minute output token window (OTPM) to reset (e.g. Groq qwen3.8-27b).
  if (!shortestRateLimitRetry) {
    const now = Date.now();
    for (const [key, until] of modelCooldownUntil.entries()) {
      const remaining = until - now;
      if (remaining > 0 && remaining <= 35_000) {
        const idx = key.indexOf(':');
        const provider = key.slice(0, idx) as ProviderName;
        const model = key.slice(idx + 1);
        if (!deadProvidersThisReq.has(provider)) {
          shortestRateLimitRetry = {
            attempt: { provider, model, webSearch: false },
            retryAt: until,
          };
          break;
        }
      }
    }
  }

  if (shortestRateLimitRetry) {
    const remainingMs = shortestRateLimitRetry.retryAt - Date.now();
    if (remainingMs <= 35_000) {
      if (remainingMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, remainingMs));
      }
      try {
        return await executeAttempt(shortestRateLimitRetry.attempt);
      } catch (err) {
        const status = err instanceof ProviderApiError ? err.status : 502;
        const message = err instanceof Error ? err.message : 'Retry failed.';
        failures.push({ provider: shortestRateLimitRetry.attempt.provider, status, message });
        recordFailoverEvent(shortestRateLimitRetry.attempt.provider, shortestRateLimitRetry.attempt.model, status, message);
      }
    }
  }

  // Deduplicate failure messages by provider for clean user-facing error output
  const seenProviders = new Set<ProviderName>();
  const summaryErrors = failures
    .filter((f) => {
      if (seenProviders.has(f.provider)) return false;
      seenProviders.add(f.provider);
      return true;
    })
    .map((f) => `${formatProviderLabel(f.provider)}: ${f.message}`)
    .join(' | ');

  const finalStatus = failures.every((f) => f.status === 401 || f.status === 403)
    ? 401
    : failures.every((f) => f.status === 429)
      ? 429
      : 502;

  throw new ProviderApiError(
    configuredProviders[configuredProviders.length - 1],
    finalStatus,
    `All configured AI providers failed. ${summaryErrors}`
  );
}

const INDIA_MARKET_PRICE_SCHEMA_DESC = `{
  "summary": {
    "crop": "string",
    "location": "string (e.g. Nashik, Maharashtra)"
  },
  "availability": {
    "status": "In Season" | "Limited / Cold Storage" | "Off-Season",
    "peakMonths": "string (e.g. 'Year-round' or 'March - July')",
    "note": "string (1 honest sentence on current Indian mandi arrival availability)"
  },
  "sources": ["string (actual websites/boards found in web search, e.g. 'Agmarknet', 'CommodityOnline', 'e-NAM')"],
  "livePrice": {
    "min": "string (e.g. ₹2,100)",
    "max": "string (e.g. ₹2,650)",
    "average": "string (e.g. ₹2,400)",
    "minNumeric": 2100,
    "maxNumeric": 2650,
    "averageNumeric": 2400,
    "trend": "Rising" | "Stable" | "Falling" | "Off-Season"
  },
  "priceTrend": {
    "30_DAYS": { "data": [{ "date": "string (e.g. Nov 10)", "price": 2350 }], "explanation": "string (1-2 honest sentences)" },
    "2_MONTHS": { "data": [{ "date": "string (e.g. Oct 12)", "price": 2250 }], "explanation": "string (1-2 honest sentences)" },
    "3_MONTHS": { "data": [{ "date": "string (e.g. Sep 15)", "price": 2150 }], "explanation": "string (1-2 honest sentences)" }
  },
  "marketComparison": [
    {
      "name": "string (Indian APMC / Mandi Name, e.g. Lasalgaon APMC)",
      "price": "string (e.g. ₹2,450/Quintal)",
      "numericPrice": 2450,
      "distance": "string (e.g. 22 km)",
      "isBest": true,
      "note": "string (e.g. 'Best Net Return', 'Nearest APMC', 'Highest Rate, Longer Haul')"
    }
  ],
  "recommendation": {
    "action": "Sell Now" | "Wait" | "Sell in Parts",
    "reason": "string (2-3 clear sentences explaining why)",
    "batchAdvice": "string (optional quantity-aware selling advice)",
    "storageAdvice": "string (practical grading, drying, moisture, or cold-storage guidance for Indian farmers)",
    "shelfLife": "string (e.g. '2-3 weeks in dry ventilated storage' or '3-5 days without cold chain')"
  },
  "netProfit": {
    "grossRevenue": "string (e.g. ₹24,000)",
    "estimatedTransport": "string (e.g. ₹1,200)",
    "estimatedFees": "string (e.g. ₹720)",
    "netIncome": "string (e.g. ₹22,080)",
    "estimatedTransportNumeric": 1200,
    "estimatedFeePercent": 3,
    "message": "string (1 concise sentence summarizing cost impact)"
  },
  "seasonalInsight": "string (1-2 concise sentences on current Indian Kharif/Rabi arrival patterns)"
}`;

const INDIA_INTERSTATE_SCHEMA_DESC = `{
  "isExportSuitable": true,
  "suitabilityReason": "string (1 short sentence under 16 words explaining if this quantity justifies inter-state freight)",
  "options": [
    {
      "destination": "string (Real existing Indian APMC / terminal wholesale market & city, e.g. Vashi APMC Market, Navi Mumbai)",
      "buyerType": "string (e.g. Terminal APMC Market, Wholesale Auction Yard, Processing Mill)",
      "priceRange": "string (e.g. ₹2,900 - ₹3,250 / Quintal)",
      "distance": "string (e.g. 420 km)",
      "transportNote": "string (max 8 words, e.g. 'Shared truck ~₹6,000; ~4% transit loss')"
    }
  ],
  "bestOption": {
    "destination": "string",
    "reason": "string (1 short sentence)"
  },
  "comparison": {
    "analysis": "string (MAX 2 short sentences under 30 words total: compare local rate vs best out-of-state rate minus freight, no long paragraph)",
    "recommendation": "Local" | "Inter-State"
  }
}`;

function parsePositiveRupee(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    if (!cleaned) return undefined;
    const n = Number(cleaned);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return undefined;
}

function isValidMarketPricePayload(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  if (!obj.livePrice || typeof obj.livePrice !== 'object') return false;
  if (!obj.recommendation || typeof obj.recommendation !== 'object') return false;

  const lp = obj.livePrice as Record<string, unknown>;
  const avg = parsePositiveRupee(lp.averageNumeric) ?? parsePositiveRupee(lp.average);
  const max = parsePositiveRupee(lp.maxNumeric) ?? parsePositiveRupee(lp.max);
  // Reject any response that returns ₹0 or empty prices so failover immediately tries the next model.
  return Boolean((avg && avg > 0) || (max && max > 0));
}

function isValidInterstatePayload(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.isExportSuitable === 'boolean' && Array.isArray(obj.options);
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function parseTrendDateMs(rawDate: string, refNow: Date): number | null {
  const cleaned = rawDate.trim();
  if (!cleaned) return null;

  // Match "Nov 10", "10 Nov", "Nov 10, 2026", "10 Nov 2026"
  const mdy = cleaned.match(/^([A-Za-z]+)\s+(\d{1,2})(?:[,\s]+(\d{4}))?$/);
  const dmy = cleaned.match(/^(\d{1,2})\s+([A-Za-z]+)(?:[,\s]+(\d{4}))?$/);

  let monthIdx: number | undefined;
  let dayNum: number | undefined;
  let explicitYear: number | undefined;

  if (mdy) {
    monthIdx = MONTH_INDEX[mdy[1].toLowerCase()];
    dayNum = Number(mdy[2]);
    explicitYear = mdy[3] ? Number(mdy[3]) : undefined;
  } else if (dmy) {
    dayNum = Number(dmy[1]);
    monthIdx = MONTH_INDEX[dmy[2].toLowerCase()];
    explicitYear = dmy[3] ? Number(dmy[3]) : undefined;
  }

  if (typeof monthIdx === 'number' && typeof dayNum === 'number' && dayNum >= 1 && dayNum <= 31) {
    const refYear = refNow.getFullYear();
    let candidate = new Date(explicitYear ?? refYear, monthIdx, dayNum);
    // If no explicit year was given and date appears >15 days in the future, it belongs to the previous year (e.g. Dec when today is Jan)
    if (!explicitYear && candidate.getTime() > refNow.getTime() + 15 * 86_400_000) {
      candidate = new Date(refYear - 1, monthIdx, dayNum);
    }
    return candidate.getTime();
  }

  const parsed = Date.parse(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function sanitizeTrendSeries(
  rawSeries: unknown,
  refNow: Date,
  avgNumeric: number | undefined,
  maxWindowDays: number
): { data: Array<{ date: string; price: number }>; explanation: string } {
  const obj = (rawSeries && typeof rawSeries === 'object' ? rawSeries : {}) as Record<string, unknown>;
  const explanation = typeof obj.explanation === 'string' ? obj.explanation.trim() : '';
  const rawData = Array.isArray(obj.data) ? obj.data : [];

  const maxFutureMs = refNow.getTime() + 2 * 86_400_000;
  const minPastMs = refNow.getTime() - (maxWindowDays + 20) * 86_400_000;

  const cleanedPoints: Array<{ date: string; price: number; sortMs: number | null; origIdx: number }> = [];

  rawData.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as Record<string, unknown>;
    const date = typeof item.date === 'string' ? item.date.trim() : '';
    const price = Number(item.price);
    if (!date || !Number.isFinite(price) || price <= 0) return;

    // Reject impossible outlier values when we have a known average rate
    if (avgNumeric && avgNumeric > 0 && (price > avgNumeric * 2.5 || price < avgNumeric * 0.35)) {
      return;
    }

    const sortMs = parseTrendDateMs(date, refNow);
    // Reject future dates or dates wildly outside the requested window
    if (sortMs !== null && (sortMs > maxFutureMs || sortMs < minPastMs)) {
      return;
    }

    cleanedPoints.push({ date, price: Math.round(price), sortMs, origIdx: idx });
  });

  // Sort strictly chronologically oldest -> newest when dates parse cleanly
  const allParseable = cleanedPoints.length > 0 && cleanedPoints.every((p) => p.sortMs !== null);
  if (allParseable) {
    cleanedPoints.sort((a, b) => (a.sortMs as number) - (b.sortMs as number));
  }

  // Deduplicate identical date labels (keep latest entry)
  const deduped: Array<{ date: string; price: number }> = [];
  const seenLabels = new Set<string>();
  for (const pt of cleanedPoints) {
    const key = pt.date.toLowerCase();
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    deduped.push({ date: pt.date, price: pt.price });
  }

  return { data: deduped, explanation };
}

function formatRupeeSimple(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function stripEmDashesDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return value
      .replace(/\s*—\s*/g, ' - ')
      .replace(/–/g, '-')
      .replace(/\s{2,}/g, ' ') as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripEmDashesDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = stripEmDashesDeep(v);
    }
    return out as T;
  }
  return value;
}

function normalizeAndVerifyMarketPrice(
  parsed: Record<string, unknown>,
  defaults: {
    cropName: string;
    location: string;
    unit: string;
    dateCtx: IndiaDateContext;
    groundedWithWebSearch: boolean;
  }
): Record<string, unknown> {
  const summary = (parsed.summary as Record<string, unknown>) || {};
  const livePrice = (parsed.livePrice as Record<string, unknown>) || {};
  const recommendation = (parsed.recommendation as Record<string, unknown>) || {};
  const netProfit = (parsed.netProfit as Record<string, unknown>) || {};
  const rawAvail = (parsed.availability as Record<string, unknown>) || {};
  const rawTrends = (parsed.priceTrend as Record<string, unknown>) || {};

  const cropTitle =
    typeof summary.crop === 'string' && summary.crop.trim() ? summary.crop.trim() : defaults.cropName;

  // 1. Only mark a crop strictly Off-Season based on our verified Indian crop calendar
  // so year-round traded staples (Wheat, Rice, Onion, Potato, Soybean, Cotton, etc.) are never falsely marked Off-Season.
  const seasonalRule = evaluateCropSeasonality(defaults.cropName, defaults.dateCtx.month) ||
    evaluateCropSeasonality(cropTitle, defaults.dateCtx.month);

  const finalAvailability = seasonalRule
    ? {
        status: seasonalRule.status,
        peakMonths: seasonalRule.peakMonths,
        note: seasonalRule.note,
      }
    : {
        status: 'In Season' as AvailabilityStatus,
        peakMonths:
          typeof rawAvail.peakMonths === 'string' && rawAvail.peakMonths.trim()
            ? rawAvail.peakMonths.trim()
            : 'Year-round APMC Trading',
        note:
          typeof rawAvail.note === 'string' && rawAvail.note.trim()
            ? rawAvail.note.trim()
            : 'Actively traded in Indian APMC markets.',
      };

  // 2. Verify numeric rate consistency (min <= average <= max) and parse strings if numeric fields omitted
  let minNum = parsePositiveRupee(livePrice.minNumeric) ?? parsePositiveRupee(livePrice.min);
  let maxNum = parsePositiveRupee(livePrice.maxNumeric) ?? parsePositiveRupee(livePrice.max);
  let avgNum = parsePositiveRupee(livePrice.averageNumeric) ?? parsePositiveRupee(livePrice.average);

  if (!avgNum && minNum && maxNum) {
    avgNum = Math.round((minNum + maxNum) / 2);
  } else if (!avgNum && (minNum || maxNum)) {
    avgNum = minNum || maxNum;
  }
  if (!minNum && avgNum) minNum = Math.round(avgNum * 0.9);
  if (!maxNum && avgNum) maxNum = Math.round(avgNum * 1.1);

  if (minNum && maxNum && minNum > maxNum) {
    const tmp = minNum;
    minNum = maxNum;
    maxNum = tmp;
  }
  if (minNum && maxNum && avgNum && (avgNum < minNum || avgNum > maxNum)) {
    avgNum = Math.round((minNum + maxNum) / 2);
  }

  // 3. Sanitize and verify historical price trends:
  // Suppress graphs ONLY for genuinely off-season fruits (e.g. Mango in December);
  // keep chronologically sorted, sanity-checked graphs for all active crops!
  const isOffSeason = finalAvailability.status === 'Off-Season';
  let trend30 = { data: [] as Array<{ date: string; price: number }>, explanation: '' };
  let trend60 = { data: [] as Array<{ date: string; price: number }>, explanation: '' };
  let trend90 = { data: [] as Array<{ date: string; price: number }>, explanation: '' };
  let trendUnavailableReason: string | undefined;

  if (isOffSeason) {
    trendUnavailableReason = `${cropTitle} is off-season in India during ${defaults.dateCtx.monthName} (typical APMC arrival season: ${finalAvailability.peakMonths}). Historical market trend graphs are hidden during off-season months so no fake arrival trend is shown.`;
  } else {
    trend30 = sanitizeTrendSeries(rawTrends['30_DAYS'], defaults.dateCtx.now, avgNum, 45);
    trend60 = sanitizeTrendSeries(rawTrends['2_MONTHS'], defaults.dateCtx.now, avgNum, 75);
    trend90 = sanitizeTrendSeries(rawTrends['3_MONTHS'], defaults.dateCtx.now, avgNum, 110);

    const hasAnyValidTrend =
      trend30.data.length >= 2 || trend60.data.length >= 2 || trend90.data.length >= 2;
    if (!hasAnyValidTrend) {
      trendUnavailableReason = `Historical APMC trend points were unavailable for ${cropTitle} in ${defaults.location}. Click Refresh to retry.`;
    }
  }

  const trendAvailable =
    trend30.data.length >= 2 || trend60.data.length >= 2 || trend90.data.length >= 2;

  // 4. Mathematically synchronize headline trend direction with actual plotted series (or Off-Season)
  let verifiedTrend: 'Rising' | 'Stable' | 'Falling' | 'Off-Season' =
    livePrice.trend === 'Rising' || livePrice.trend === 'Falling' || livePrice.trend === 'Stable'
      ? livePrice.trend
      : 'Stable';

  if (isOffSeason) {
    verifiedTrend = 'Off-Season';
  } else {
    const primarySeries =
      trend30.data.length >= 2
        ? trend30.data
        : trend60.data.length >= 2
          ? trend60.data
          : trend90.data;
    if (primarySeries.length >= 2) {
      const startP = primarySeries[0].price;
      const endP = primarySeries[primarySeries.length - 1].price;
      const pct = startP > 0 ? ((endP - startP) / startP) * 100 : 0;
      verifiedTrend = pct > 1.5 ? 'Rising' : pct < -1.5 ? 'Falling' : 'Stable';
    }
  }

  const rawSources = Array.isArray(parsed.sources)
    ? parsed.sources
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 60))
        .slice(0, 4)
    : [];

  return stripEmDashesDeep({
    ...parsed,
    summary: {
      crop: cropTitle,
      location:
        typeof summary.location === 'string' && summary.location.trim()
          ? summary.location.trim()
          : defaults.location,
      unit: defaults.unit,
      fetchedAt: new Date().toISOString(),
    },
    availability: finalAvailability,
    dataQuality: {
      groundedWithWebSearch: defaults.groundedWithWebSearch,
      sources: defaults.groundedWithWebSearch ? rawSources : [],
      trendAvailable,
      trendUnavailableReason,
    },
    livePrice: {
      min:
        minNum && typeof livePrice.min === 'string' && livePrice.min.trim()
          ? livePrice.min
          : minNum
            ? formatRupeeSimple(minNum)
            : typeof livePrice.min === 'string' && livePrice.min.trim()
              ? livePrice.min
              : '-',
      max:
        maxNum && typeof livePrice.max === 'string' && livePrice.max.trim()
          ? livePrice.max
          : maxNum
            ? formatRupeeSimple(maxNum)
            : typeof livePrice.max === 'string' && livePrice.max.trim()
              ? livePrice.max
              : '-',
      average:
        avgNum && typeof livePrice.average === 'string' && livePrice.average.trim()
          ? livePrice.average
          : avgNum
            ? formatRupeeSimple(avgNum)
            : typeof livePrice.average === 'string' && livePrice.average.trim()
              ? livePrice.average
              : '-',
      minNumeric: minNum,
      maxNumeric: maxNum,
      averageNumeric: avgNum,
      trend: verifiedTrend,
    },
    priceTrend: {
      '30_DAYS': trend30,
      '2_MONTHS': trend60,
      '3_MONTHS': trend90,
    },
    marketComparison: Array.isArray(parsed.marketComparison) ? parsed.marketComparison : [],
    recommendation: {
      action:
        recommendation.action === 'Sell Now' ||
        recommendation.action === 'Wait' ||
        recommendation.action === 'Sell in Parts'
          ? recommendation.action
          : 'Sell in Parts',
      reason:
        typeof recommendation.reason === 'string' && recommendation.reason.trim()
          ? recommendation.reason
          : 'Compare nearby APMC auction bids before committing your full lot.',
      batchAdvice: typeof recommendation.batchAdvice === 'string' ? recommendation.batchAdvice : undefined,
      storageAdvice: typeof recommendation.storageAdvice === 'string' ? recommendation.storageAdvice : undefined,
      shelfLife: typeof recommendation.shelfLife === 'string' ? recommendation.shelfLife : undefined,
    },
    netProfit: {
      grossRevenue: typeof netProfit.grossRevenue === 'string' ? netProfit.grossRevenue : '-',
      estimatedTransport: typeof netProfit.estimatedTransport === 'string' ? netProfit.estimatedTransport : '₹0',
      estimatedFees: typeof netProfit.estimatedFees === 'string' ? netProfit.estimatedFees : '₹0',
      netIncome: typeof netProfit.netIncome === 'string' ? netProfit.netIncome : '-',
      estimatedTransportNumeric:
        typeof netProfit.estimatedTransportNumeric === 'number'
          ? netProfit.estimatedTransportNumeric
          : undefined,
      estimatedFeePercent:
        typeof netProfit.estimatedFeePercent === 'number' ? netProfit.estimatedFeePercent : 3,
      message: typeof netProfit.message === 'string' ? netProfit.message : '',
    },
  });
}

function normalizeInterstateText(text: string): string {
  return text
    .replace(/\bmandis\b/gi, (m) => (m[0] === 'M' ? 'Markets' : 'markets'))
    .replace(/\bmandi\b/gi, (m) => (m[0] === 'M' ? 'Market' : 'market'))
    .trim();
}

function normalizeInterstatePayload(parsed: Record<string, unknown>): Record<string, unknown> {
  const comparison = (parsed.comparison as Record<string, unknown>) || {};
  const bestOption = (parsed.bestOption as Record<string, unknown>) || {};
  const rawOptions = Array.isArray(parsed.options) ? parsed.options : [];
  const options = rawOptions
    .filter((o): o is Record<string, unknown> => Boolean(o && typeof o === 'object'))
    .map((o) => ({
      destination: typeof o.destination === 'string' ? normalizeInterstateText(o.destination) : '',
      buyerType: typeof o.buyerType === 'string' ? normalizeInterstateText(o.buyerType) : '',
      priceRange: typeof o.priceRange === 'string' ? o.priceRange.trim() : '',
      distance: typeof o.distance === 'string' ? o.distance.trim() : '',
      transportNote: typeof o.transportNote === 'string' ? normalizeInterstateText(o.transportNote) : '',
    }));

  return stripEmDashesDeep({
    isExportSuitable: Boolean(parsed.isExportSuitable),
    suitabilityReason:
      typeof parsed.suitabilityReason === 'string' && parsed.suitabilityReason.trim()
        ? normalizeInterstateText(parsed.suitabilityReason)
        : 'Evaluated based on transport cost, quantity, and perishability.',
    options,
    bestOption: {
      destination: typeof bestOption.destination === 'string' ? normalizeInterstateText(bestOption.destination) : '',
      reason: typeof bestOption.reason === 'string' ? normalizeInterstateText(bestOption.reason) : '',
    },
    comparison: {
      analysis:
        typeof comparison.analysis === 'string' && comparison.analysis.trim()
          ? normalizeInterstateText(comparison.analysis)
          : 'Freight and transit loss outweigh the out-of-state price gap for this lot size.',
      recommendation: comparison.recommendation === 'Inter-State' ? 'Inter-State' : 'Local',
    },
  });
}

function sanitizeTextInput(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeNumericInput(raw: unknown, fallback = ''): string {
  if (typeof raw !== 'string' && typeof raw !== 'number') return fallback;
  const cleaned = String(raw).trim();
  if (!cleaned) return fallback;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || num > 1_000_000_000) return fallback;
  return String(num);
}

function handleRouteError(res: Response, label: string, err: unknown) {
  console.error(`${label}:`, err instanceof Error ? err.message : err);
  if (err instanceof ProviderApiError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  res.status(500).json({ error: message });
}

export function createApiApp(): Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req: Request, res: Response) => {
    const groqConfigured = isProviderConfigured('groq');
    const openRouterConfigured = isProviderConfigured('openrouter');
    const cloudflareConfigured = isProviderConfigured('cloudflare');
    const configuredCount = [groqConfigured, openRouterConfigured, cloudflareConfigured].filter(Boolean).length;
    const groqActiveModel = groqConfigured
      ? await pickGroqModel(GROQ_LIVE_SEARCH_MODELS, 'llama-3.3-70b-versatile')
      : null;

    res.json({
      ok: true,
      market: 'India',
      failoverEnabled: configuredCount >= 2,
      activeOrder: getOrderedProviders(),
      providers: {
        groq: {
          configured: groqConfigured,
          inCooldown: isProviderInCooldown('groq'),
          activeModel: groqActiveModel,
          lastModel: providerHealth.groq.lastModel,
        },
        openrouter: {
          configured: openRouterConfigured,
          inCooldown: isProviderInCooldown('openrouter'),
          lastModel: providerHealth.openrouter.lastModel,
          discoveredFreeModels: cachedOpenRouterFreeModels.length,
        },
        cloudflare: {
          configured: cloudflareConfigured,
          inCooldown: isProviderInCooldown('cloudflare'),
          primaryModel: CLOUDFLARE_CHEAP_MODELS[0],
          lastModel: providerHealth.cloudflare.lastModel,
        },
      },
    });
  });

  app.post('/api/market-price', async (req: Request, res: Response) => {
    try {
      const data = req.body ?? {};
      const state = sanitizeTextInput(data.state, 80);
      const district = sanitizeTextInput(data.district, 80);
      const rawCropName = sanitizeTextInput(data.cropName, 80);
      const quantity = sanitizeNumericInput(data.quantity, '10');
      const unit = data.unit === 'Kg' || data.unit === 'Ton' ? data.unit : 'Quintal';
      const transportCost = sanitizeNumericInput(data.transportCost, '');
      const marketDistance = sanitizeNumericInput(data.marketDistance, '');

      if (!state || !rawCropName) {
        res.status(400).json({ error: 'Please select an Indian State and enter a Crop Name.' });
        return;
      }

      const resolvedCrop = resolveIndianCropName(rawCropName);
      const canonicalCrop = resolvedCrop.canonical || rawCropName;
      const displayCrop = resolvedCrop.matchedLocal
        ? `${canonicalCrop} (${resolvedCrop.matchedLocal})`
        : canonicalCrop;

      const dateCtx = getIndiaDateContext();
      const seasonalRule =
        evaluateCropSeasonality(canonicalCrop, dateCtx.month) ||
        evaluateCropSeasonality(rawCropName, dateCtx.month);
      const locationText = district ? `${district}, ${state}, India` : `${state}, India`;

      const seasonalGuidance = seasonalRule?.status === 'Off-Season'
        ? `SEASONALITY NOTE (${dateCtx.displayDate}): ${canonicalCrop} is strictly off-season in India right now (Peak APMC arrival window: ${seasonalRule.peakMonths}). Still provide realistic off-season/cold-store wholesale reference rates in ₹ (NEVER ₹0!), honestly explain that fresh arrivals start in ${seasonalRule.peakMonths}, and return empty [] for priceTrend.*.data.`
        : seasonalRule?.status === 'Limited / Cold Storage'
          ? `SEASONALITY NOTE (${dateCtx.displayDate}): ${canonicalCrop} is in off-peak/cold-storage supply right now (Fresh peak: ${seasonalRule.peakMonths}). Provide REAL current mandi/cold-store rates in ₹ and real recent price trends.`
          : `TODAY'S DATE IN INDIA: ${dateCtx.displayDate}. ${canonicalCrop} is actively traded in Indian APMC mandis. Provide REAL current Indian APMC mandi prices in ₹ (NEVER ₹0!).`;

      const userPrompt = `
        TODAY'S DATE IN INDIA: ${dateCtx.displayDate}
        ${seasonalGuidance}

        Search for REAL, CURRENT Indian APMC mandi market prices (Agmarknet / e-NAM / CommodityOnline / state mandi boards) for:
        Crop: ${displayCrop} (farmer searched: "${rawCropName}")
        Location: ${locationText}
        Quantity to Sell: ${quantity} ${unit}
        Farmer Transport Cost Input: ${transportCost ? `₹${transportCost}` : 'Not provided (estimate realistic local tractor/tempo freight in INR)'}
        Farmer Distance Input: ${marketDistance ? `${marketDistance} km` : 'Not provided (estimate realistic distance in km)'}

        REQUIREMENTS (INDIA ONLY, STRICTLY ENGLISH):
        1. ALWAYS provide realistic, accurate positive Indian APMC mandi rates near ${district || state}, ${state} in Indian Rupees (₹) per ${unit}. NEVER return ₹0 or 0! Convert ALL prices consistently into ₹ per ${unit} (for example, if a source quotes ₹50/Kg, convert to ₹5,000/Quintal). Ensure minNumeric <= averageNumeric <= maxNumeric.
        2. Recognize Indian regional/local crop words written in English (such as Pyaaz/Kanda = Onion, Gehu/Kanak = Wheat, Dhan/Chawal = Paddy, Kapas = Cotton, Haldi = Turmeric, Aam = Mango, Tamatar = Tomato, Aloo/Batata = Potato, Bhindi = Okra, Sarson = Mustard, Chana = Gram). Return the clear English APMC crop name in summary.crop (e.g. "${displayCrop}").
        3. List real Indian agricultural market sources in "sources" (e.g. ["Agmarknet", "CommodityOnline", "e-NAM"]).
        4. Compare 3 to 4 real nearby APMC mandis. Mark ONLY ONE with "isBest": true based on best net profit after transport cost and perishability.
        5. For active crops (all grains, vegetables, pulses, oilseeds, cash crops, and in-season fruits), provide realistic historical price trends (plain positive numbers in ₹ per ${unit}, consistent with the live average), strictly ordered chronologically from OLDEST date first to NEWEST date last (ending on or before ${dateCtx.displayDate}, NEVER future dates):
           - '30_DAYS': 6 data points over the last 30 days.
           - '2_MONTHS': 6 data points over the last 60 days.
           - '3_MONTHS': 6 data points over the last 90 days.
           Keep all text fields crisp and concise (1 to 2 short sentences). Make sure livePrice.trend ("Rising", "Stable", or "Falling") matches the actual 30-day direction.
        6. Provide exact numeric values in livePrice.minNumeric, livePrice.maxNumeric, livePrice.averageNumeric, marketComparison[].numericPrice, netProfit.estimatedTransportNumeric, and netProfit.estimatedFeePercent (typical Indian APMC mandi cess + commission + hammali is 2% to 4%).
        7. Provide practical selling recommendation ("Sell Now", "Wait", or "Sell in Parts"), realistic storageAdvice, shelfLife, and seasonalInsight.
        8. Plain, clear English only. Currency in ₹ (INR), distances in km. Never use em dashes or en dashes; use commas, periods, or plain hyphens (-).
      `;

      const result = await generateStructuredWithFailover<Record<string, unknown>>({
        systemPrompt:
          'You are an accurate Indian agricultural APMC mandi market analyst. Understand all Indian regional/local crop names written in English. Always provide realistic, positive Indian APMC mandi rates in ₹ (never ₹0), chronologically accurate price trends, and practical selling/storage guidance strictly in English JSON. Never use em dashes.',
        userPrompt,
        schemaDescription: INDIA_MARKET_PRICE_SCHEMA_DESC,
        validate: isValidMarketPricePayload,
      });

      res.json(
        normalizeAndVerifyMarketPrice(result.data, {
          cropName: displayCrop,
          location: district ? `${district}, ${state}` : state,
          unit,
          dateCtx,
          groundedWithWebSearch: result.groundedWithWebSearch,
        })
      );
    } catch (err) {
      handleRouteError(res, 'Market Price API Error', err);
    }
  });

  app.post('/api/export-opportunities', async (req: Request, res: Response) => {
    try {
      const data = req.body ?? {};
      const state = sanitizeTextInput(data.state, 80);
      const district = sanitizeTextInput(data.district, 80);
      const rawCropName = sanitizeTextInput(data.cropName, 80);
      const quantity = sanitizeNumericInput(data.quantity, '10');
      const unit = data.unit === 'Kg' || data.unit === 'Ton' ? data.unit : 'Quintal';

      if (!state || !rawCropName) {
        res.status(400).json({ error: 'Please select an Indian State and enter a Crop Name.' });
        return;
      }

      const resolvedCrop = resolveIndianCropName(rawCropName);
      const canonicalCrop = resolvedCrop.canonical || rawCropName;
      const displayCrop = resolvedCrop.matchedLocal
        ? `${canonicalCrop} (${resolvedCrop.matchedLocal})`
        : canonicalCrop;

      const dateCtx = getIndiaDateContext();
      const seasonalRule =
        evaluateCropSeasonality(canonicalCrop, dateCtx.month) ||
        evaluateCropSeasonality(rawCropName, dateCtx.month);
      const seasonContext = seasonalRule
        ? `Note: Today is ${dateCtx.displayDate}. ${canonicalCrop} is currently "${seasonalRule.status}" in India (Peak: ${seasonalRule.peakMonths}).`
        : `Today's date in India: ${dateCtx.displayDate}.`;

      const userPrompt = `
        ${seasonContext}
        Search the web for INTER-STATE Indian wholesale terminal market opportunities for:
        Crop: ${displayCrop} (farmer searched: "${rawCropName}")
        Origin: ${district ? `${district}, ` : ''}${state}, India
        Quantity: ${quantity} ${unit}

        REQUIREMENTS (INDIA ONLY, STRICTLY ENGLISH, CONCISE & LEGITIMATE):
        1. List ONLY 2 to 3 real, existing major APMC / terminal wholesale markets in OTHER Indian states (such as Azadpur APMC Market Delhi, Vashi APMC Market Navi Mumbai, Yeshwanthpur APMC Market Bengaluru, Koyambedu Wholesale Market Chennai, Bowenpally Market Hyderabad, Devi Ahilya Bai Holkar Market Indore, Lasalgaon APMC Market Nashik) with realistic current ₹/${unit} price ranges and accurate highway distance in km.
        2. suitabilityReason: Write ONLY 1 short sentence (max 16 words) on whether ${quantity} ${unit} covers inter-state freight right now (${dateCtx.monthName}).
        3. transportNote per option: max 8 words (e.g. "Shared truck ~₹6,000; ~4% transit loss").
        4. comparison.analysis: Keep it VERY SHORT and to the point (MAX 2 short sentences, under 30 words total). Example style: "Local rate (~₹2,600-₹2,800) beats out-of-state options because ₹6,000-₹24,000 freight wipes out the ₹200-₹400/${unit} price gap on ${quantity} ${unit}." Do NOT write long paragraphs or repeat every city's breakdown.
        5. Set comparison.recommendation to either "Local" or "Inter-State".
        6. Use the word "Market" instead of "Mandi". Currency in ₹ (INR), distances in km. Never use em dashes or en dashes; use plain hyphens (-).
      `;

      const result = await generateStructuredWithFailover<Record<string, unknown>>({
        systemPrompt:
          'You are an honest Indian agricultural trade and inter-state market logistics analyst with live web search. Cite only real existing Indian APMC terminal markets, use the word Market instead of Mandi, and keep all explanations crisp, factual, and ultra-short. Return strictly valid English JSON matching the requested schema. Never use em dashes.',
        userPrompt,
        schemaDescription: INDIA_INTERSTATE_SCHEMA_DESC,
        validate: isValidInterstatePayload,
      });

      res.json(normalizeInterstatePayload(result.data));
    } catch (err) {
      handleRouteError(res, 'Inter-State Opportunities API Error', err);
    }
  });

  return app;
}
