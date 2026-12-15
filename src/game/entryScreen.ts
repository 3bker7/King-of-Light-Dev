// Noor Al-Shaab — B71 dynamic entry / loading screen logic (فريق التصميم,
// first build). Pure module: everything the entry screen shows is derived
// here from REAL game state — the golden rule applies to the first screen
// the player ever sees:
//   * the sky palette is a function of the kingdom's real clock
//     (sunProgressOf / isNightMinute over GameClock.secondsOfDay);
//   * every fact line (population, provinces, gold, day, away-report
//     numbers) is read from the actual GameState / AwayReportData — a
//     line exists only when its number exists;
//   * the three boot stages are the game's real boot milestones
//     (save located-or-genesis-rolled → offline absence simulated →
//     world scene's first frames rendered), never a fake timer;
//   * the guest lock list names exactly the features the engine already
//     gates behind a registered account (src/net/*, all keyed on the
//     Firebase uid) — the screen declares them up front, honestly,
//     instead of letting a guest discover them mid-play.

import {
  CLOCK_CONSTANTS,
  isNightMinute,
  minuteOfDayOf,
  sunProgressOf,
} from './clock';
import { MONTH_DAYS } from './constants';
import {
  ENTERING_KINGDOM_TEXT,
  LORE_AUTO_FLIP_MS,
  LORE_PART_SLIDES,
  LORE_PART_TITLES,
  lorePartsUpToLevel,
  nextLockedLorePart,
  LORE_PART_LEVELS,
} from './loreChapter1';
import { mainObjectiveLevelFromState } from './personalGoals';
import type { AwayReportData, GameState } from './types';

/** How the player entered this session. Persisted separately from the
 * game save: it is an identity choice, not world state, and clearing the
 * save must not silently change it (nor the reverse). */
export type EntryMode = 'returning' | 'new' | 'guest';

export type EntryVariant = 'returning' | 'new';

export type EntryPalette = 'dawn' | 'day' | 'dusk' | 'night';

/** The away facts the screen may quote — copied field-for-field from
 * AwayReportData, never recomputed or embellished. */
export interface EntryAwayFacts {
  daysElapsed: number;
  births: number;
  marriages: number;
  populationDelta: number;
  goldEarnedByShops: number;
}

export interface EntryScene {
  variant: EntryVariant;
  palette: EntryPalette;
  kingdomNameAr: string | null;
  rulerName: string | null;
  level: 1 | 2;
  /** 1-based day of the reign, from totalGameSeconds. */
  gameDay: number;
  /** 1-based month (30-day months, MONTH_DAYS) and day inside it. */
  month: number;
  dayOfMonth: number;
  population: number;
  provinces: number;
  gold: number;
  satisfaction: number;
  reputation: number;
  /** Null when there was no simulated absence (new game, or the king
   * was barely away) — the screen then quotes standing facts instead. */
  away: EntryAwayFacts | null;
}

export function paletteOfClock(state: GameState): EntryPalette {
  const minuteOfDay = minuteOfDayOf(state.clock);
  if (isNightMinute(minuteOfDay)) return 'night';
  const p = sunProgressOf(minuteOfDay);
  if (p < 0.18) return 'dawn';
  if (p > 0.82) return 'dusk';
  return 'day';
}

export function deriveEntryScene(
  state: GameState,
  awayReport: AwayReportData | null,
  hasSave: boolean
): EntryScene {
  const gameDay =
    Math.floor(state.clock.totalGameSeconds / CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY) + 1;
  const away: EntryAwayFacts | null =
    hasSave && awayReport && awayReport.daysElapsed >= 1
      ? {
          daysElapsed: Math.floor(awayReport.daysElapsed),
          births: awayReport.births,
          marriages: awayReport.marriages,
          populationDelta: awayReport.populationDelta,
          goldEarnedByShops: Math.floor(awayReport.goldEarnedByShops),
        }
      : null;
  return {
    variant: hasSave ? 'returning' : 'new',
    palette: paletteOfClock(state),
    kingdomNameAr: state.kingdomNameAr ?? null,
    rulerName: state.rulerName ?? null,
    level: mainObjectiveLevelFromState(state),
    gameDay,
    month: Math.floor((gameDay - 1) / MONTH_DAYS) + 1,
    dayOfMonth: ((gameDay - 1) % MONTH_DAYS) + 1,
    population: state.population,
    provinces: state.provinces.length,
    gold: Math.floor(state.gold),
    satisfaction: Math.round(state.satisfaction),
    reputation: Math.round(state.reputation),
    away,
  };
}

// ---------------------------------------------------------------------
// Boot stages — the real milestones of initializeGame + first render.
// ---------------------------------------------------------------------

export type BootStageId = 'save' | 'absence' | 'world';

