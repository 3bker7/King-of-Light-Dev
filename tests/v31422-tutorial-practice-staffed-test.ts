// V3.1422 — tutorial practice must count only a building that
// really serves: «محل شغال يبيع للناس» finished with a workerless
// shop (and a doctorless clinic finished the service step),
// paying the grant while nobody is served — same staff law as
// clinic/shop/advisor. A well needs no crew and still counts.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1422, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31422-tutorial-practice-staffed-test.ts'"));

const tut: any = await import('../src/game/tutorial');
const cube = (id: number, themeId: any, secondThemeId: any = null,
  degraded = false) => ({ id, owner: 'player', themeId, secondThemeId, degraded });

// Nobody to staff anything: shop/clinic stand but serve nobody.
const unstaffed = tut.practiceBuildingThemes(
  [cube(1, 'shop'), cube(2, 'clinic'), cube(3, 'well')], 0, []);
ok('workerless shop not counted', !unstaffed.includes('shop'), unstaffed.join(','));
ok('doctorless clinic not counted', !unstaffed.includes('clinic'));
ok('well needs no crew, counted', unstaffed.includes('well'));

const shopStep = tut.TUTORIAL_STEPS.find((s: any) => s.id === 'food-shop');
ok('workerless shop does not finish step',
  !tut.practiceDone(shopStep, unstaffed));
const serviceStep = tut.TUTORIAL_STEPS.find((s: any) => s.id === 'staff-service');
ok('doctorless clinic does not finish step',
  !tut.practiceDone(serviceStep, unstaffed));

// Real crew available: the same buildings now serve and count.
const staffed = tut.practiceBuildingThemes(
  [cube(1, 'shop'), cube(2, 'clinic'), cube(3, 'well')], 10, []);
ok('staffed shop counted', staffed.includes('shop'), staffed.join(','));
ok('staffed clinic counted', staffed.includes('clinic'));
ok('staffed shop finishes step', tut.practiceDone(shopStep, staffed));

// Either half, degraded still excluded even with crew.
const halves = tut.practiceBuildingThemes(
  [cube(4, null, 'clothing_shop'), cube(5, 'school', null, true)], 10, []);
ok('staffed second half counts', halves.includes('clothing_shop'));
ok('degraded school not counted', !halves.includes('school'));

const app = readFileSync('src/App.tsx', 'utf8');
ok('app feeds staffing truth',
  app.includes('practiceBuildingThemes(state.cubes, state.population, state.citizens)'));

// Reward once forever; simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'food-shop' } as any);
ok('press grants light gold', claimed.gold === s.gold + shopStep.rewardGold);
const again = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'food-shop' } as any);
ok('never re-grants', again.gold === claimed.gold);
let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
