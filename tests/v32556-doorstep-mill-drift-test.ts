// V3.2556 — knead/hammer/dig doorstep mill drift:
// baker/miller, craftsman and miner are fixed-station
// workers (oven/anvil/mine face) but milled up to 1.0u
// from a personal spot already offset from the door,
// plus 0.55 separation = 2.10u worst visible, kneading/
// hammering/digging in air away from the station.
// Same law as serve/tend V3.2554: cap 0.45u, radii
// <=0.45. Field hoe/saw/fish and break unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { millAnchorCap, millRadii }
  from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version V3.2556', Number(GAME_VERSION.replace('V3.', '')) >= 2556, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32556-doorstep-mill-drift-test.ts'"));

for (const a of ['knead', 'hammer', 'dig']) {
  ok(`${a} mill cap beside station`,
    millAnchorCap('WORKING', false, a as any) <= 0.45);
  ok(`${a} crowded mill cap beside station`,
    millAnchorCap('WORKING', true, a as any) <= 0.45);
  ok(`${a} radii within cap`,
    Math.max(...millRadii('WORKING', false, a as any)) <= 0.45);
}
ok('serve/tend law kept',
  millAnchorCap('WORKING', false, 'serve' as any) <= 0.45 &&
  millAnchorCap('WORKING', false, 'tend' as any) <= 0.45);
for (const a of ['hoe', 'saw', 'fish']) {
  ok(`${a} field mill unchanged`,
    millAnchorCap('WORKING', false, a as any) === 1.0 &&
    JSON.stringify(millRadii('WORKING', false, a as any)) ===
      '[0.45,0.7,0.95]');
}
ok('break roam unchanged',
  millAnchorCap('ON_BREAK', true) === 5.2 &&
  millAnchorCap('ON_BREAK', false) === 3.4 &&
  JSON.stringify(millRadii('ON_BREAK', false)) === '[1.6,2.2,2.9]');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
