import { HomeLocation, SearchHistoryEntry, WatchlistItem } from '../types';

const KEYS = {
  HOME_LOCATION: 'lfmis_india_home_location_v1',
  WATCHLIST: 'lfmis_india_watchlist_v1',
  HISTORY: 'lfmis_india_search_history_v1',
};

const MAX_HISTORY_ITEMS = 15;

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function loadHomeLocation(): HomeLocation | null {
  return safeRead<HomeLocation | null>(KEYS.HOME_LOCATION, null);
}

export function saveHomeLocation(location: HomeLocation): void {
  safeWrite(KEYS.HOME_LOCATION, location);
}

export function clearHomeLocation(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEYS.HOME_LOCATION);
  } catch {
    // Ignore storage errors cleanly
  }
}

export function loadWatchlist(): WatchlistItem[] {
  return safeRead<WatchlistItem[]>(KEYS.WATCHLIST, []);
}

export function saveWatchlist(items: WatchlistItem[]): void {
  safeWrite(KEYS.WATCHLIST, items);
}

export function makeWatchlistId(cropName: string, state: string, district: string): string {
  return `${cropName.trim().toLowerCase()}::${state.trim().toLowerCase()}::${district.trim().toLowerCase()}`;
}

export function loadSearchHistory(): SearchHistoryEntry[] {
  return safeRead<SearchHistoryEntry[]>(KEYS.HISTORY, []);
}

export function saveSearchHistory(entries: SearchHistoryEntry[]): void {
  safeWrite(KEYS.HISTORY, entries.slice(0, MAX_HISTORY_ITEMS));
}

export function clearSearchHistory(): void {
  safeWrite(KEYS.HISTORY, []);
}
