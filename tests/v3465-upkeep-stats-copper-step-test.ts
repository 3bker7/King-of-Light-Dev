// V3.465 — last-month upkeep stats must keep their recorded step.
// Upkeep is 0.5 gold per built slot scaled by the founding ramp
// (25/50/75/100%), so due/paid are recorded in gold on the copper
// step (e.g. 12.375 due, 11.625 paid; a young kingdom owes 0.375).
// Both hydrate sanitizers floored them to whole gold: re-entering
// rewrote the statement downward, hid a sub-gold upkeep entirely
// (0.375 -> 0) and could erase the paid<due gap the advisor warns
// about. Law: upkeep money revives on the copper step, counts stay
// whole, forged negatives invent nothing.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));
const state: GameState = {
  ...fresh,
  lastMonthStats: {
    ...fresh.lastMonthStats,
    upkeepDue: 12.375, upkeepPaid: 11.625, theftsAttempted: 4,
  },
};
const restored = hydrateGameState(serializeGameState(state, T));
const s = restored.lastMonthStats;
check('upkeep due keeps copper step', s.upkeepDue === 12.375, JSON.stringify(s));
check('upkeep paid keeps copper step', s.upkeepPaid === 11.625, JSON.stringify(s));
check('paid<due gap survives for advisor', (s.upkeepPaid ?? 0) < (s.upkeepDue ?? 0), JSON.stringify(s));
check('counts stay whole', s.theftsAttempted === 4, JSON.stringify(s));

const young: GameState = {
  ...fresh,
  lastMonthStats: { ...fresh.lastMonthStats, upkeepDue: 0.375, upkeepPaid: 0.125 },
};
const youngRestored = hydrateGameState(serializeGameState(young, T));
check('sub-gold upkeep not hidden',
  youngRestored.lastMonthStats.upkeepDue === 0.375 &&
  youngRestored.lastMonthStats.upkeepPaid === 0.125,
  JSON.stringify(youngRestored.lastMonthStats));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  lastMonthStats: { ...state.lastMonthStats,
    upkeepDue: -5, upkeepPaid: 1.234, theftsAttempted: 4.9 },
} as never);
check('forged negative upkeep invents nothing',
  forged.lastMonthStats.upkeepDue === 0,
  JSON.stringify(forged.lastMonthStats));
check('forged off-step upkeep snaps to copper step',
  forged.lastMonthStats.upkeepPaid === 1.235,
  JSON.stringify(forged.lastMonthStats));
check('forged count floors whole', forged.lastMonthStats.theftsAttempted === 4,
  JSON.stringify(forged.lastMonthStats));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
