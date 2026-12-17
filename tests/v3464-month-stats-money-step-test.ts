// V3.464 — last-month money stats must keep their recorded step.
// taxWithheld/grantsPaid are recorded in gold as silver/100 (e.g.
// 12.34) and food/leisure revenue + import/leisure sinks in silver
// on the copper half-step, but both hydrate sanitizers floored
// every field to whole units: re-entering rewrote the month's
// statement downward and hid sub-gold tax/grants entirely
// (0.56 -> 0). Law: money fields revive on the step they were
// recorded on, counts stay whole, forged negatives invent nothing.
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
    foodRevenue: 123.5, leisureRevenue: 45.5, businessTax: 16,
    importSink: 789.5, leisureSink: 12.5, unmetFood: 3,
    taxWithheld: 12.34, grantsPaid: 0.56,
  },
};
const restored = hydrateGameState(serializeGameState(state, T));
const s = restored.lastMonthStats;
check('gold revenue keeps copper step', s.foodRevenue === 123.5 && s.leisureRevenue === 45.5, JSON.stringify(s));
check('gold sinks keep copper step', s.importSink === 789.5 && s.leisureSink === 12.5, JSON.stringify(s));
check('gold tax/grants keep silver step', s.taxWithheld === 12.34 && s.grantsPaid === 0.56, JSON.stringify(s));
check('counts stay whole', s.businessTax === 16 && s.unmetFood === 3, JSON.stringify(s));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  lastMonthStats: { ...state.lastMonthStats,
    foodRevenue: -5, taxWithheld: 'x', grantsPaid: 0.567, importSink: 10.3, unmetFood: 3.9 },
} as never);
check('forged negative/junk money invents nothing',
  forged.lastMonthStats.foodRevenue === 0 && forged.lastMonthStats.taxWithheld === 0,
  JSON.stringify(forged.lastMonthStats));
check('forged off-step gold snaps to copper step',
  forged.lastMonthStats.grantsPaid === 0.565,
  JSON.stringify(forged.lastMonthStats));
check('forged gold sink on copper step survives exact (V3.469)',
  forged.lastMonthStats.importSink === 10.3,
  JSON.stringify(forged.lastMonthStats));
check('forged count floors whole', forged.lastMonthStats.unmetFood === 3,
  JSON.stringify(forged.lastMonthStats));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
