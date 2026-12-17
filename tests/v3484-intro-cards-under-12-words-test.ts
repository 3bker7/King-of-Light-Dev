// V3.484 — owner correction 2026-12-17, slice 2: advisor intro
// cards (benefit + help) are detail text in full and must not
// reach 12 words each. Quick understandable summary, real
// numbers kept, no logic invented or deleted from the engine.
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
ok(CHAIN_INTRO_CARDS.length >= 28, 'all intro cards checked', String(CHAIN_INTRO_CARDS.length));
for (const card of CHAIN_INTRO_CARDS) {
  ok(words(card.benefitAr) < 12, `benefit ${card.id} under 12`, `${words(card.benefitAr)}: ${card.benefitAr}`);
  ok(words(card.helpAr) < 12, `help ${card.id} under 12`, `${words(card.helpAr)}: ${card.helpAr}`);
}
const byId = Object.fromEntries(CHAIN_INTRO_CARDS.map((c) => [c.id, c]));
ok(byId.kings_coin.benefitAr.includes('8-12'), 'numbers kept kings coin price');
ok(byId.flax.benefitAr.includes('75'), 'numbers kept flax');
ok(byId.tool_craft.benefitAr.includes('134'), 'numbers kept tools');
ok(byId.cemetery.helpAr.includes('30'), 'numbers kept cemetery');
ok(byId.clinic.helpAr.includes('12'), 'numbers kept clinic');

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');
console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
