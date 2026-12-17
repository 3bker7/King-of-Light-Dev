/**
 * V3.93 — absence clock law.
 *
 * A device wall clock is evidence of nothing: it can be moved forward
 * to manufacture an absence, or moved backward before a save so a
 * later honest clock looks like a long absence. The only absence
 * this module ever grants is therefore bounded by two external
 * anchors:
 *
 *   1. the save carries `trustedSavedAt`, stamped from a server-time
 *      sample taken while the kingdom was being played and then
 *      extrapolated only by the monotonic performance clock (which a
 *      wall-clock change cannot move); and
 *   2. the return carries a fresh server-time sample.
 *
 * Without both anchors the window is declared untrusted and NO
 * absence is granted. The caller may retry when connectivity returns
 * or explicitly forfeit the window; it may never turn a device-clock
 * delta into production, wages, prices or population change.
 *
 * The declared simulation limit remains 90 game days. Time beyond it
 * is reported as capped, never silently replayed or silently lost.
 */

export const ABSENCE_MAX_SECONDS = 90 * 3_600;
export const ABSENCE_REPORT_MIN_SECONDS = 60;
/** Server Date headers have one-second resolution; allow small skew. */
export const TRUSTED_CLOCK_SKEW_TOLERANCE_MS = 5_000;

export type AbsenceClockTrust =
  | 'trusted'
  | 'untrusted-no-anchor'
  | 'untrusted-disconnected'
  | 'untrusted-clock-backward'
  | 'forfeited-pending-anchor'
  | 'legacy-simulation';

export interface TrustedTimeSample {
  /** External server time, epoch milliseconds. */
  serverNowMs: number;
  /** Device wall clock at the same moment (diagnosis only). */
  deviceNowMs: number;
  /** Monotonic performance clock at the same moment. */
  performanceNowMs: number;
  source: 'http-date' | 'firestore-server-timestamp' | 'test';
}

export interface AbsenceWindow {
  trust: AbsenceClockTrust;
  /** True only when an external anchor pair bounds the window. */
  trusted: boolean;
  /** True when settlement must wait for connectivity / a decision. */
  pending: boolean;
  /** Raw externally-bounded elapsed seconds (0 when untrusted). */
  rawElapsedSeconds: number;
  /** Seconds actually simulated, after the declared 90-day cap. */
  elapsedSeconds: number;
  wasCapped: boolean;
  /** Device-clock delta, shown only to explain a refusal. */
  deviceElapsedSeconds: number;
  /** Device minus server at return; null without a server sample. */
  deviceSkewMs: number | null;
  /** Arabic, player-facing declaration. Never technical wording. */
  declarationAr: string;
}

function finiteMs(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.trunc(value)
    : null;
}

export function absenceLimitsAr(): string {
  return 'حدّ الغياب المعلن: تُسوّى المملكة يوماً بيوم وشهراً\nبشهر حتى 90 يوماً من أيام المملكة كحد\nأقصى، والإنتاج يعمل طوال المدة المحسوبة ولا يتوقف\nبعد 12 ساعة. لا تُنفّذ أفعال الملك ولا\nصفقات العالم الخارجي أثناء الغياب، وتُجمّع النتائج في\nتقرير واحد.';
}

/**
 * Resolve the one absence window a save may claim.
 *
 * `legacySimulation` exists only for internal deterministic economy
 * simulations that explicitly manufacture both timestamps; the player
 * boot path never sets it.
 */
