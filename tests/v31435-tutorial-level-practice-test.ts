// V3.1435 — level-growth practice is real. The chapter-2
// «مستوى المملكة» step was the only rewarded step with no
// practice at all: its gold gift verified by press alone, and
// its glow ring lit the goals chip, not the level badge.
// Practice is now pressing the level badge itself, which opens
// the challenge goals where level details live.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { TUTORIAL_STEPS, practiceDone } from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1435, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31435-tutorial-level-practice-test.ts'"));

const step = TUTORIAL_STEPS.find((s) => s.id === 'level-growth')!;
ok('step exists with reward', !!step && step.rewardGold > 0);
// The defect: no practice finished it by press alone.
ok('no practice does not finish it', !practiceDone(step, [], []));
ok('goals-opened flag does not finish it',
  !practiceDone(step, [], ['objectives-opened']));
// V3.2102: the badge alone is the door — details stay
// folded unseen, so it no longer finishes the step;
// unfolding «تفاصيل المستوى» (level-used) does.
ok('pressing the level badge alone does not finish it',
  !practiceDone(step, [], ['level-opened']));
ok('unfolding level details finishes it',
  practiceDone(step, [], ['level-opened', 'level-used']));
ok('glow lights the level badge, not goals chip',
  step.targetAr.includes('للمستوى التالي'), step.targetAr);
ok('hint names the real missing act, under 12 words',
  !!step.practiceHintAr && step.practiceHintAr.includes('مستوى') &&
  step.practiceHintAr.split(/\s+/).length < 12, step.practiceHintAr);
ok('step text under 12 words',
  step.textAr.split(/\s+/).length < 12, step.textAr);

// Every rewarded step now verifies by real practice.
const unpracticed = TUTORIAL_STEPS.filter((s) => s.rewardGold > 0 &&
  !s.practiceFlag && !s.practiceTheme && !s.practiceThemes?.length);
ok('no rewarded step without practice', unpracticed.length === 0,
  unpracticed.map((s) => s.id).join(','));
const flags = TUTORIAL_STEPS.filter((s) => s.practiceFlag)
  .map((s) => s.practiceFlag!);
ok('practice flags unique across steps',
  new Set(flags).size === flags.length, flags.join(','));

// TopBar level badge is a real button; App latches the flag and
// opens the challenge goals (level details home).
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('level badge pressable', topBar.includes('onOpenLevel'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app opens challenge goals from level badge',
  app.includes("onOpenLevel") && app.includes("'level-opened'"));

// Claim law untouched: gold moves only on the claim dispatch.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