export interface BootProgress {
  /** A persisted save was located, or genesis was rolled for a new one. */
  saveDone: boolean;
  /** Offline absence was simulated (or there was no absence to simulate). */
  absenceDone: boolean;
  /** The world scene under the entry screen rendered its first frames. */
  worldReady: boolean;
}

export const BOOT_STAGES: readonly BootStageId[] = ['save', 'absence', 'world'];

export function bootProgressFraction(p: BootProgress): number {
  const done = [p.saveDone, p.absenceDone, p.worldReady].filter(Boolean).length;
  return done / BOOT_STAGES.length;
}

export function bootComplete(p: BootProgress): boolean {
  return p.saveDone && p.absenceDone && p.worldReady;
}

// ---------------------------------------------------------------------
// Guest locks — the features a guest cannot use because the engine
// itself keys them on a registered account (Firebase uid). The list is
// data, not copy: the entry screen renders it before the guest chooses,
// and `gateModule` names the real module whose functions require the
// signed-in user, so the audit suite can verify every lock is real.
// ---------------------------------------------------------------------

export type GuestLockId =
  | 'cloud_save'
  | 'world_market'
  | 'embassies'
  | 'visas'
  | 'world_bourse'
  | 'world_map';

export interface GuestLock {
  id: GuestLockId;
  /** The module that implements the real account gate for this feature. */
  gateModule: string;
}

export const GUEST_LOCKS: readonly GuestLock[] = [
  { id: 'cloud_save', gateModule: 'src/net/cloudSync.ts' },
  { id: 'world_market', gateModule: 'src/net/worldMarket.ts' },
  { id: 'embassies', gateModule: 'src/net/worldEmbassies.ts' },
  { id: 'visas', gateModule: 'src/net/worldVisas.ts' },
  { id: 'world_bourse', gateModule: 'src/net/worldBourse.ts' },
  { id: 'world_map', gateModule: 'src/net/worldMap.ts' },
];

export function isGuestLocked(mode: EntryMode | null, feature: GuestLockId): boolean {
  void feature; // every listed feature shares the one real gate: an account
  return mode === 'guest';
}

// ---------------------------------------------------------------------
// Entry-mode persistence (localStorage, failure-tolerant: a storage
// error must never keep a king out of his kingdom).
// ---------------------------------------------------------------------

export const ENTRY_MODE_STORAGE_KEY = 'noor-al-shaab.entry-mode.v1';

const ENTRY_MODES: readonly EntryMode[] = ['returning', 'new', 'guest'];

export function loadEntryMode(): EntryMode | null {
  try {
    const raw = globalThis.localStorage?.getItem(ENTRY_MODE_STORAGE_KEY);
    return ENTRY_MODES.includes(raw as EntryMode) ? (raw as EntryMode) : null;
  } catch {
    return null;
  }
}

export function storeEntryMode(mode: EntryMode): void {
  try {
    globalThis.localStorage?.setItem(ENTRY_MODE_STORAGE_KEY, mode);
  } catch {
    // storage unavailable (private mode / quota) — the session still enters.
  }
}

export function clearEntryMode(): void {
  try {
    globalThis.localStorage?.removeItem(ENTRY_MODE_STORAGE_KEY);
  } catch {
    // nothing to clear reliably; harmless.
  }
}

// ---------------------------------------------------------------------
// V3.326 — one honest entry view: loading / story / start. Every
// number below is handed in from the live entry state (the same
// progress detail the bar reads, the same level the story queue
// reads, the same cloud gate that blocks the button) — the view
// invents no step, no reward and no completion. Opening the door
// (save + world settled) is declared as exactly that, never as
// "everything succeeded": a failed or timed-out unit stays failed
// or timed out, is never counted done and never raises the percent.
// ---------------------------------------------------------------------

export type EntryCloudGateViewState =
  | 'not-required'
  | 'pending'
  | 'ready'
  | 'failed'
  | 'timed-out';

export interface EntryLoadingStoryStartInput {
  doneUnits: number;
  totalUnits: number;
  failedUnits: number;
  timedOutUnits: number;
  pendingUnits: number;
  percent: number;
  /** Save + world settled (the two steps that gate the door). */
  essentialReady: boolean;
  playerLevel: number;
  signedIn: boolean;
  cloudGate: EntryCloudGateViewState;
  /** The player skipped the whole film in this entry. */
  storySkipped?: boolean;
}

export interface EntryLoadingStoryStartView {
  titleAr: string;
  linesAr: string[];
  storyParts: number;
  storySlides: number;
  nextLockedLevel: number | null;
}

