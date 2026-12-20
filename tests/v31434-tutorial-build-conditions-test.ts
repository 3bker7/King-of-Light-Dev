// V3.1434 — build-conditions practice is real. The chapter-2
// «شروط البناء» step reused chapter 1's latched 'build-opened'
// flag, so its gold gift verified by merely having opened the
// build menu long before — no condition ever seen. Practice is
// now opening a building's own card (cost, workers, level).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { TUTORIAL_STEPS, practiceDone } from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1434, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31434-tutorial-build-conditions-test.ts'"));

const step = TUTORIAL_STEPS.find((s) => s.id === 'build-conditions')!;
ok('step exists with reward', !!step && step.rewardGold > 0);
// The defect: chapter 1's latched flag alone finished it.
ok('old build-opened flag does not finish it',
  !practiceDone(step, [], ['build-opened']));
ok('no practice does not finish it', !practiceDone(step, [], []));
ok('opening a building card finishes it',
  practiceDone(step, [], ['building-info-opened']));
ok('hint names the real missing act, under 12 words',
  !!step.practiceHintAr && step.practiceHintAr.includes('بطاقة مبنى') &&
  step.practiceHintAr.split(/\s+/).length < 12, step.practiceHintAr);
ok('step text under 12 words',
  step.textAr.split(/\s+/).length < 12, step.textAr);

// No two rewarded steps share one practice flag: a flag latched
// for an earlier lesson can never verify a later one.
const flags = TUTORIAL_STEPS.filter((s) => s.practiceFlag)
  .map((s) => s.practiceFlag!);
ok('practice flags unique across steps',
  new Set(flags).size === flags.length, flags.join(','));

// App latches the flag from the real building card opening.
const app = readFileSync('src/App.tsx', 'utf8');
ok('app latches building-info-opened from infoTheme',
  app.includes("[infoTheme !== null, 'building-info-opened']"));

// Claim law untouched: gold moves only on the claim dispatch.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