export function resolveAbsenceWindow(args: {
  lastSavedAtMs: number;
  trustedSavedAtMs?: number | null;
  deviceNowMs: number;
  trustedSample?: TrustedTimeSample | null;
  legacySimulation?: boolean;
  /** V3.279: player already forfeited this window offline. The old
   * anchor must never settle it; the first trusted sample after the
   * forfeit becomes the new anchor and grants nothing before it. */
  forfeitedPendingAnchor?: boolean;
}): AbsenceWindow {
  const deviceNowMs = finiteMs(args.deviceNowMs) ?? 0;
  const lastSavedAtMs = finiteMs(args.lastSavedAtMs) ?? deviceNowMs;
  const deviceElapsedSeconds = Math.floor((deviceNowMs - lastSavedAtMs) / 1000);
  const sample = args.trustedSample ?? null;
  const serverNowMs = sample ? finiteMs(sample.serverNowMs) : null;
  const deviceSkewMs =
    serverNowMs !== null ? deviceNowMs - serverNowMs : null;

  if (args.legacySimulation) {
    const raw = Math.max(0, Math.floor((deviceNowMs - lastSavedAtMs) / 1000));
    return {
      trust: 'legacy-simulation',
      trusted: false,
      pending: false,
      rawElapsedSeconds: raw,
      elapsedSeconds: Math.min(ABSENCE_MAX_SECONDS, raw),
      wasCapped: raw > ABSENCE_MAX_SECONDS,
      deviceElapsedSeconds,
      deviceSkewMs,
      declarationAr: 'محاكاة داخلية بزمن مُدخل صراحة، ليست تسوية غياب للاعب.',
    };
  }

  if (args.forfeitedPendingAnchor) {
    // The waiver already happened; reopening offline must not trap
    // the player in the same gate, and the first trusted sample
    // anchors from itself — never from the pre-waiver anchor, which
    // would resurrect the waived window (V3.279 defect: 72h settled
    // after an offline forfeit).
    return {
      trust: 'forfeited-pending-anchor',
      trusted: false,
      pending: false,
      rawElapsedSeconds: 0,
      elapsedSeconds: 0,
      wasCapped: false,
      deviceElapsedSeconds,
      deviceSkewMs,
      declarationAr:
        serverNowMs !== null
          ? 'دخلت دون احتساب الغيبة بقرارك، ولن تُحتسب المدة\nالتي قبل أول وقت موثوق الآن. ثُبّتت نقطة\nالزمن الموثوقة من الآن، وأي غيبة بعدها تُحسب\nمنها.'
          : 'دخلت دون احتساب الغيبة بقرارك، ولن تُحتسب هذه\nالمدة لاحقاً. أول وقت موثوق عند عودة الاتصال\nسيكون نقطة البداية، دون حساب ما قبلها.',
    };
  }

  const trustedSavedAtMs = finiteMs(args.trustedSavedAtMs);
  if (trustedSavedAtMs === null) {
    // A save written before a trusted anchor existed cannot prove
    // when it was written. Granting serverNow-lastSavedAt would reward
    // setting the device clock backward before that save, so the
    // honest migration is: establish the anchor now, grant nothing
    // for the unprovable window, and say so.
    return {
      trust: 'untrusted-no-anchor',
      trusted: false,
      pending:
        serverNowMs === null &&
        Math.abs(deviceElapsedSeconds) >= ABSENCE_REPORT_MIN_SECONDS,
      rawElapsedSeconds: 0,
      elapsedSeconds: 0,
      wasCapped: false,
      deviceElapsedSeconds,
      deviceSkewMs,
      declarationAr:
        'وقت هذا الحفظ غير موثّق من الخارج، فلم\nتُحتسب غيبة سابقة لا يمكن إثبات مدتها. سيُوثّق\nوقت المملكة من الآن، ولن يمنح تغيير ساعة\nالجهاز أي مكسب.',
    };
  }

  if (serverNowMs === null) {
    return {
      trust: 'untrusted-disconnected',
      trusted: false,
      pending: Math.abs(deviceElapsedSeconds) >= ABSENCE_REPORT_MIN_SECONDS,
      rawElapsedSeconds: 0,
      elapsedSeconds: 0,
      wasCapped: false,
      deviceElapsedSeconds,
      deviceSkewMs: null,
      declarationAr:
        'لا اتصال الآن للتحقق من الوقت خارج ساعة\nالجهاز، فتوقفت تسوية الغياب ولم تُمنح أي مدة.\nأعد المحاولة عند عودة الاتصال، أو ادخل دون\nاحتساب هذه الغيبة.',
    };
  }

  const rawMs = serverNowMs - trustedSavedAtMs;
  if (rawMs < -TRUSTED_CLOCK_SKEW_TOLERANCE_MS) {
    return {
      trust: 'untrusted-clock-backward',
      trusted: false,
      pending: true,
      rawElapsedSeconds: 0,
      elapsedSeconds: 0,
      wasCapped: false,
      deviceElapsedSeconds,
      deviceSkewMs,
      declarationAr:
        'الوقت الموثّق الآن أقدم من وقت الحفظ الموثّق،\nفلم تُحتسب أي غيبة ولم يتحرك زمن المملكة\nإلى الوراء.',
    };
  }

  const rawElapsedSeconds = Math.max(0, Math.floor(rawMs / 1000));
  const elapsedSeconds = Math.min(ABSENCE_MAX_SECONDS, rawElapsedSeconds);
  return {
    trust: 'trusted',
    trusted: true,
    pending: false,
    rawElapsedSeconds,
    elapsedSeconds,
    wasCapped: rawElapsedSeconds > ABSENCE_MAX_SECONDS,
    deviceElapsedSeconds,
    deviceSkewMs,
    declarationAr:
      deviceSkewMs !== null &&
      Math.abs(deviceSkewMs) > TRUSTED_CLOCK_SKEW_TOLERANCE_MS
        ? 'ساعة الجهاز تختلف عن الوقت الموثّق، فحُسبت الغيبة\nبالوقت الموثّق وحده ولم يمنح اختلاف الساعة أي\nمدة إضافية.'
        : 'حُسبت الغيبة بوقت موثّق من خارج ساعة الجهاز.',
  };
}

