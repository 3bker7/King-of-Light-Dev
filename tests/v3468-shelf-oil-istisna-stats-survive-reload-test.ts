// V3.468 — the last dropped last-month stats must survive reload.
// The monthly settlement records shelf food units sold (the mizan
// basics-coverage gauge and the fish chain line read it), oil units
// burned in bakery ovens and blacksmith forges, and the istisna
// month (installments paid, deferred added, missed count, collateral
// sold — gold on the copper step). Both hydrate sanitizers dropped
// all seven fields, so re-entering erased the recorded month: the
// coverage gauge lost its denominator and the istisna month read as
// never happened. Law: counts revive whole, istisna gold revives on
// the copper step, forged negatives/junk invent nothing.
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
    shelfFoodUnitsSold: 137,
    oilOvenFuelUnits: 3,
    oilForgeFuelUnits: 2,
    istisnaInstallmentsPaid: 12.375,
    istisnaDeferredAdded: 4.625,
    istisnaMissed: 1,
    istisnaCollateralSold: 88.5,
  },
};
const restored = hydrateGameState(serializeGameState(state, T));
const s = restored.lastMonthStats;
check('shelf food units survive for coverage gauge', s.shelfFoodUnitsSold === 137, JSON.stringify(s));
check('oven oil units survive', s.oilOvenFuelUnits === 3, JSON.stringify(s));
check('forge oil units survive', s.oilForgeFuelUnits === 2, JSON.stringify(s));
check('istisna installments survive on copper step', s.istisnaInstallmentsPaid === 12.375, JSON.stringify(s));
check('istisna deferred survives on copper step', s.istisnaDeferredAdded === 4.625, JSON.stringify(s));
check('istisna missed count survives', s.istisnaMissed === 1, JSON.stringify(s));
check('istisna collateral survives', s.istisnaCollateralSold === 88.5, JSON.stringify(s));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  lastMonthStats: { ...state.lastMonthStats,
    shelfFoodUnitsSold: -5,
    oilOvenFuelUnits: 3.9,
    oilForgeFuelUnits: 'x',
    istisnaInstallmentsPaid: -2,
    istisnaDeferredAdded: 4.626,
    istisnaMissed: Number.NaN,
    istisnaCollateralSold: 'junk' },
} as never);
const f = forged.lastMonthStats;
check('forged negative shelf units invent nothing', f.shelfFoodUnitsSold === 0, JSON.stringify(f));
check('forged oven units floor whole', f.oilOvenFuelUnits === 3, JSON.stringify(f));
check('forged junk forge units dropped', f.oilForgeFuelUnits === undefined, JSON.stringify(f));
check('forged negative installments invent nothing', f.istisnaInstallmentsPaid === 0, JSON.stringify(f));
check('forged off-step deferred snaps to copper step', f.istisnaDeferredAdded === 4.625, JSON.stringify(f));
check('forged NaN missed dropped', f.istisnaMissed === undefined, JSON.stringify(f));
check('forged junk collateral dropped', f.istisnaCollateralSold === undefined, JSON.stringify(f));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
