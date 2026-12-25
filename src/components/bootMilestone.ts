import { PENDING_IDENTITY_KEY } from '../game/pendingIdentity';

/**
 * Boot-milestone watchdog (fast-fix findings 4–5 = beta smoke D2/D3,
 * 2026-12-05; V3.3 green-page shortening 2026-12-10). Only the save
 * and the world's first frame gate entry. Fonts, auth restore and the
 * window load event settle in the background: none of them is needed
 * to show the welcome/guest door, and awaiting all five held the green
 * entry page for up to the old 7s cap on a slow phone/network. The auth
 * entry milestones did not — a ready event that never fired froze the
 * loading bar forever. Every awaited milestone now goes through this
 * one helper: it resolves 'ready' ONLY when the milestone genuinely
 * succeeds, 'failed' when it rejects (V3.86: a failure is never
 * counted as an achievement), and 'timeout' when the cap elapses
 * first, so the caller can open the gate with its local fallback and
 * show the player a note — without claiming the step succeeded. It
 * never rejects and never leaves the caller hanging.
 */
/**
 * V3.2637 boot-unit timing (Instinct: entry stood at 92%
 * for 31s one round and 3.2s the next on the same build;
 * 92% is 13/14 units, but no unit carried a start, end,
 * duration, or outcome, so the slow unit could not be
 * named). Attempt-memory only: performance.now() stamps
 * for every boot unit plus the two import diagnostics,
 * exposed as a snapshot for live measurement. Nothing is
 * persisted or sent, and no order, cap, percent, or
 * player-facing word changes. A timeout/failure keeps
 * its first outcome; a later genuine ready upgrades the
 * outcome and end stamp, mirroring the unit honesty law.
 */
export type BootUnitOutcome =
  'ready' | 'timeout' | 'failed' | 'pending';
export interface BootUnitTiming {
  id: string;
  startMs: number | null;
  endMs: number | null;
  durationMs: number | null;
  outcome: BootUnitOutcome;
  firstOutcome: BootUnitOutcome;
  // V3.2686: first settle = when the gate opened
  // (ready, cap timeout, or failure); late ready =
  // genuine completion after that. Instinct live
  // auth 8669ms read as player wait although the
  // 2.5s cap had opened its gate long before and
  // guest entry needs only save+world. durationMs
  // keeps its old meaning (latest genuine settle).
  firstSettleMs: number | null;
  firstDurationMs: number | null;
  lateReadyMs: number | null;
  lateReadyDurationMs: number | null;
}
export interface BootTimingRecorder {
  start: (id: string) => void;
  settle: (id: string, outcome: Exclude<BootUnitOutcome, 'pending'>) => void;
  failPending: (ids: Iterable<string>) => void;
  snapshot: () => BootUnitTiming[];
}
export function createBootTimingRecorder(
  now: () => number = () => performance.now(),
): BootTimingRecorder {
  const rows = new Map<string, BootUnitTiming>();
  const rowFor = (id: string): BootUnitTiming => {
    let row = rows.get(id);
    if (!row) {
      row = {
        id, startMs: null, endMs: null, durationMs: null,
        outcome: 'pending', firstOutcome: 'pending',
        firstSettleMs: null, firstDurationMs: null,
        lateReadyMs: null, lateReadyDurationMs: null,
      };
      rows.set(id, row);
    }
    return row;
  };
  const stamp = () => {
    const t = now();
    return Number.isFinite(t) ? t : 0;
  };
  const settle = (
    id: string,
    outcome: Exclude<BootUnitOutcome, 'pending'>,
  ) => {
    const row = rowFor(id);
    if (row.outcome === 'ready') return;
    const end = stamp();
    if (row.startMs === null) row.startMs = end;
    if (row.firstOutcome === 'pending') {
      row.firstOutcome = outcome;
      row.firstSettleMs = end;
      row.firstDurationMs = Math.max(0, end - row.startMs);
    } else if (outcome === 'ready') {
      row.lateReadyMs = end;
      row.lateReadyDurationMs = Math.max(0, end - row.startMs);
    }
    row.outcome = outcome;
    row.endMs = end;
    row.durationMs = Math.max(0, end - row.startMs);
  };
  return {
    start: (id) => {
      const row = rowFor(id);
      if (row.startMs === null && row.outcome === 'pending') {
        row.startMs = stamp();
      }
    },
    settle,
    failPending: (ids) => {
      for (const id of ids) {
        const row = rows.get(id);
        if (row && row.startMs !== null
          && row.outcome === 'pending') {
          settle(id, 'failed');
        }
      }
    },
    snapshot: () => {
      const ordered = BOOT_UNITS.map((u) => rowFor(u.id));
      const diagnostics = [...rows.values()].filter(
        (row) => !BOOT_UNITS.some((u) => u.id === row.id));
      return [...ordered, ...diagnostics].map((row) => ({ ...row }));
    },
  };
}

interface BootTimingGlobal {
  __noorBootTimingRecorder?: BootTimingRecorder;
  __noorBootTimings?: BootUnitTiming[];
}
function bootTimingRecorder(): BootTimingRecorder {
  const g = globalThis as BootTimingGlobal;
  if (!g.__noorBootTimingRecorder) {
    g.__noorBootTimingRecorder = createBootTimingRecorder();
  }
  return g.__noorBootTimingRecorder;
}
function publishBootTimings(): void {
  const g = globalThis as BootTimingGlobal;
  g.__noorBootTimings = bootTimingRecorder().snapshot();
  exposeBootResourceSnapshot();
}
export function recordBootUnitStart(id: string): void {
  bootTimingRecorder().start(id);
  publishBootTimings();
}
export function recordBootUnitSettle(
  id: string,
  outcome: Exclude<BootUnitOutcome, 'pending'>,
): void {
  bootTimingRecorder().settle(id, outcome);
  publishBootTimings();
}
export function failPendingBootUnits(ids: Iterable<string>): void {
  bootTimingRecorder().failPending(ids);
  publishBootTimings();
}
export function bootUnitTimingsSnapshot(): BootUnitTiming[] {
  return bootTimingRecorder().snapshot();
}

