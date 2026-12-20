// V3.1425 — mosque obstacle teaches services-faith, whose text
// names the mosque, but its practice only accepted a staffed
// clinic/school: building the mosque the advisor asked for never
// finished the step. A standing mosque must verify it too.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  obstacleTutorialStep, practiceBuildingThemes, practiceDone,
  tutorialStepById,
} from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1425, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31425-tutorial-mosque-practice-test.ts'"));

const step = obstacleTutorialStep('mosque', [], []);
ok('mosque obstacle teaches services-faith', step?.id === 'services-faith',
  String(step?.id));
const svc = tutorialStepById('services-faith')!;
ok('standing mosque finishes the step',
  practiceDone(svc, ['mosque']), JSON.stringify(svc.practiceThemes));
ok('staffed clinic still finishes it', practiceDone(svc, ['clinic']));
ok('nothing standing does not finish it', !practiceDone(svc, []));
ok('hint names the mosque', (svc.practiceHintAr ?? '').includes('مسجد'),
  svc.practiceHintAr);
ok('hint under 12 words',
  (svc.practiceHintAr ?? '').split(/\s+/).filter(Boolean).length < 12,
  svc.practiceHintAr);

// Real building truth: player's standing mosque counts, either
// half; degraded mosque and a neutral mosque do not.
const cube = (id: number, owner: string, themeId: string | null,
  secondThemeId: string | null = null, degraded = false) =>
  ({ id, owner, themeId, secondThemeId, degraded });
ok('own mosque theme counted',
  practiceBuildingThemes([cube(1, 'player', 'mosque')] as never, 10)
    .includes('mosque'));
ok('second-half mosque counted',
  practiceBuildingThemes([cube(2, 'player', 'house', 'mosque')] as never, 10)
    .includes('mosque'));
ok('degraded mosque not counted',
  !practiceBuildingThemes(
    [cube(3, 'player', 'mosque', null, true)] as never, 10)
    .includes('mosque'));
ok('neutral mosque not counted',
  !practiceBuildingThemes([cube(4, 'neutral', 'mosque')] as never, 10)
    .includes('mosque'));

// Simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
