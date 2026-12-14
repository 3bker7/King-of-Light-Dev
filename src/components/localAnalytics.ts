// AUD-19: privacy-safe LOCAL funnel counts only. Nothing here is
// sent anywhere: no network, no account id, no name, no free text.
// Only an allow-list of event names, a count, and the calendar day
// first/last seen on THIS device — enough to tell whether players
// reach first build / food / water, never who they are.

export const LOCAL_ANALYTICS_KEY = 'noor:local-funnel:v1';

export const LOCAL_EVENTS = [
  'session_start',
  'first_build_seen',
  'first_food_seen',
  'first_water_seen',
  'advice_locked_seen',
] as const;

export type LocalEvent = (typeof LOCAL_EVENTS)[number];

export interface LocalAnalytics {
  v: 1;
  counts: Partial<Record<LocalEvent, number>>;
  firstDay: Partial<Record<LocalEvent, string>>;
  lastDay: Partial<Record<LocalEvent, string>>;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const EVENT_SET = new Set<string>(LOCAL_EVENTS);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_COUNT = 100000;

function dayOf(nowMs: number): string {
  const d = new Date(nowMs);
  return Number.isNaN(d.getTime()) ? '1970-01-01' : d.toISOString().slice(0, 10);
}

function cleanDayMap(raw: unknown): Partial<Record<LocalEvent, string>> {
  const out: Partial<Record<LocalEvent, string>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (EVENT_SET.has(k) && typeof v === 'string' && DAY_RE.test(v)) {
      out[k as LocalEvent] = v;
    }
  }
  return out;
}

/** Drop anything not on the allow-list (old/corrupt/foreign data). */
export function sanitizeLocalAnalytics(raw: unknown): LocalAnalytics {
  const empty: LocalAnalytics = { v: 1, counts: {}, firstDay: {}, lastDay: {} };
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as Record<string, unknown>;
  const counts: Partial<Record<LocalEvent, number>> = {};
  if (r.counts && typeof r.counts === 'object') {
    for (const [k, v] of Object.entries(r.counts as Record<string, unknown>)) {
      if (EVENT_SET.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        counts[k as LocalEvent] = Math.min(MAX_COUNT, Math.floor(v));
      }
    }
  }
  return {
    v: 1,
    counts,
    firstDay: cleanDayMap(r.firstDay),
    lastDay: cleanDayMap(r.lastDay),
  };
}

export function readLocalAnalytics(
  storage: Pick<Storage, 'getItem'> | null
): LocalAnalytics {
  if (!storage) return sanitizeLocalAnalytics(null);
  try {
    const raw = storage.getItem(LOCAL_ANALYTICS_KEY);
    return sanitizeLocalAnalytics(raw ? JSON.parse(raw) : null);
  } catch {
    return sanitizeLocalAnalytics(null);
  }
}

/**
 * Record one allow-listed event on this device. `once` events keep
 * count at 1 (first-reach milestones). Returns the stored record;
 * storage failures are swallowed — measurement never breaks play.
 */
export function recordLocalEvent(
  storage: StorageLike | null,
  event: LocalEvent,
  nowMs: number = Date.now(),
  once = false
): LocalAnalytics {
  const current = readLocalAnalytics(storage);
  if (!EVENT_SET.has(event)) return current;
  const day = dayOf(nowMs);
  const already = (current.counts[event] ?? 0) > 0;
  if (!(once && already)) {
    current.counts[event] = Math.min(MAX_COUNT, (current.counts[event] ?? 0) + 1);
  }
  if (!current.firstDay[event]) current.firstDay[event] = day;
  current.lastDay[event] = day;
  if (storage) {
    try {
      storage.setItem(LOCAL_ANALYTICS_KEY, JSON.stringify(current));
    } catch {
      /* best effort only */
    }
  }
  return current;
}

export function browserLocalAnalyticsStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
