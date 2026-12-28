// V3.2818 — build card showed only the moved price; a lamp post
// (no materials, basket index) could read ≠15 with no base named.
// Card now names the base when the live price differs from it.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices, THEMES } from '../src/game/constants';
import { derivedBuildCost } from '../src/game/pricing';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2818',
  Number(GAME_VERSION.replace('V3.', '')) >= 2818, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32818-lamp-base-price-line-test.ts'"));
ok('lamp base is 15', THEMES.lamp_post.cost === 15);
ok('anchor price equals base',
  derivedBuildCost('lamp_post', createInitialPrices()) === 15);
const inflated = Object.fromEntries(
  Object.entries(createInitialPrices()).map(([k, v]) => [k, (v as number) * 2]));
ok('lamp price moves with basket',
  derivedBuildCost('lamp_post', inflated as never) !== 15,
  String(derivedBuildCost('lamp_post', inflated as never)));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('card names base when moved',
  dock.includes('buildCost !== def.cost') && dock.includes('أساسه'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
