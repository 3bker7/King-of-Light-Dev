// Noor Al-Shaab — B71 dynamic entry / loading screen logic (فريق التصميم,
// first build). Pure module: everything the entry screen shows is derived
// here from REAL game state — the golden rule applies to the first screen
// the player ever sees:
//   * the sky palette is a function of the kingdom's real clock
//     (evaluateSkyState over GameClock.secondsOfDay — V3.1058 one
//     visible lighting phase for icon, sky and lamps);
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

import { CLOCK_CONSTANTS } from './clock';
import { evaluateSkyState } from '../world3d/skyCycle';
import { MONTH_DAYS } from './constants';
import {
  LORE_PART_SLIDES,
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
  // V3.1058: ONE visible lighting phase source — the entry palette
  // derives from the same evaluateSkyState sample as sky and lamps
  // (icon boundary 18:00/06:00 inside it), no second boundary table.
  const sky = evaluateSkyState(state.clock.secondsOfDay);
  if (sky.isNight) return 'night';
  if (sky.phase === 'dawn') return 'dawn';
  if (sky.phase === 'dusk') return 'dusk';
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
          // V3.1622: shop profit settles in silver — keep it exact
          // (forged/NaN/negative read zero), never floored to gold.
          goldEarnedByShops: Number.isFinite(awayReport.goldEarnedByShops)
            ? Math.max(0, awayReport.goldEarnedByShops)
            : 0,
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
  /** Auth truth latched on a real callback (V3.2298). Before
   * it, signedIn=false means unknown, never proven guest. */
  authResolved: boolean;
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
  // V3.402 — owner defect (screenshot 2026-12-16 19:33 EET): this
  // card was a huge technical wall under the sign-in/guest buttons
  // (loading units, failed/timed-out counts, door conditions, tip /
  // refresh / cloud / story mechanics). Owner law: short plain words,
  // nothing technical on the player's face. At most two short lines:
  // ready/loading, then the save state the player must know. No
  // entry/save/story/loading logic changed; story data below is the
  // same computed parts/slides/next level as before.
  // V3.2385: 'not-required' only means no uid yet. Before
  // authResolved that is unknown — a restored session may
  // still arrive — so no save line at all under the neutral
  // card (it already explains the check); the guest promise
  // appears only once auth resolves with no user.
  const cloudLine =
    input.cloudGate === 'pending'
      ? 'بنشوف حفظ حسابك… استنى لحظة.'
      : input.cloudGate === 'ready'
        ? 'حفظ حسابك جاهز.'
        : input.cloudGate === 'failed' || input.cloudGate === 'timed-out'
          ? 'ما قدرناش نشوف حفظ حسابك — ادخل بحفظ الجهاز.'
          : input.authResolved
            ? 'كضيف، حفظك على الجهاز ده بس.'
            : null;
  const linesAr = [
    // V3.966: essential-ready (save+world) opens the door below
    // 100 — name the door and the real percent, never claim the
    // kingdom fully ready until every unit settles.
    // V3.974 (Instinct: frozen «التحميل 92%»): once nothing is
    // pending and a unit failed/timed out, loading is over — the
    // card declares the stumble instead of a percent that will
    // never move again. The percent itself stays honest below 100.
    // V3.2388: before authResolved the open door is guest
    // entry (enterKingdom never waits for auth) — name it, or
    // the line contradicts «بنتأكد إن كان عندك حساب.» above.
    // V3.2395: while the cloud gate is pending every entry
    // button is disabled — the door line must not promise
    // entry («تقدر تدخل دلوقتي») over that disabled button,
    // contradicting the wait line below it. Declare
    // preparation/readiness only; settled gates unchanged.
    input.essentialReady && input.percent >= 100
      ? input.cloudGate === 'pending'
        ? 'مملكتك جاهزة.'
        : input.authResolved
          ? 'مملكتك جاهزة — ادخل.'
          : 'مملكتك جاهزة — ادخل كضيف.'
      : input.essentialReady
        ? input.cloudGate === 'pending'
          ? `بنجهّز دخولك… التحميل ${input.percent}%`
          : input.authResolved
            ? `تقدر تدخل دلوقتي — التحميل ${input.percent}%`
            : `تقدر تدخل كضيف دلوقتي — التحميل ${input.percent}%`
        : `بنجهّز مملكتك… ${input.percent}%`,
    ...(cloudLine ? [cloudLine] : []),
  ];
  return {
    titleAr: 'الدخول',
    linesAr,
    storyParts: parts.length,
    storySlides: slides,
    nextLockedLevel,
  };
}
