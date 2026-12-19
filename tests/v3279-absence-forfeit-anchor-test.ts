// V3.281 — forfeiting an untrusted absence must never let that same
// window settle later. Offline, there is no honest trusted timestamp
// to stamp at the click, so the save carries a pending-anchor mark:
// the first later trusted sample becomes the new anchor and grants
// nothing for everything before it. If trusted time is already known
// at the click, that moment becomes the anchor immediately.
import { readFileSync } from 'node:fs';
import {
  clearTrustedTimeSampleForTests,
  noteTrustedTimeSample,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, PersistedSaveData } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const sample = (serverNowMs: number): TrustedTimeSample => ({
  serverNowMs,
  deviceNowMs: serverNowMs,
  performanceNowMs: 0,
  source: 'test',
});

clearTrustedTimeSampleForTests();
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const anchored: GameState = { ...fresh, trustedSavedAt: T0 };
const saved = serializeGameState(anchored, T0);
saved.lastSavedAt = T0;
saved.trustedSavedAt = T0;

check('version stamp V3.281', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// The defect path: trusted anchor exists, return is disconnected, so
// the gate is pending and the player chooses to enter without the
// absence. Before the fix the old anchor survived that choice and a
// later online return settled the whole waived window.
const disconnected = simulateOfflineProgress(saved, T0 + 48 * HOUR, {
  trustedSample: null,
  deviceNowMs: T0 + 48 * HOUR,
  legacySimulation: false,
});
check('disconnected return is pending and grants nothing',
  disconnected.absenceWindow.pending
  && disconnected.absenceWindow.elapsedSeconds === 0
  && disconnected.restored.trustedSavedAt === T0);

const forfeited = gameReducer(anchored, {
  type: 'FORFEIT_PENDING_ABSENCE',
  trustedNowMs: null,
} as never);
check('offline forfeit marks pending trusted anchor',
  (forfeited as GameState).absenceForfeitPendingAnchor === true);
check('offline forfeit preserves progress',
  forfeited.day === anchored.day
  && forfeited.gold === anchored.gold
  && forfeited.population === anchored.population);

const forfeitedSave = serializeGameState(forfeited, T0 + 48 * HOUR);
check('pending-anchor mark persists in save',
  forfeitedSave.absenceForfeitPendingAnchor === true);
check('old anchor is retained only as inert history',
  forfeitedSave.trustedSavedAt === T0);
check('pending-anchor mark survives hydrate',
  hydrateGameState(forfeitedSave).absenceForfeitPendingAnchor === true);

// Reopening still offline must not trap the player in the same gate
// again, and must not move kingdom time.
const reopenedOffline = simulateOfflineProgress(
  forfeitedSave,
  T0 + 72 * HOUR,
  {
    trustedSample: null,
    deviceNowMs: T0 + 72 * HOUR,
    legacySimulation: false,
  }
);
check('forfeited save reopens offline without pending gate',
  !reopenedOffline.absenceWindow.pending
  && reopenedOffline.absenceWindow.elapsedSeconds === 0
  && reopenedOffline.restored.day === saved.day);
check('offline reopen keeps pending-anchor mark',
  reopenedOffline.restored.absenceForfeitPendingAnchor === true);

// First trusted sample after the waiver establishes the new anchor;
// it settles none of the waived 72 hours.
const anchoredAgain = simulateOfflineProgress(
  reopenedOffline.restored,
  T0 + 72 * HOUR,
  {
    trustedSample: sample(T0 + 72 * HOUR),
    deviceNowMs: T0 + 72 * HOUR,
    legacySimulation: false,
  }
);
check('first trusted sample after forfeit grants zero waived time',
  anchoredAgain.absenceWindow.elapsedSeconds === 0
  && anchoredAgain.restored.day === saved.day
  && anchoredAgain.awayReport?.elapsedSeconds === 0,
  JSON.stringify(anchoredAgain.absenceWindow));
check('first trusted sample becomes the new anchor',
  anchoredAgain.restored.trustedSavedAt === T0 + 72 * HOUR
  && anchoredAgain.restored.absenceForfeitPendingAnchor === undefined);
check('anchor declaration says waived window will not be counted',
  (anchoredAgain.awayReport?.absence?.declarationAr ?? '').includes('مش هتتحسب بعدين'));

// Absence after that new anchor is legitimate and still settles.
const later = simulateOfflineProgress(
  anchoredAgain.restored,
  T0 + 73 * HOUR,
  {
    trustedSample: sample(T0 + 73 * HOUR),
    deviceNowMs: T0 + 73 * HOUR,
    legacySimulation: false,
  }
);
check('absence after new anchor settles normally',
  later.absenceWindow.elapsedSeconds === 3600
  && later.restored.day === saved.day + 1,
  JSON.stringify(later.absenceWindow));

// If trusted time is known at the forfeit click (for example the
// clock-backward gate), that moment is the anchor immediately; a
// return one hour later settles one hour, not the whole old window.
const forfeitedWithTrustedNow = gameReducer(anchored, {
  type: 'FORFEIT_PENDING_ABSENCE',
  trustedNowMs: T0 + 48 * HOUR,
} as never);
check('trusted-now forfeit anchors immediately without pending mark',
  forfeitedWithTrustedNow.trustedSavedAt === T0 + 48 * HOUR
  && forfeitedWithTrustedNow.absenceForfeitPendingAnchor === undefined);
const trustedNowSave = serializeGameState(
  forfeitedWithTrustedNow,
  T0 + 48 * HOUR
);
const oneHourLater = simulateOfflineProgress(
  trustedNowSave,
  T0 + 49 * HOUR,
  {
    trustedSample: sample(T0 + 49 * HOUR),
    deviceNowMs: T0 + 49 * HOUR,
    legacySimulation: false,
  }
);
check('trusted-now forfeit settles only post-forfeit hour',
  oneHourLater.absenceWindow.elapsedSeconds === 3600
  && oneHourLater.restored.day === saved.day + 1);

// A fresh trusted stamp during ordinary saving also resolves the
// pending mark: the stamp is extrapolated monotonically to the save
// moment, which is after the waiver, so no pre-waiver time can be
// claimed from it.
const realNow = Date.now();
noteTrustedTimeSample({
  serverNowMs: realNow,
  deviceNowMs: realNow,
  performanceNowMs: typeof performance !== 'undefined' ? performance.now() : 0,
  source: 'test',
});
const stampedSave = serializeGameState(forfeited, realNow);
clearTrustedTimeSampleForTests();
check('fresh trusted save stamp clears pending mark',
  stampedSave.absenceForfeitPendingAnchor === undefined
  && typeof stampedSave.trustedSavedAt === 'number'
  && stampedSave.trustedSavedAt >= realNow);

// Only the exact boolean mark is honored; a forged truthy value does
// not suppress a legitimate trusted absence.
const forged = {
  ...saved,
  absenceForfeitPendingAnchor: 'yes',
} as unknown as PersistedSaveData;
check('forged pending mark does not survive hydrate',
  hydrateGameState(forged).absenceForfeitPendingAnchor === undefined);
const forgedSettle = simulateOfflineProgress(forged, T0 + HOUR, {
  trustedSample: sample(T0 + HOUR),
  deviceNowMs: T0 + HOUR,
  legacySimulation: false,
});
check('forged pending mark does not block trusted absence',
  forgedSettle.absenceWindow.elapsedSeconds === 3600);

// Wiring: App must persist the forfeit before closing the gate; a
// failed write keeps the gate instead of claiming the waiver stuck.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check('App dispatches forfeit action',
  app.includes("type: 'FORFEIT_PENDING_ABSENCE'"));
check('App persists forfeit before closing gate',
  app.includes('if (!saveGameToStorage(forfeitedState))'));
check('App declaration names first trusted anchor honestly',
  app.includes('الغيبة الجاية تتحسب من رجوع النت'));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