/**
 * V3.2739 Auth subscribe holder diagnostic only.
 * Instinct V3.2738: persistence row collapsed to
 * 0.2-0.9ms and cold auth median fell to 387.5ms,
 * but warm auth median stayed 3569.3ms with
 * subscribe 3.245-3.399s in 3/5 warm runs. The
 * installed SDK leaves two possible holders before
 * the first onAuthStateChanged callback: proactive
 * popup/redirect resolver iframe initialization on
 * mobile/Safari/iOS, or stored-user reload
 * (getIdToken + accounts:lookup). Record only the
 * class facts that separate them, in memory, with
 * no uid/email/name, nothing persisted or sent,
 * and no gate/cap/face/behaviour change. Resource
 * Timing (already exposed, query-stripped) names
 * the lookup/token/iframe durations live.
 */
export type AuthDiagnosticUaClass =
  'mobile' | 'safari' | 'desktop' | 'unknown';
export interface AuthDiagnostic {
  uaClass: AuthDiagnosticUaClass;
  redirectMarkerPresent: boolean | null;
  firstCallbackUserPresent: boolean | null;
  redirectResult: 'pending' | 'null' | 'user' | 'error';
}
export function classifyAuthDiagnosticUa(
  ua: unknown,
): AuthDiagnosticUaClass {
  const s = typeof ua === 'string' ? ua : '';
  if (!s) return 'unknown';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(s)) {
    return 'mobile';
  }
  if (/Safari/i.test(s)
    && !/Chrome|Chromium|CriOS|Edg|OPR/i.test(s)) {
    return 'safari';
  }
  return 'desktop';
}
interface AuthDiagnosticGlobal {
  __noorAuthDiagnostic?: AuthDiagnostic;
}
export function recordAuthDiagnostic(
  patch: Partial<AuthDiagnostic>,
): void {
  try {
    const g = globalThis as AuthDiagnosticGlobal;
    const current: AuthDiagnostic = g.__noorAuthDiagnostic ?? {
      uaClass: 'unknown',
      redirectMarkerPresent: null,
      firstCallbackUserPresent: null,
      redirectResult: 'pending',
    };
    const next: AuthDiagnostic = { ...current, ...patch };
    // First callback is the measured fact; later
    // sign-in/sign-out callbacks must not rewrite it.
    if (current.firstCallbackUserPresent !== null) {
      next.firstCallbackUserPresent =
        current.firstCallbackUserPresent;
    }
    g.__noorAuthDiagnostic = next;
  } catch { /* diagnostic only: never disturb entry */ }
}

/**
 * V3.2706 Resource Timing diagnostic (Instinct live V3.2703:
 * window load jumped to 34094ms once while boot units could
 * not name the resource holding it; modulepreload does not
 * block load by spec, so the holder must be measured, not
 * guessed). Attempt-memory only, computed on demand, nothing
 * persisted or sent, no gate/order/cap/player word changes.
 * Names keep origin+pathname only: query, hash and userinfo
 * are stripped unconditionally because the Firebase auth
 * iframe and Firestore channel URLs carry credentials there.
 * Non-http(s) or unparseable names are dropped, never raw.
 */
export interface BootResourceTiming {
  name: string;
  initiatorType: string;
  startTime: number;
  responseEnd: number;
  duration: number;
  transferSize: number;
  encodedBodySize: number;
  decodedBodySize: number;
}
export interface BootPendingResource {
  name: string;
  initiatorType: string;
  startTime: number;
}
export interface BootNavigationTiming {
  name: string;
  type: string;
  redirectCount: number;
  transferSize: number;
  fetchStart: number | null;
  responseStart: number | null;
  responseEnd: number | null;
  domInteractive: number | null;
  domContentLoadedEventEnd: number | null;
  loadEventEnd: number | null;
}
export interface BootResourceSnapshot {
  capturedAtMs: number;
  timeOrigin: number;
  navigation: BootNavigationTiming | null;
  resources: BootResourceTiming[];
  pending: BootPendingResource[];
  total: number;
  saturated: boolean;
}
export interface BootResourceTimingEntry {
  name?: unknown;
  initiatorType?: unknown;
  startTime?: unknown;
  responseEnd?: unknown;
  duration?: unknown;
  transferSize?: unknown;
  encodedBodySize?: unknown;
  decodedBodySize?: unknown;
  type?: unknown;
  redirectCount?: unknown;
  fetchStart?: unknown;
  responseStart?: unknown;
  domInteractive?: unknown;
  domContentLoadedEventEnd?: unknown;
  loadEventEnd?: unknown;
}
export function sanitizeBootResourceName(name: string): string {
  const raw = typeof name === 'string' ? name.trim() : '';
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return `${url.origin}${url.pathname}`;
  } catch {
    return '';
  }
}
const bootTimingNumber = (value: unknown): number => (
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : 0
);
const bootAbsoluteStamp = (
  value: unknown, timeOrigin: number,
): number | null => {
  const relative = bootTimingNumber(value);
  return relative > 0 && timeOrigin > 0 ? timeOrigin + relative : null;
};
export function bootNavigationTimingSnapshot(
  entry: BootResourceTimingEntry | null | undefined,
  timeOrigin: number,
): BootNavigationTiming | null {
  if (!entry) return null;
  const origin = bootTimingNumber(timeOrigin);
  return {
    name: sanitizeBootResourceName(
      typeof entry.name === 'string' ? entry.name : ''),
    type: typeof entry.type === 'string' ? entry.type : '',
    redirectCount: bootTimingNumber(entry.redirectCount),
    transferSize: bootTimingNumber(entry.transferSize),
    fetchStart: bootAbsoluteStamp(entry.fetchStart, origin),
    responseStart: bootAbsoluteStamp(entry.responseStart, origin),
    responseEnd: bootAbsoluteStamp(entry.responseEnd, origin),
    domInteractive: bootAbsoluteStamp(entry.domInteractive, origin),
    domContentLoadedEventEnd: bootAbsoluteStamp(
      entry.domContentLoadedEventEnd, origin),
    loadEventEnd: bootAbsoluteStamp(entry.loadEventEnd, origin),
  };
}
export function bootResourceTimingSnapshot(
  entries: Iterable<BootResourceTimingEntry>,
  navigationEntry?: BootResourceTimingEntry | null,
  timeOrigin: number = 0,
  capturedAtMs: number = 0,
): BootResourceSnapshot {
  const resources: BootResourceTiming[] = [];
  const pending: BootPendingResource[] = [];
  let total = 0;
  for (const entry of entries) {
    total += 1;
    const name = sanitizeBootResourceName(
      typeof entry?.name === 'string' ? entry.name : '');
    if (!name) continue;
    const responseEnd = entry.responseEnd;
    if (typeof responseEnd !== 'number'
      || !Number.isFinite(responseEnd) || responseEnd < 0) continue;
    const initiatorType = typeof entry.initiatorType === 'string'
      ? entry.initiatorType
      : '';
    if (responseEnd === 0) {
      pending.push({
        name, initiatorType,
        startTime: bootTimingNumber(entry.startTime),
      });
      continue;
    }
    resources.push({
      name, initiatorType,
      startTime: bootTimingNumber(entry.startTime),
      responseEnd,
      duration: bootTimingNumber(entry.duration),
      transferSize: bootTimingNumber(entry.transferSize),
      encodedBodySize: bootTimingNumber(entry.encodedBodySize),
      decodedBodySize: bootTimingNumber(entry.decodedBodySize),
    });
  }
  resources.sort((a, b) => b.responseEnd - a.responseEnd
    || b.duration - a.duration
    || a.startTime - b.startTime);
  pending.sort((a, b) => a.startTime - b.startTime);
  return {
    capturedAtMs: bootTimingNumber(capturedAtMs),
    timeOrigin: bootTimingNumber(timeOrigin),
    navigation: bootNavigationTimingSnapshot(
      navigationEntry, timeOrigin),
    resources: resources.slice(0, 40),
    pending: pending.slice(0, 40),
    total,
    saturated: total >= 300,
  };
}
interface BootResourceGlobal {
  __noorBootResourceSnapshot?: () => BootResourceSnapshot;
}
function bootResourceSnapshotNow(): BootResourceSnapshot {
  const perf = typeof performance !== 'undefined' ? performance : null;
  const entries = perf && typeof perf.getEntriesByType === 'function'
    ? perf.getEntriesByType('resource') as unknown as
      BootResourceTimingEntry[]
    : [];
  const navigation = perf && typeof perf.getEntriesByType === 'function'
    ? perf.getEntriesByType('navigation')[0] as unknown as
      BootResourceTimingEntry | undefined
    : undefined;
  return bootResourceTimingSnapshot(
    entries, navigation, perf?.timeOrigin ?? 0, perf?.now() ?? 0);
}
function exposeBootResourceSnapshot(): void {
  const g = globalThis as BootResourceGlobal;
  if (!g.__noorBootResourceSnapshot) {
    g.__noorBootResourceSnapshot = bootResourceSnapshotNow;
  }
}
try {
  if (typeof performance !== 'undefined'
    && typeof performance.setResourceTimingBufferSize === 'function') {
    performance.setResourceTimingBufferSize(300);
  }
} catch { /* diagnostic only: never disturb entry */ }