/**
 * Fetch external time from the serving origin's HTTP Date header.
 * Same-origin HTTPS makes the header part of the trusted response;
 * the midpoint of the round trip corrects ordinary network delay.
 * Any failure is a disconnect for absence purposes — never a reason
 * to fall back to the device clock.
 */
export async function fetchTrustedTimeSample(args?: {
  url?: string;
  fetchFn?: typeof fetch;
  deviceNow?: () => number;
  performanceNow?: () => number;
  timeoutMs?: number;
}): Promise<TrustedTimeSample | null> {
  const fetchFn = args?.fetchFn ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) return null;
  const deviceNow = args?.deviceNow ?? (() => Date.now());
  const performanceNow =
    args?.performanceNow ??
    (() =>
      typeof performance !== 'undefined' ? performance.now() : Date.now());
  const url =
    args?.url ??
    (typeof location !== 'undefined' ? location.href : '/');
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutMs = Math.max(500, Math.min(10_000, args?.timeoutMs ?? 4_000));
  const timer = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;
  const startedDevice = deviceNow();
  const startedPerformance = performanceNow();
  try {
    const response = await fetchFn(url, {
      method: 'HEAD',
      cache: 'no-store',
      credentials: 'same-origin',
      signal: controller?.signal,
    });
    const endedDevice = deviceNow();
    const endedPerformance = performanceNow();
    const dateHeader = response.headers.get('date');
    const serverHeaderMs = dateHeader ? Date.parse(dateHeader) : NaN;
    if (!Number.isFinite(serverHeaderMs)) return null;
    const roundTripMs = Math.max(0, endedPerformance - startedPerformance);
    // Date is truncated to whole seconds by HTTP; +500ms is the
    // unbiased centre of that second, plus half the round trip.
    const serverNowMs = Math.trunc(serverHeaderMs + 500 + roundTripMs / 2);
    return {
      serverNowMs,
      deviceNowMs: Math.trunc((startedDevice + endedDevice) / 2),
      performanceNowMs: endedPerformance,
      source: 'http-date',
    };
  } catch {
    return null;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

// ── In-session anchor ────────────────────────────────────────────────
// One sample is enough for a session: later saves extrapolate it by
// monotonic elapsed time only. Refreshing replaces it with a newer
// external sample; a failed refresh keeps the old anchor, because
// monotonic extrapolation remains wall-clock-proof (sleep can only
// understate it, never manufacture absence).

let sessionSample: TrustedTimeSample | null = null;

export function noteTrustedTimeSample(sample: TrustedTimeSample | null): void {
  if (!sample) return;
  if (!finiteMs(sample.serverNowMs)) return;
  if (
    sessionSample &&
    sample.serverNowMs < sessionSample.serverNowMs - TRUSTED_CLOCK_SKEW_TOLERANCE_MS
  ) {
    return;
  }
  sessionSample = { ...sample };
}

export function currentTrustedTimeSample(): TrustedTimeSample | null {
  return sessionSample ? { ...sessionSample } : null;
}

/** Trusted epoch ms now, extrapolated monotonically; null if never sampled. */
export function trustedNowMs(
  performanceNowMs: number =
    typeof performance !== 'undefined' ? performance.now() : 0
): number | null {
  if (!sessionSample) return null;
  const elapsed = Math.max(
    0,
    performanceNowMs - sessionSample.performanceNowMs
  );
  return Math.trunc(sessionSample.serverNowMs + elapsed);
}

/** Test seam: internal simulations must not inherit a player anchor. */
export function clearTrustedTimeSampleForTests(): void {
  sessionSample = null;
}
