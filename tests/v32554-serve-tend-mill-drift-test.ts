// V3.2554 — serve/tend stepMill drift (Instinct trader
// displacement 20.7px): doorstep serve/tend workers
// milled up to 1.0u from a personal spot already offset
// from the door, plus 0.55 separation — body wandered
// around the shop instead of tending its frontage.
// Serve/tend mill cap 0.45u, radii <=0.45; field and
// break milling unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { millAnchorCap } from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2554',
  Number(GAME_VERSION.replace('V3.', '')) >= 2554, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32554-serve-tend-mill-drift-test.ts'"));

const pa: any = await import('../src/world3d/peopleAgents');
ok('serve mill cap beside frontage',
  millAnchorCap('WORKING', false, 'serve' as any) <= 0.45);
ok('tend mill cap beside frontage',
  millAnchorCap('WORKING', true, 'tend' as any) <= 0.45);
ok('field work mill unchanged',
  millAnchorCap('WORKING', false, 'hoe' as any) === 1.0);
ok('break roam unchanged',
  millAnchorCap('ON_BREAK', true) === 5.2 &&
  millAnchorCap('ON_BREAK', false) === 3.4);
const radii = pa.millRadii;
ok('mill radii helper exists', typeof radii === 'function');
if (typeof radii === 'function') {
  ok('serve radii within cap',
    Math.max(...radii('WORKING', false, 'serve')) <= 0.45);
  ok('tend radii within cap',
    Math.max(...radii('WORKING', true, 'tend')) <= 0.45);
  ok('field radii unchanged',
    JSON.stringify(radii('WORKING', false, 'hoe')) ===
      '[0.45,0.7,0.95]');
  ok('break radii unchanged',
    JSON.stringify(radii('ON_BREAK', false)) === '[1.6,2.2,2.9]');
}
const src = read('src/world3d/peopleAgents.ts');
ok('stepMill uses action-aware cap and radii',
  src.includes('millAnchorCap(a.state, crowdedEscape, millAction, a.workSpot?.themeId)') &&
  src.includes('millRadii(a.state, crowdedEscape, millAction, a.workSpot?.themeId)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