export function awaitMilestone(
  ready: Promise<unknown>,
  capMs: number,
  onLateReady?: () => void,
): Promise<'ready' | 'timeout' | 'failed'> {
  return new Promise((resolve) => {
    let settled = false;
    let timedOut = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        timedOut = true;
        resolve('timeout');
      }
    }, capMs);
    const finish = (r: 'ready' | 'failed') => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(r);
      } else if (timedOut && r === 'ready') {
        // V3.990 cold load (Instinct): the cap opened the door,
        // but the milestone then genuinely succeeded — report it
        // so the unit upgrades to done instead of staying
        // excluded forever at 92% with a permanent stumble line.
        // A late rejection never upgrades.
        timedOut = false;
        onLateReady?.();
      }
    };
    void Promise.resolve(ready).then(() => finish('ready'), () => finish('failed'));
  });
}

/**
 * V3.695 entry hang (Instinct, V3.692): existing save stuck at
 * 1/14, clean profile enters, console empty. 1/14 = screen
 * painted, app import pending; the 30s import race rejects and
 * auto-retry reads the shared sessionStorage budget — in a tab
 * session that already spent both retries, it returned false
 * forever and stranded the failed screen. The budget now resets
 * after 5 minutes: rapid retry loops stay capped at 2, a later
 * stall gets its own retries.
 */
/**
 * V3.1215 entry blocker (Instinct live V3.1205, 4 attempts): the
 * App+initializeGame chunks are ~2.4MB and re-hash every deploy, so
 * a slow connection legitimately needs >30s. Racing the import
 * against a rejecting timeout declared that failure, auto-retry
 * reloaded into the newest chunks, and the spent budget stranded
 * entry on the loading bar. Slow is not hung: past the slow mark,
 * report it once and keep awaiting the SAME import; only a real
 * rejection (stale chunk) fails entry into the retry path.
 */
export function awaitBootImport<T>(
  loading: Promise<T>,
  slowMs: number,
  onSlow?: () => void,
  hardMs: number = slowMs * 4,
): Promise<T> {
  // V3.2294 hard cap: slow is not hung, but a truly
  // hung import (Instinct live stall at 7%) awaited
  // forever after the slow warning, stranding entry
  // until manual refresh. Past the hard cap reject
  // into the existing failed screen + bounded retry;
  // a slow-but-alive download still enters.
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const slowTimer = setTimeout(() => {
      if (!settled) onSlow?.();
    }, slowMs);
    const hardTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      clearTimeout(slowTimer);
      reject(new Error('boot-import-stalled'));
    }, Math.max(hardMs, slowMs));
    loading.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(slowTimer);
        clearTimeout(hardTimer);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(slowTimer);
        clearTimeout(hardTimer);
        reject(err);
      },
    );
  });
}

/**
 * V3.2391 boot import recovery cap (Instinct live V3.2388:
 * two attempts stuck at 7% for ~62s and ~87s, entry card
 * never reached; live chunks then served in ~0.5-2s, so
 * the hang was a deploy transient). The proven defect is
 * the recovery gap: a pre-React stall retries at 20s via
 * the index watchdog, but once the boot screen paints that
 * watchdog is a no-op and a hung import waited the flat
 * 120s hard cap before auto-retry. The cap now reads the
 * real connection signal: on a fast connection an import
 * still pending at 45s is hung, not slow, so retry then;
 * known-slow or save-data keeps 120s (V3.1215 slow-alive
 * lesson); no signal (no Network Information API) gets
 * 75s. Slow warning stays at 30s on every path.
 */
