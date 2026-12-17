// V3.462 — bourse price history must keep its copper step on reload.
// Daily closes are recorded with roundToCopperStep (half-silver
// steps: wheat 10.5, 12.5, 15.5 in a live simulation), but the
// hydrate sanitizer floored every history value, so re-entering
// silently rewrote the recorded closes downward (15.5 -> 15) and
// distorted the bourse chart and the advisor's trend read. Law:
// price history revives on the copper step it was recorded on,
// stock/sold history stays floored whole units, and forged values
// invent nothing beyond the step and the floor.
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
  priceHistory: { wheat: [10.5, 12, 12.5, 15.5] },
  stockHistory: { wheat: [3.7, 4.2] },
  soldHistory: { wheat: [2.9, 1.1] },
};
const restored = hydrateGameState(serializeGameState(state, T));
check('price closes keep copper step',
  JSON.stringify(restored.priceHistory.wheat) === '[10.5,12,12.5,15.5]',
  JSON.stringify(restored.priceHistory.wheat));
check('stock history stays whole units',
  JSON.stringify(restored.stockHistory.wheat) === '[3,4]',
  JSON.stringify(restored.stockHistory.wheat));
check('sold history stays whole units',
  JSON.stringify(restored.soldHistory.wheat) === '[2,1]',
  JSON.stringify(restored.soldHistory.wheat));

// Forged values (unstamped legacy path): off-step snaps to the
// copper step, below-floor lifts to the minimum close, junk drops.
const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  priceHistory: { wheat: [9.3, 0.4, 'x', Number.NaN, -5] },
} as never);
check('forged off-step price snaps to copper step',
  forged.priceHistory.wheat?.[0] === 9.5,
  JSON.stringify(forged.priceHistory.wheat));
check('forged below-floor prices lift to minimum',
  forged.priceHistory.wheat?.[1] === 1 && forged.priceHistory.wheat?.[2] === 1,
  JSON.stringify(forged.priceHistory.wheat));
check('junk history values dropped',
  forged.priceHistory.wheat?.length === 3,
  JSON.stringify(forged.priceHistory.wheat));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
