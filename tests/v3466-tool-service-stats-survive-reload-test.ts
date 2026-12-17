// V3.466 — last-month tool-service stats must survive reload.
// The monthly settlement records repairs served/unmet, consumables
// drawn/unmet and repair fees collected (gold-equivalent, silver/100,
// e.g. 0.225). The advisor warns from the unmet counts and the tools
// chain line reads served/unmet. Both hydrate sanitizers dropped all
// five fields, so re-entering erased the recorded month: the advisor
// warning vanished and the chain line read zero. Law: counts revive
// whole, collected fees revive on the copper step, forged negatives
// invent nothing.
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
    toolRepairsServed: 9,
    toolRepairsUnmet: 7,
    toolConsumablesDrawn: 5,
    toolConsumablesUnmet: 3,
    toolRepairCollected: 0.225,
  },
};
const restored = hydrateGameState(serializeGameState(state, T));
const s = restored.lastMonthStats;
check('repairs served survives', s.toolRepairsServed === 9, JSON.stringify(s));
check('repairs unmet survives for advisor', s.toolRepairsUnmet === 7, JSON.stringify(s));
check('consumables drawn survives', s.toolConsumablesDrawn === 5, JSON.stringify(s));
check('consumables unmet survives for advisor', s.toolConsumablesUnmet === 3, JSON.stringify(s));
check('repair fees keep copper step', s.toolRepairCollected === 0.225, JSON.stringify(s));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  lastMonthStats: { ...state.lastMonthStats,
    toolRepairsServed: -4,
    toolRepairsUnmet: 7.9,
    toolConsumablesDrawn: 'x',
    toolConsumablesUnmet: Number.NaN,
    toolRepairCollected: 1.234 },
} as never);
check('forged negative count invents nothing',
  forged.lastMonthStats.toolRepairsServed === 0,
  JSON.stringify(forged.lastMonthStats));
check('forged count floors whole', forged.lastMonthStats.toolRepairsUnmet === 7,
  JSON.stringify(forged.lastMonthStats));
check('forged junk count dropped', forged.lastMonthStats.toolConsumablesDrawn === undefined,
  JSON.stringify(forged.lastMonthStats));
check('forged NaN count dropped', forged.lastMonthStats.toolConsumablesUnmet === undefined,
  JSON.stringify(forged.lastMonthStats));
check('forged off-step fees snap to copper step',
  forged.lastMonthStats.toolRepairCollected === 1.235,
  JSON.stringify(forged.lastMonthStats));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