export interface BootConnectionSignal {
  effectiveType?: string;
  downlink?: number;
  saveData?: boolean;
}
export function bootImportHardCapMs(
  connection: BootConnectionSignal | null | undefined,
): number {
  const downlink = connection?.downlink;
  const knownSlow = connection?.saveData === true
    || connection?.effectiveType === 'slow-2g'
    || connection?.effectiveType === '2g'
    || connection?.effectiveType === '3g'
    || (typeof downlink === 'number' && Number.isFinite(downlink)
      && downlink > 0 && downlink < 0.5);
  if (knownSlow) return 120000;
  const knownFast = connection?.effectiveType === '4g'
    || (typeof downlink === 'number' && Number.isFinite(downlink)
      && downlink >= 2);
  if (knownFast) return 45000;
  return 75000;
}

/**
 * V3.1226 boot init stall: the phased init after the import was
 * awaited with no watchdog, so a hang there stranded the waking
 * screen with no failure state and no recovery. Phases are local
 * work, not network: every reported phase resets the stall clock,
 * so a slow device that keeps progressing never false-fires
 * (V3.408 lesson), and only a full stall window with no phase at
 * all rejects into the existing honest failed screen + bounded
 * auto-retry. The save is never touched here.
 */
export function awaitBootInit<T>(
  start: (progress: (phase: string) => void) => Promise<T>,
  stallMs: number,
  onStall?: () => void,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        onStall?.();
        reject(new Error('boot-init-stalled'));
      }, stallMs);
    };
    arm();
    let running: Promise<T>;
    try {
      running = start(() => { if (!settled) arm(); });
    } catch (err) {
      settled = true;
      clearTimeout(timer);
      reject(err);
      return;
    }
    running.then(
      (value) => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } },
      (err) => { if (!settled) { settled = true; clearTimeout(timer); reject(err); } },
    );
  });
}

export function readBootCounter(
  key: string,
  session: Pick<Storage, 'getItem'> | null,
  local: Pick<Storage, 'getItem'> | null,
): number {
  // V3.2537: take the larger of both stores — a stale session
  // value (retry=2 / slow=4) shadowed fresh local counters
  // forever, stranding entry with no timer at all.
  let best = 0;
  for (const store of [session, local]) {
    try {
      const value = store?.getItem(key);
      if (value !== null && value !== undefined) {
        best = Math.max(best, parseInt(value, 10) || 0);
      }
    } catch { /* blocked store: the other one still counts */ }
  }
  return best;
}

/** V3.2537: writing a retry counter must never block the reload
 *  itself — both stores are written independently and a throw
 *  from either (or both) is swallowed here, never by the caller
 *  around location.replace. */
export function writeBootCounter(
  key: string,
  value: number,
  session: Pick<Storage, 'setItem'> | null,
  local: Pick<Storage, 'setItem'> | null,
): void {
  for (const store of [session, local]) {
    try { store?.setItem(key, String(value)); } catch { /* reload proceeds */ }
  }
}

export const BOOT_RETRY_BUDGET = 2;
export const BOOT_RETRY_RESET_MS = 5 * 60_000;
export function bootRetryDecision(
  count: number,
  lastAt: number,
  now: number,
): { allowed: boolean; nextCount: number } {
  const spent = Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0;
  // V3.2537: a future stamp (clock skew) is fresh, not a lock
  // until wall-clock catches up plus the reset window.
  const fresh = !Number.isFinite(lastAt) || lastAt <= 0 || lastAt > now
    || now - lastAt >= BOOT_RETRY_RESET_MS;
  const effective = fresh ? 0 : spent;
  if (effective >= BOOT_RETRY_BUDGET) {
    return { allowed: false, nextCount: effective };
  }
  return { allowed: true, nextCount: effective + 1 };
}

/**
 * V3.2537 slow-retry expiry: the slow counter had no timestamp
 * and never expired, and the localStorage fallback (V3.2530)
 * made a spent counter cross sessions and days — every later
 * stall inside the fast window then ended with no timer at all
 * (Instinct live V3.2535, 7% again). Same 5-minute reset law as
 * the fast budget; a legacy counter with no stamp is expired,
 * never a life sentence.
 */
export const BOOT_SLOW_RETRY_CAP = 4;
export function bootSlowRetryDecision(
  count: number,
  lastAt: number,
  now: number,
): { allowed: boolean; nextCount: number } {
  const spent = Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0;
  const fresh = !Number.isFinite(lastAt) || lastAt <= 0 || lastAt > now
    || now - lastAt >= BOOT_RETRY_RESET_MS;
  const effective = fresh ? 0 : spent;
  if (effective >= BOOT_SLOW_RETRY_CAP) {
    return { allowed: false, nextCount: effective };
  }
  return { allowed: true, nextCount: effective + 1 };
}

export type BootStepId = 'fonts' | 'save' | 'world' | 'auth' | 'page' | 'settings';

export const ESSENTIAL_BOOT_STEPS: BootStepId[] = ['save', 'world'];
export const OPTIONAL_BOOT_STEPS: BootStepId[] = ['fonts', 'auth', 'page', 'settings'];

/**
 * V3.16 realistic entry progress (owner order): five REAL stages —
 * download / internal settings / account preparation / save / world.
 * The percent is the weighted sum of genuinely settled milestones
 * only: no timer, no fake jump to 100 (save+world alone = 45%).
 * 100 means every real step settled. While the bar is up the game
 * actually prepares internal settings (prepareInternalSettings) and
 * the account session (auth restore) in parallel.
 */
