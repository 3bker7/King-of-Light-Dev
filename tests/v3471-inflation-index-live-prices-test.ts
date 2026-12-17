// V3.471 — the inflation index lagged live prices and jumped on
// re-entry. Chain trades move bourse prices in the same second
// (applyInstantTrades on every tick, and the king's own trade), but
// inflationIndex was only recomputed at day rollover, so the bourse
// panel / advisor / istisna margin read a stale index all day — a
// 2-hour simulation stored 102 while its own prices computed 103,
// and hydrate (which recomputes from prices) made it jump on
// re-entry with no trade in between. Law: the index always equals
// computeInflationIndex(current prices), on every path that moves
// prices (tick, king trade, absence segment).
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { computeInflationIndex } from '../src/game/economy';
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
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
// One-minute simulation first (owner law), index honest throughout.
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation index matches prices',
  sim.inflationIndex === computeInflationIndex(sim.prices),
  `${sim.inflationIndex} vs ${computeInflationIndex(sim.prices)}`);
// Two hours: chain trades move prices intra-day.
for (let i = 60; i < 7200; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('simulation moved prices', Object.values(sim.prices).some((p) => p !== 10));
check('index matches live prices after intra-day trades',
  sim.inflationIndex === computeInflationIndex(sim.prices),
  `${sim.inflationIndex} vs ${computeInflationIndex(sim.prices)}`);
const restored = hydrateGameState(serializeGameState(sim, T + 7200000));
check('index does not jump on re-entry',
  restored.inflationIndex === sim.inflationIndex,
  `${sim.inflationIndex} -> ${restored.inflationIndex}`);
check('restored index matches restored prices',
  restored.inflationIndex === computeInflationIndex(restored.prices));

// King trade path: a real buy that moves the price updates the index
// in the same second.
const rich: GameState = { ...sim, gold: sim.gold + 100000 };
const bought = gameReducer(rich, {
  type: 'TRADE_RESOURCE', resource: 'wheat', side: 'buy', quantity: 50,
} as never);
check('king trade index matches prices',
  bought.inflationIndex === computeInflationIndex(bought.prices),
  `${bought.inflationIndex} vs ${computeInflationIndex(bought.prices)}`);

console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
