// V3.1426 — cemetery/entertainment obstacles teach staff-service,
// whose text named only clinic/school and whose practice accepted
// only a staffed clinic/school: building the cemetery or theater
// the advisor asked for never finished the step it taught.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1426, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31426-tutorial-cemetery-entertainment-practice-test.ts'"));

for (const obstacle of ['cemetery', 'entertainment']) {
  const step = obstacleTutorialStep(obstacle, [], []);
  ok(`${obstacle} obstacle teaches staff-service`,
    step?.id === 'staff-service', String(step?.id));
}
const svc = tutorialStepById('staff-service')!;
ok('standing cemetery finishes the step',
  practiceDone(svc, ['cemetery']), JSON.stringify(svc.practiceThemes));
ok('staffed theater finishes the step',
  practiceDone(svc, ['theater']), JSON.stringify(svc.practiceThemes));
ok('staffed cafe finishes the step', practiceDone(svc, ['cafe']));
ok('staffed restaurant finishes the step', practiceDone(svc, ['restaurant']));
ok('staffed clinic still finishes it', practiceDone(svc, ['clinic']));
ok('nothing standing does not finish it', !practiceDone(svc, []));
ok('text names theater', svc.textAr.includes('مسرح'), svc.textAr);
ok('hint names cemetery', (svc.practiceHintAr ?? '').includes('مقبرة'),
  svc.practiceHintAr);
ok('hint names crew', /طاقم/.test(svc.practiceHintAr ?? ''),
  svc.practiceHintAr);
for (const line of [svc.textAr, svc.practiceHintAr ?? '']) {
  ok('line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}

// Real building truth: player's standing cemetery counts either
// half; degraded cemetery and a neutral cemetery do not.
const cube = (id: number, owner: string, themeId: string | null,
  secondThemeId: string | null = null, degraded = false) =>
  ({ id, owner, themeId, secondThemeId, degraded });
ok('own cemetery theme counted',
  practiceBuildingThemes([cube(1, 'player', 'cemetery')] as never, 10)
    .includes('cemetery'));
ok('second-half cemetery counted',
  practiceBuildingThemes([cube(2, 'player', 'house', 'cemetery')] as never, 10)
    .includes('cemetery'));
ok('degraded cemetery not counted',
  !practiceBuildingThemes(
    [cube(3, 'player', 'cemetery', null, true)] as never, 10)
    .includes('cemetery'));
ok('neutral cemetery not counted',
  !practiceBuildingThemes([cube(4, 'neutral', 'cemetery')] as never, 10)
    .includes('cemetery'));

// Simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