export interface BootStage {
  id: 'download' | 'settings' | 'account' | 'save' | 'world';
  label: string;
  steps: BootStepId[];
  weight: number;
}
export const BOOT_STAGES: BootStage[] = [
  { id: 'download', label: 'نفتح أبواب المملكة', steps: ['page', 'fonts'], weight: 20 },
  { id: 'settings', label: 'نرتب شؤون المملكة', steps: ['settings'], weight: 15 },
  { id: 'account', label: 'نستعيد صلتك بالمملكة', steps: ['auth'], weight: 20 },
  { id: 'save', label: 'نستعيد آخر عهدك', steps: ['save'], weight: 20 },
  { id: 'world', label: 'تستيقظ المدينة', steps: ['world'], weight: 25 },
];
/** Per-step share of 100 (sums to 100 across all real milestones). */
export const BOOT_STEP_WEIGHTS: Record<BootStepId, number> = {
  page: 12, fonts: 8, settings: 15, auth: 20, save: 20, world: 25,
};

/**
 * Real internal-settings preparation done DURING loading: read,
 * validate and repair the persisted player settings so the game opens
 * with sane values (invalid quality/perf values are normalised, a
 * corrupt pending-identity is dropped). Returns what was prepared.
 */
export interface PreparedSettings {
  qualityMode: string;
  perfOverlay: boolean;
  identityReady: boolean;
  /** V3.86: true only when EVERY sub-check genuinely succeeded. A
   *  storage throw (blocked/quota) is a failure, never a success —
   *  entry still opens with defaults, but progress must not claim it. */
  ok: boolean;
  units: Record<'settings-quality' | 'settings-perf' | 'settings-identity', boolean>;
}
export function prepareInternalSettings(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null =
    typeof localStorage !== 'undefined' ? localStorage : null,
): PreparedSettings {
  const units = { 'settings-quality': false, 'settings-perf': false, 'settings-identity': false };
  const out: PreparedSettings = { qualityMode: 'auto', perfOverlay: false, identityReady: false, ok: false, units };
  if (!storage) return out;
  // Each sub-check is isolated: one storage failure fails only its
  // own unit, the others are still honestly counted.
  try {
    const q = storage.getItem('noor:quality-mode');
    if (q === 'high' || q === 'medium' || q === 'low' || q === 'auto') { out.qualityMode = q; units['settings-quality'] = true; }
    else if (q === null) units['settings-quality'] = true;
    else { storage.setItem('noor:quality-mode', 'auto'); units['settings-quality'] = storage.getItem('noor:quality-mode') === 'auto'; }
  } catch { units['settings-quality'] = false; }
  try {
    const perf = storage.getItem('noor:perf-overlay');
    out.perfOverlay = perf === '1';
    if (perf === null || perf === '0' || perf === '1') units['settings-perf'] = true;
    else { storage.setItem('noor:perf-overlay', '0'); units['settings-perf'] = storage.getItem('noor:perf-overlay') === '0'; }
  } catch { units['settings-perf'] = false; }
  try {
    const identity = storage.getItem(PENDING_IDENTITY_KEY);
    if (!identity) units['settings-identity'] = true;
    else {
      try { JSON.parse(identity); out.identityReady = true; units['settings-identity'] = true; }
      catch { storage.removeItem(PENDING_IDENTITY_KEY); units['settings-identity'] = !storage.getItem(PENDING_IDENTITY_KEY); }
    }
  } catch { units['settings-identity'] = false; }
  out.ok = Object.values(units).every(Boolean);
  return out;
}

/** V3.974 (Instinct: entry card frozen at «التحميل 92%» >15s):
 *  the texture preloads were the only boot units with no cap — an
 *  image that neither loads nor errors stayed pending forever and
 *  froze the percent at 13/14. Optional units get a cap like every
 *  other step; past it the unit is failed, never done, never pending. */
export const TEXTURE_PRELOAD_CAP_MS = 4000;

/** V3.993 (Instinct V3.991 cold load): one hung Image request
 *  (neither onload nor onerror) left the unit failed forever —
 *  no late success could ever arrive. A second, cache-busted
 *  attempt gets a genuine fresh request past the hung one. */
export const TEXTURE_PRELOAD_ATTEMPTS = 2;

/** V3.86: preload one terrain texture; resolves true ONLY on a real
 *  load, false on error — a failed texture is never counted done.
 *  V3.974: also false at the cap, so it can never hang the percent.
 *  V3.993: the first answer is still at the first cap/error (the
 *  door never waits), but attempts continue: any genuine load —
 *  retry or very late original — reports onLateSettle(true) and
 *  upgrades the unit; only when every attempt has errored or
 *  capped out does onLateSettle(false) declare final failure. */
export function preloadTextureUnit(
  src: string,
  ImageCtor: new () => { onload: ((...args: never[]) => void) | null; onerror: ((...args: never[]) => void) | null; src: string; fetchPriority?: string; decoding?: string; crossOrigin?: string | null } =
    typeof Image !== 'undefined' ? Image : (undefined as never),
  capMs: number = TEXTURE_PRELOAD_CAP_MS,
  onLateSettle?: (ok: boolean) => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!ImageCtor) { resolve(false); onLateSettle?.(false); return; }
    let answered = false;
    let succeeded = false;
    let finalFailure = false;
    let attemptsStarted = 0;
    let attemptsDead = 0;
    const answer = (ok: boolean) => {
      if (!answered) { answered = true; resolve(ok); }
    };
    const succeed = () => {
      if (succeeded) return;
      succeeded = true;
      if (!answered) answer(true);
      else onLateSettle?.(true);
    };
    const attemptDead = () => {
      attemptsDead++;
      if (succeeded || finalFailure) return;
      if (attemptsStarted < TEXTURE_PRELOAD_ATTEMPTS) startAttempt();
      else if (attemptsDead >= attemptsStarted) {
        finalFailure = true;
        answer(false);
        onLateSettle?.(false);
      }
    };
    const startAttempt = () => {
      attemptsStarted++;
      const n = attemptsStarted;
      let dead = false;
      const die = () => { if (!dead) { dead = true; attemptDead(); } };
      let graceTimer: ReturnType<typeof setTimeout> | undefined;
      const timer = setTimeout(() => {
        answer(false);
        // Still in flight: never re-download beside it. Declare
        // final failure at 2x cap if it never lands; a late load
        // after that still upgrades via succeed().
        graceTimer = setTimeout(() => {
          if (dead || succeeded || finalFailure) return;
          dead = true;
          finalFailure = true;
          onLateSettle?.(false);
        }, capMs);
      }, capMs);
      try {
        const img = new ImageCtor();
        // V3.2686: textures are optional boot units;
        // Instinct cold terrain-patterns took 1654ms
        // beside App/world/auth. Fetch low priority
        // and decode async so warming the cache can
        // never outrank the entry gate. Set before
        // src so the browser sees them at fetch start.
        try { img.fetchPriority = 'low'; } catch { /* older engine */ }
        try { img.decoding = 'async'; } catch { /* older engine */ }
        // V3.2708: match THREE.TextureLoader's default CORS mode
        // ('anonymous'). Without it the browser cannot reuse this
        // in-flight/cached response for the world's own load of
        // the same URL, so each texture downloaded twice at the
        // entry gate (Resource Timing: all three twice). Same
        // origin, so no preflight/ACAO is needed.
        try { img.crossOrigin = 'anonymous'; } catch { /* older engine */ }
        img.onload = () => { clearTimeout(timer); clearTimeout(graceTimer); succeed(); };
        img.onerror = () => { clearTimeout(timer); clearTimeout(graceTimer); answer(false); die(); };
        img.src = n === 1
          ? src
          : `${src}${src.includes('?') ? '&' : '?'}noor-retry=${n}`;
      } catch { clearTimeout(timer); clearTimeout(graceTimer); answer(false); die(); }
    };
    startAttempt();
  });
}