export function entryLoadingStoryStartView(
  input: EntryLoadingStoryStartInput,
): EntryLoadingStoryStartView {
  const parts = lorePartsUpToLevel(input.playerLevel);
  const slides = parts.reduce(
    (sum, part) => sum + LORE_PART_SLIDES[part].length,
    0,
  );
  const nextLocked = nextLockedLorePart(input.playerLevel);
  const nextLockedLevel = nextLocked ? LORE_PART_LEVELS[nextLocked] : null;
  const cloudLine =
    input.cloudGate === 'pending'
      ? 'الحساب والسحابة: مسجل دخولك وبنفحص حفظك السحابي دلوقتي، والدخول مقفول لحد ما الفحص يخلص أو تنتهي مهلة الانتظار.'
      : input.cloudGate === 'ready'
        ? 'الحساب والسحابة: فحص حفظك السحابي خلص، والدخول بالمملكة بعد الفحص والتنزيل اللي استقر.'
        : input.cloudGate === 'failed'
          ? 'الحساب والسحابة: تعذر فحص حفظك السحابي، فتقدر تدخل بمملكتك على الجهاز — وده مش إثبات إنها متزامنة.'
          : input.cloudGate === 'timed-out'
            ? 'الحساب والسحابة: تأخر فحص حفظك السحابي عن مهلته، فتقدر تدخل بمملكتك على الجهاز — وده مش إثبات إنها متزامنة.'
            : 'الحساب والسحابة: من غير حساب مسجل مفيش فحص سحابي والحفظ على هذا الجهاز؛ الحفظ السحابي وسوق اللاعبين والسفارات والتأشيرات وبورصة العالم وخريطة العالم تحتاج حسابًا.';
  const linesAr = [
    `التحميل الآن: أنجزنا ${input.doneUnits} من ${input.totalUnits} من شؤون الاستقبال (${input.percent}%)؛ المتعثر ${input.failedUnits}، واللي انتهت مهلته ${input.timedOutUnits}، واللي لسه منتظر ${input.pendingUnits}.`,
    input.essentialReady
      ? 'باب الدخول: شرطا فتح الباب استقرا (الحفظ والمشهد)، لكن فتح الباب مش معناه إن كل وحدة نجحت؛ المتعثر واللي انتهت مهلته لا يُحسب منجزًا ولا يرفع النسبة.'
      : 'باب الدخول: لسه شرطا فتح الباب (الحفظ والمشهد) ما استقراش، فالدخول لسه مقفول؛ والمتعثر واللي انتهت مهلته لا يُحسب منجزًا ولا يرفع النسبة.',
    'النصيحة اللي شايفها واحدة لهذه الفتحة، مختارة من حالة مملكتك المحفوظة إن وجدت، ولا تتكرر ضمن آخر عشر نصائح إن وجد بديل يناسبك؛ هي إرشاد، مش وعد بنتيجة.',
    'زر الريفريش يعيد تحميل الصفحة من أولها؛ لا يكمل خطوة متعثرة في مكانها، ولا يضمن الاتصال أو الدخول.',
    cloudLine,
    `القصة: ضغطة «دخول المملكة» تقلب الزر فورًا إلى «${ENTERING_KINGDOM_TEXT}» أثناء فحص مستواك، وبعدها تشغل ${parts.length} ${parts.length === 1 ? 'جزءًا' : 'أجزاء'} حتى مستواك ${Math.floor(input.playerLevel)} (${slides} شريحة: ${parts.map((part) => LORE_PART_TITLES[part]).join('، ')}) في كل مرة، ولا جزء فوق مستواك${nextLockedLevel ? `؛ الجزء التالي يفتح عند المستوى ${nextLockedLevel}` : ''}. جلسة مستعادة وحدها لا تبدأ القصة قبل ما تسجل أو تضغط الدخول.`,
    `أثناء القصة: الشريحة تتقلب وحدها كل ${LORE_AUTO_FLIP_MS / 1000} ثوانٍ وتقف عند آخر شريحة ولا تدخلك اللعبة وحدها؛ تقدر تقلب أو تسحب، و«الفصل السابق/التالي» داخل حد مستواك، و«تخطي» ينهي الفيلم كله لهذه الدخلة والضغطة الجاية تعيده من الأول. صورة شريحة ناقصة تظهر مشهدًا مرسومًا بدل صورة مكسورة، فمش كل شريحة صورة واقعية بعد.`,
    input.storySkipped
      ? 'البدء: أنت تخطيت القصة هذه المرة، مش أكملتها؛ و«بدء اللعب» لا يدخلك وحدها، ضغطك وحده يرفع شاشة الدخول عن مملكة اتجهز حفظها أو تأسيسها أثناء التحميل، مش ينشئها لحظة الضغط ولا يمنح مكافأة.'
      : 'البدء: بعد نهاية القصة أو تخطيها يظهر «بدء اللعب» ولا دخول تلقائي؛ ضغطك وحده يرفع شاشة الدخول عن مملكة اتجهز حفظها أو تأسيسها أثناء التحميل، مش ينشئها لحظة الضغط ولا يمنح مكافأة.',
  ];
  return {
    titleAr: 'الدخول — تحميل وقصة وبدء',
    linesAr,
    storyParts: parts.length,
    storySlides: slides,
    nextLockedLevel,
  };
}
