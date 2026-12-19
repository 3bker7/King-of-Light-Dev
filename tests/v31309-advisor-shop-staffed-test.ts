// V3.1309 — smarter advisor: a shop with no worker sells nothing
// (foodChannel requires a staffed shop slot), but advisorShopState
// counted any non-degraded shop as working, so the advisor stayed
// silent while citizens could not buy. Unstaffed shop is opened.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorShopState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1309, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31309-advisor-shop-staffed-test.ts'"));

const shopCube: any = {
  id: 7, owner: 'player', themeId: 'shop', secondThemeId: null,
  degraded: false, builtAt: 0,
};
const unstaffed: any = (advisorShopState as any)([shopCube], [], 0);
ok('unstaffed shop is not working', unstaffed.working === false,
  JSON.stringify(unstaffed));
ok('unstaffed shop offered for opening', unstaffed.idleCubeId === 7,
  JSON.stringify(unstaffed));
ok('unstaffed shop not called degraded', unstaffed.degraded === false,
  JSON.stringify(unstaffed));

const degraded: any = (advisorShopState as any)(
  [{ ...shopCube, degraded: true }], [], 0);
ok('degraded shop still degraded, not working',
  degraded.working === false && degraded.degraded === true &&
  degraded.idleCubeId === 7, JSON.stringify(degraded));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
// Nobody can staff anything: every working-age citizen is gone, so
// the standing shop has no worker and the step must name it.
const noWorkers: any = {
  ...fresh,
  citizens: fresh.citizens.map((c: any) => ({ ...c, ageYears: 70 })),
};
const step: any = deriveFirstStep(noWorkers, 2);
ok('first step names the unstaffed shop or an earlier shortage',
  step.id !== 'goals', JSON.stringify(step));
if (step.id === 'shop') {
  ok('shop step opens the shop, lines under 12 words',
    step.action.type === 'focus_cube' &&
    [step.titleAr, step.reasonAr, step.buttonAr]
      .every((s: string) => s.split(/\s+/).length < 12),
    JSON.stringify(step));
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31309 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