/** Per-step caps. Essential steps get enough room for a weak phone's
 *  first frame; optional steps can never hold the door at all. */
export const BOOT_STEP_CAPS_MS: Record<BootStepId, number> = {
  fonts: 1200,
  save: 2500,
  world: 2500,
  auth: 2500,
  page: 1200,
  settings: 1200,
};

export function isEntryReady(done: Record<BootStepId, boolean>): boolean {
  return ESSENTIAL_BOOT_STEPS.every((id) => done[id]);
}

/** V3.16 real progress: weighted settled milestones only, never a
 *  timer and never a fake 100 — every point is a step that happened. */
export function entryProgressPercent(
  done: Partial<Record<BootStepId, boolean>>,
): number {
  const total = (Object.keys(BOOT_STEP_WEIGHTS) as BootStepId[])
    .filter((id) => done[id])
    .reduce((sum, id) => sum + BOOT_STEP_WEIGHTS[id], 0);
  return Math.min(100, Math.round(total));
}

/**
 * V3.21 (owner: progress still felt fake — stuck at a coarse %):
 * progress is now counted in granular REAL units, each one a piece of
 * work that genuinely settles during loading: page, fonts, three
 * internal-settings checks, account restore, save read, world first
 * frame, and the three terrain textures actually preloaded (so the
 * world opens with them cached). Percent = floor(done/total*100):
 * exact, monotonic, 100 only when every unit settled. A stall names
 * the pending step honestly instead of freezing on a number.
 */
export interface BootUnit { id: string; label: string }
export const BOOT_UNITS: BootUnit[] = [
  { id: 'screen', label: 'شاشة استقبال الملك' },
  { id: 'app', label: 'حراس المملكة يفتحون الباب' },
  { id: 'page', label: 'نفتح أبواب المملكة' },
  { id: 'fonts', label: 'رايات المملكة' },
  { id: 'settings-quality', label: 'نرتب شؤون المملكة' },
  { id: 'settings-perf', label: 'نوقظ حراس الأبواب' },
  { id: 'settings-identity', label: 'سجل مملكتك' },
  { id: 'auth', label: 'نستعيد صلتك بالمملكة' },
  { id: 'save-read', label: 'نفتح سجل مملكتك' },
  { id: 'save', label: 'نستعيد آخر عهدك' },
  { id: 'world', label: 'تستيقظ المدينة' },
  { id: 'tex-ground', label: 'أرض مملكتك' },
  { id: 'tex-terrain', label: 'جبال وسهول حولك' },
  { id: 'tex-water', label: 'بحر مملكتك' },
];
/** Exact progress: percent = floor(completed/total*100). Failed
 *  and timed-out units are neither completed nor pending, so any
 *  failure or timeout keeps the percent honestly below 100 — and
 *  V3.993 (Instinct V3.991 cold load): a timed-out unit whose
 *  load is still pending stays pending — the card shows the
 *  real percent and the stall note names it, instead of
 *  declaring «تعثّر جزء» while loading has not finished.
 *  Only a genuine final failure leaves pending. */
export function entryProgressDetail(
  done: Partial<Record<string, boolean>>,
  failedIds: Iterable<string> = [],
  timedOutIds: Iterable<string> = [],
) {
  const failed = new Set(failedIds);
  const timedOut = new Set(timedOutIds);
  const totalUnits = BOOT_UNITS.length;
  const doneUnits = BOOT_UNITS.filter(
    (u) => done[u.id] && !failed.has(u.id) && !timedOut.has(u.id),
  ).length;
  const failedUnits = BOOT_UNITS.filter((u) => failed.has(u.id)).length;
  const timedOutUnits = BOOT_UNITS.filter(
    (u) => timedOut.has(u.id) && !failed.has(u.id),
  ).length;
  const pending = BOOT_UNITS.filter(
    (u) => !done[u.id] && !failed.has(u.id),
  ).map((u) => u.label);
  return {
    doneUnits,
    totalUnits,
    failedUnits,
    timedOutUnits,
    pending,
    percent: Math.floor((doneUnits / totalUnits) * 100),
  };
}
/** V3.2574 continuity (Instinct live: percent vanished
 *  mid-load, counter restarted): the shown percent is the
 *  highest REAL percent reached this opening — it never
 *  drops or resets when the screen changes branch or
 *  component, and it reaches 100 only when every unit is
 *  genuinely done right now. */
export function monotonicEntryPercent(
  previousShown: number,
  detail: { percent: number; doneUnits: number; totalUnits: number },
): number {
  const cap = detail.doneUnits >= detail.totalUnits ? 100 : 99;
  return Math.min(cap, Math.max(previousShown, detail.percent));
}
/** Honest stall note: after 8s, name what is actually still pending. */
export function loadingStallNote(elapsedMs: number, pendingLabels: string[]): string | null {
  if (elapsedMs < 8000 || pendingLabels.length === 0) return null;
  return `لسه بنجهّز: ${pendingLabels[0]} — حسب اتصالك، اللعبة ليست واقفة.`;
}

