/**
 * Boot-milestone watchdog (fast-fix findings 4–5 = beta smoke D2/D3,
 * 2026-12-05; V3.3 green-page shortening 2026-12-10). Only the save
 * and the world's first frame gate entry. Fonts, auth restore and the
 * window load event settle in the background: none of them is needed
 * to show the welcome/guest door, and awaiting all five held the green
 * entry page for up to the old 7s cap on a slow phone/network. The auth
 * entry milestones did not — a ready event that never fired froze the
 * loading bar forever. Every awaited milestone now goes through this
 * one helper: it resolves 'ready' when the milestone genuinely settles
 * (a rejection counts as settled — the wait is over either way) and
 * 'timeout' when the cap elapses first, so the caller can complete the
 * step with its local fallback and show the player a note. It never
 * rejects and never leaves the caller hanging.
 */
export function awaitMilestone(
  ready: Promise<unknown>,
  capMs: number,
): Promise<'ready' | 'timeout'> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve('timeout');
      }
    }, capMs);
    const onSettled = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve('ready');
      }
    };
    void Promise.resolve(ready).then(onSettled, onSettled);
  });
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
  { id: 'download', label: 'تحميل اللعبة', steps: ['page', 'fonts'], weight: 20 },
  { id: 'settings', label: 'إعدادات داخلية', steps: ['settings'], weight: 15 },
  { id: 'account', label: 'تجهيز حسابك', steps: ['auth'], weight: 20 },
  { id: 'save', label: 'قراءة مملكتك المحفوظة', steps: ['save'], weight: 20 },
  { id: 'world', label: 'بناء مشهد العالم', steps: ['world'], weight: 25 },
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
export function prepareInternalSettings(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null =
    typeof localStorage !== 'undefined' ? localStorage : null,
): { qualityMode: string; perfOverlay: boolean; identityReady: boolean } {
  const out = { qualityMode: 'auto', perfOverlay: false, identityReady: false };
  if (!storage) return out;
  try {
    const q = storage.getItem('noor:quality-mode');
    if (q === 'high' || q === 'medium' || q === 'low' || q === 'auto') out.qualityMode = q;
    else if (q !== null) storage.setItem('noor:quality-mode', 'auto');
    const perf = storage.getItem('noor:perf-overlay');
    out.perfOverlay = perf === '1';
    if (perf !== null && perf !== '0' && perf !== '1') storage.setItem('noor:perf-overlay', '0');
    const identity = storage.getItem('noor:pending-identity');
    if (identity) {
      try { JSON.parse(identity); out.identityReady = true; }
      catch { storage.removeItem('noor:pending-identity'); }
    }
  } catch { /* storage unavailable: defaults, never block entry */ }
  return out;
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
  { id: 'page', label: 'تحميل اللعبة' },
  { id: 'fonts', label: 'خطوط اللعبة' },
  { id: 'settings-quality', label: 'إعداد الجودة' },
  { id: 'settings-perf', label: 'إعداد الأداء' },
  { id: 'settings-identity', label: 'بيانات مملكتك' },
  { id: 'auth', label: 'تجهيز حسابك' },
  { id: 'save', label: 'قراءة مملكتك المحفوظة' },
  { id: 'world', label: 'بناء مشهد العالم' },
  { id: 'tex-ground', label: 'أرض المملكة' },
  { id: 'tex-terrain', label: 'تضاريس العالم' },
  { id: 'tex-water', label: 'مياه البحر' },
];
export function entryProgressDetail(done: Partial<Record<string, boolean>>) {
  const totalUnits = BOOT_UNITS.length;
  const doneUnits = BOOT_UNITS.filter((u) => done[u.id]).length;
  const pending = BOOT_UNITS.filter((u) => !done[u.id]).map((u) => u.label);
  return { doneUnits, totalUnits, pending, percent: Math.floor((doneUnits / totalUnits) * 100) };
}
/** Honest stall note: after 8s, name what is actually still pending. */
export function loadingStallNote(elapsedMs: number, pendingLabels: string[]): string | null {
  if (elapsedMs < 8000 || pendingLabels.length === 0) return null;
  return `لسه بنجهّز: ${pendingLabels[0]} — ده بياخد وقت على حسب اتصالك، واللعبة مش واقفة.`;
}

/** V3.21 Wild-Rift-style loading tips: short, rotating, random, from
 *  this game's real systems (shop/clinic/sea/forest/bourse/neighbours). */
export const LOADING_TIPS_AR: string[] = [
  'نصيحة: من غير محل، شعبك مش هيلاقي أكل ولا لبس — ابنِ المحل بدري.',
  'نصيحة: العيادة بتعالج المصابين فعلاً، بس لازم تبنيها الأول.',
  'نصيحة: البحر الجاهز أرخص من الأرض وبيفضل بحر للصيد.',
  'نصيحة: الغابة على السهل الأخضر مصدر خشبك — قرّب منها.',
  'نصيحة: شعبك بيختار حاكمه؛ الرضا العالي بيجيب ناس جداد لمملكتك.',
  'نصيحة: راقب أسعار البورصة كل يوم — الشراء وقت الرخص مكسب.',
  'نصيحة: زور مملكة جارك من الخريطة وشوف هو بنى إيه قبلك.',
  'نصيحة: المزرعة محتاجة أرض مناسبة، والبئر بيروي اللي حواليه.',
  'نصيحة: الضريبة العالية بتغني الخزنة بس بتزعّل الشعب — وازِن.',
  'نصيحة: أرضك المشتراة بتفضل مستوية وجاهزة للبناء فوراً.',
  'نصيحة: كل قرار بيفرق، ومملكتك هتختلف عن أي ملك تاني مع الوقت.',
  'نصيحة: لو الشاشة طولت، زر الريفريش تحت بيأكد اتصالك ويدخّلك.',
];
/** Random tip index, never repeating the previous one. */
export function pickLoadingTip(randomValue: number, previousIndex: number): number {
  const n = LOADING_TIPS_AR.length;
  let idx = Math.min(n - 1, Math.max(0, Math.floor(randomValue * n)));
  if (idx === previousIndex) idx = (idx + 1) % n;
  return idx;
}
