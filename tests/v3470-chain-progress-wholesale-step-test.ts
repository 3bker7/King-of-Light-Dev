// V3.470 — chain cycle progress and wholesale treasury gold were
// rewritten down on re-entry. Progress advances by a fractional pace
// (worker pace factor x path multiplier; a 1-hour simulation left
// 52.5 / 50.4 on real buildings), but the chain hydrate sanitizer
// floored it with sanitizeTotal, so every re-entry stole the fraction
// of the cycle already worked. Same family: totals.wholesaleToTreasuryGold
// is recorded as silver/100 (chains.ts, spending.ts) yet floored to
// whole gold on load, erasing sub-gold wholesale earnings from the
// lifetime record the absence report diffs. Law: every record revives
// on the step it was recorded on; forged negatives/junk invent nothing.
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
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
const keys = Object.keys(sim.chains.progress);
check('simulation left real chain progress keys', keys.length >= 2, keys.join(','));
const [k1, k2] = keys;
const state: GameState = {
  ...sim,
  chains: {
    ...sim.chains,
    progress: { ...sim.chains.progress, [k1]: 52.5, [k2]: 0.4 },
    totals: { ...sim.chains.totals, wholesaleToTreasuryGold: 123.45 },
  },
};
const restored = hydrateGameState(serializeGameState(state, T + 3600000));
check('fractional cycle progress survives exact', restored.chains.progress[k1] === 52.5,
  String(restored.chains.progress[k1]));
check('sub-tick progress not erased', restored.chains.progress[k2] === 0.4,
  String(restored.chains.progress[k2]));
check('wholesale treasury gold survives exact',
  restored.chains.totals.wholesaleToTreasuryGold === 123.45,
  String(restored.chains.totals.wholesaleToTreasuryGold));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T + 3600000);
const forged = hydrateGameState({ ...unstamped,
  chains: { ...state.chains,
    progress: { [k1]: -3, [k2]: 'x' },
    totals: { ...state.chains.totals, wholesaleToTreasuryGold: -9 },
  },
} as never);
check('forged negative progress invents nothing', (forged.chains.progress[k1] ?? 0) === 0);
check('forged junk progress invents nothing', (forged.chains.progress[k2] ?? 0) === 0);
check('forged negative wholesale gold invents nothing',
  forged.chains.totals.wholesaleToTreasuryGold === 0);
const forged2 = hydrateGameState({ ...unstamped,
  chains: { ...state.chains,
    totals: { ...state.chains.totals, wholesaleToTreasuryGold: 12.346 },
  },
} as never);
check('forged off-step wholesale gold snaps to copper step',
  forged2.chains.totals.wholesaleToTreasuryGold === 12.345,
  String(forged2.chains.totals.wholesaleToTreasuryGold));

let after: GameState = restored;
for (let i = 0; i < 60; i++) after = gameReducer(after, { type: 'TICK', now: T + 3600000 + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(after.gold) && after.citizens.length > 0);
console.log(`population ${after.citizens.length} satisfaction ${after.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