/** V3.21 Wild-Rift-style loading tips: short, rotating, random, from
 *  this game's real systems (shop/clinic/sea/forest/bourse/neighbours). */
export const LOADING_TIPS_AR: string[] = [
  'نصيحة: بلا محل لا أكل ولا لبس — ابنِه بدري.',
  'نصيحة: العيادة بتعالج المصابين فعلاً، بس لازم تبنيها الأول.',
  'نصيحة: البحر الجاهز أرخص من الأرض وبيفضل بحر للصيد.',
  'نصيحة: الغابة على السهل الأخضر مصدر خشبك — قرّب منها.',
  'نصيحة: شعبك بيختار حاكمه؛ الرضا العالي بيجيب ناس جداد لمملكتك.',
  'نصيحة: راقب أسعار البورصة كل يوم — الشراء وقت الرخص مكسب.',
  'نصيحة: زور مملكة جارك من الخريطة وشوف هو بنى إيه قبلك.',
  'نصيحة: المزرعة محتاجة أرض مناسبة، والبئر بيروي اللي حواليه.',
  // V3.991: tax is salary withholding and only the collected
  // part reaches the treasury — no absolute enrich promise.
  'نصيحة: ضريبة المرتبات العالية: المحصّل بس يوصل الخزنة، وبتزعّل الشعب.',
  'نصيحة: أرضك المشتراة بتفضل مستوية وجاهزة للبناء فوراً.',
  'نصيحة: كل قرار يفرق — مملكتك ستختلف مع الوقت.',
  'نصيحة: لو الشاشة طولت، زر التحديث تحت بيدخّلك.',
];
/** Random tip index, never repeating the previous one. */
export function pickLoadingTip(randomValue: number, previousIndex: number): number {
  const n = LOADING_TIPS_AR.length;
  let idx = Math.min(n - 1, Math.max(0, Math.floor(randomValue * n)));
  if (idx === previousIndex) idx = (idx + 1) % n;
  return idx;
}

/** ChatGPT opening guidance: the loading screen is a message from the
 *  kingdom to its king — belonging/curiosity/reassurance, no technical
 *  words. ONE smart tip per opening, chosen from the kingdom's REAL
 *  saved state, never repeating the last 10, never inapplicable. */
export interface KingdomSnapshot {
  hasSave: boolean; hasShop: boolean; hasClinic: boolean; hasFarm: boolean;
  /** V3.1301: a degraded building stands stopped — it is opened,
   *  not replaced, and never praised as working. */
  stoppedShop: boolean; stoppedClinic: boolean; stoppedFarm: boolean;
  hasSea: boolean; population: number; satisfaction: number; gold: number; hunger: boolean;
  /** V3.1461: effective player level (kingdom or goal-XP, higher
   *  wins) so a tip never promises a level-locked building. */
  level: number;
}
export function readKingdomSnapshot(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null,
): KingdomSnapshot {
  const empty: KingdomSnapshot = { hasSave: false, hasShop: false, hasClinic: false, hasFarm: false, stoppedShop: false, stoppedClinic: false, stoppedFarm: false, hasSea: false, population: 0, satisfaction: 0, gold: 0, hunger: false, level: 1 };
  if (!storage) return empty;
  try {
    const raw = storage.getItem('noor-alshaab-save-v1');
    if (!raw) return empty;
    const save = JSON.parse(raw) as Record<string, unknown>;
    const cubes = Array.isArray(save.cubes) ? (save.cubes as Record<string, unknown>[]) : [];
    const working = new Set<string>();
    const stopped = new Set<string>();
    for (const c of cubes) {
      // Only the player's buildings are his kingdom's news; a
      // missing owner is a legacy save shape, counted as his.
      if (c.owner !== undefined && c.owner !== 'player') continue;
      const into = c.degraded === true ? stopped : working;
      if (typeof c.themeId === 'string') into.add(c.themeId);
      if (typeof c.secondThemeId === 'string') into.add(c.secondThemeId);
    }
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
    const pg = save.personalGoal as Record<string, unknown> | null;
    const level = Math.max(1, Math.floor(num(save.level)), Math.floor(num(pg?.level)));
    return {
      hasSave: true,
      hasShop: working.has('shop') || working.has('grand_market'),
      hasClinic: working.has('clinic'),
      hasFarm: working.has('farm') || working.has('wheat_farm'),
      stoppedShop: stopped.has('shop') || stopped.has('grand_market'),
      stoppedClinic: stopped.has('clinic'),
      stoppedFarm: stopped.has('farm') || stopped.has('wheat_farm'),
      hasSea: working.has('sea') || stopped.has('sea'),
      population: num(save.population), satisfaction: num(save.satisfaction),
      gold: num(save.gold), hunger: save.hungerFlag === true,
      level,
    };
  } catch { return empty; }
}
export type TipFamily = 'life' | 'build' | 'economy' | 'rule' | 'world';
export interface LoadingTip { id: string; family: TipFamily; text: string; when: (k: KingdomSnapshot) => boolean }
export const LOADING_TIP_CATALOG: LoadingTip[] = [
  { id: 'build-shop', family: 'build', text: 'شعبك ينتظر محلًا لطعامه ولباسه — ابنِه اليوم.', when: (k) => k.hasSave && !k.hasShop && !k.stoppedShop },
  { id: 'build-clinic', family: 'build', text: 'لا عيادة في مملكتك بعد؛ المصاب ينتظر رحمتك قبل علاجه.', when: (k) => k.hasSave && !k.hasClinic && !k.stoppedClinic && k.level >= 2 },
  // V3.1461: clinic unlocks at level 2 — name it, never promise it.
  { id: 'clinic-locked', family: 'build', text: 'العيادة تفتح في المستوى 2 — كمّل أهدافك واصعد.', when: (k) => k.hasSave && !k.hasClinic && !k.stoppedClinic && k.level < 2 },
  { id: 'build-farm', family: 'build', text: 'أرضك تنادي من يزرعها — مزرعة واحدة تبدأ بها خزائن القمح.', when: (k) => k.hasSave && !k.hasFarm && !k.stoppedFarm },
  { id: 'reopen-shop', family: 'build', text: 'محلك واقف صيانة — افتحه وشوف المطلوب.', when: (k) => k.hasSave && !k.hasShop && k.stoppedShop },
  { id: 'reopen-clinic', family: 'build', text: 'عيادتك واقفة صيانة — افتحها وشوف المطلوب.', when: (k) => k.hasSave && !k.hasClinic && k.stoppedClinic },
  { id: 'reopen-farm', family: 'build', text: 'مزرعتك واقفة صيانة — افتحها وشوف المطلوب.', when: (k) => k.hasSave && !k.hasFarm && k.stoppedFarm },
  { id: 'life-hunger', family: 'life', text: 'في مملكتك جوعى — قرّب الطعام من الناس.', when: (k) => k.hunger },
  { id: 'life-shop', family: 'life', text: 'سوقك يعمل وشعبك يشتري منه — كلما تنوعت البضاعة ازداد الرضا.', when: (k) => k.hasShop },
  { id: 'life-clinic', family: 'life', text: 'عيادتك تعالج مصابيك فعلًا؛ صحة الشعب جزء من قوة المملكة.', when: (k) => k.hasClinic },
  { id: 'economy-rich', family: 'economy', text: 'خزنتك عامرة يا مولاي؛ مالٌ يُستثمر في الشعب يعود أضعافًا.', when: (k) => k.gold >= 1000 },
  { id: 'economy-poor', family: 'economy', text: 'الخزنة خفيفة هذه الأيام؛ راقب البورصة واشترِ وقت الرخص.', when: (k) => k.hasSave && k.gold < 200 && k.level >= 2 },
  // V3.1463: bourse opens at level 2 — name it, never promise it.
  { id: 'bourse-locked', family: 'economy', text: 'الخزنة خفيفة — البورصة تفتح في المستوى 2.', when: (k) => k.hasSave && k.gold < 200 && k.level < 2 },
  { id: 'economy-bourse', family: 'economy', text: 'أسعار البورصة تتحرك كل يوم، والملك اليقظ يسبق السوق بخطوة.', when: (k) => k.level >= 2 },
  { id: 'rule-low-satisfaction', family: 'rule', text: 'رضا شعبك منخفض؛ اسمع شكواهم قبل أن يختاروا حاكمًا غيرك.', when: (k) => k.hasSave && k.satisfaction > 0 && k.satisfaction < 50 },
  { id: 'rule-high-satisfaction', family: 'rule', text: 'شعبك راضٍ عنك، وسمعتك تجذب عائلات جديدة إلى أبوابك.', when: (k) => k.satisfaction >= 70 },
  { id: 'rule-decisions', family: 'rule', text: 'كل قرار تتخذه يترك أثرًا، ومملكتك لا تشبه أي مملكة أخرى.', when: () => true },
  { id: 'world-sea', family: 'world', text: 'بحرك يطعم شعبك سمكًا — نعمة لا تُردم.', when: (k) => k.hasSea },
  { id: 'world-neighbours', family: 'world', text: 'جيرانك بجوارك على الخريطة؛ زُر ملكًا ترَ ما بناه قبلك.', when: () => true },
  { id: 'world-new', family: 'world', text: 'مملكة جديدة تولد اليوم على يديك — ابدأ بالطعام والسوق والعدل.', when: (k) => !k.hasSave },
  { id: 'life-people', family: 'life', text: 'ناسك يعيشون يومهم في مملكتك؛ قرب بيوتهم من عملهم وسوقهم.', when: (k) => k.population > 0 },
  { id: 'economy-tax', family: 'economy', text: 'ضريبة المرتبات العادلة: المحصّل بس يوصل الخزنة، من غير إفراغ البيوت.', when: () => true },
  { id: 'rule-reputation', family: 'rule', text: 'سمعة الحاكم تسبقه إلى الممالك المجاورة قبل جيوشه وأمواله.', when: () => true },
  { id: 'world-forest', family: 'world', text: 'الغابة على السهل الأخضر خشب مملكتك، وسعرها ربع الأرض.', when: () => true },
  { id: 'world-coast', family: 'world', text: 'بين البحر واليابسة شاطئ رملي يليق بمملكة عظيمة.', when: () => true },
  { id: 'life-family', family: 'life', text: 'حين يرضى الشعب تتزوج العائلات وتكبر المملكة من داخلها.', when: () => true },
  { id: 'build-land', family: 'build', text: 'الأرض التي تشتريها تبقى مستوية جاهزة للبناء فورًا.', when: () => true },
];
export function applicableLoadingTips(k: KingdomSnapshot): LoadingTip[] {
  return LOADING_TIP_CATALOG.filter((t) => t.when(k));
}
/** One tip, excluding the last 10 shown; falls back only if pool exhausted. */
export function pickSmartLoadingTip(k: KingdomSnapshot, recentIds: string[], randomValue: number): LoadingTip | null {
  const pool = applicableLoadingTips(k);
  if (pool.length === 0) return null;
  const fresh = pool.filter((t) => !recentIds.slice(-10).includes(t.id));
  const choices = fresh.length > 0 ? fresh : pool;
  return choices[Math.min(choices.length - 1, Math.max(0, Math.floor(randomValue * choices.length)))];
}

/** V3.456 owner loading law (rotating tips): the first tip stays,
 *  then a long load rotates every 6s to a different applicable tip,
 *  never repeating one already shown this opening until the whole
 *  applicable pool has been shown. */
export const LOADING_TIP_ROTATE_MS = 6000;
export function rotateLoadingTip(
  k: KingdomSnapshot, shownIds: string[], randomValue: number,
): LoadingTip | null {
  const pool = applicableLoadingTips(k);
  if (pool.length === 0) return null;
  const fresh = pool.filter((t) => !shownIds.includes(t.id));
  const choices = fresh.length > 0 ? fresh : pool;
  return choices[Math.min(choices.length - 1, Math.max(0, Math.floor(randomValue * choices.length)))];
}

/** Yield one painted frame (capped, so a stalled frame cannot hang
 *  boot). V3.86: screen-first boot splits heavy work with this. */
export function yieldToScreen(): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(finish));
    }
    setTimeout(finish, 100);
  });
}
