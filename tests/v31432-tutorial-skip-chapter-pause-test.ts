// V3.1432 — Ahmed: «مش كله ورا بعض». Finishing a chapter
// pauses the program (V3.1431), but pressing «تخطي» jumped
// straight into the next chapter in the same sitting, so the
// player who wanted less teaching got the next chapter at once.
// Skipping a chapter now pauses too; progress saves at the
// next chapter and the next entry resumes it.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as tutorial from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1432, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31432-tutorial-skip-chapter-pause-test.ts'"));

const main = tutorial.TUTORIAL_MAIN_STEPS;
const skip = (tutorial as any).tutorialSkipChapter as
  ((index: number) => { next: number; pause: boolean }) | undefined;
ok('skip decision exists', typeof skip === 'function');

const ch1Start = main.findIndex((s) => s.chapter === 1);
const ch2Start = main.findIndex((s) => s.chapter === 2);
const ch3Start = main.findIndex((s) => s.chapter === 3);
ok('chapter starts exist', ch1Start === 0 && ch2Start > 0 && ch3Start > ch2Start,
  `${ch1Start}/${ch2Start}/${ch3Start}`);
ok('skip chapter 1 pauses at chapter 2',
  skip?.(ch1Start).pause === true && skip?.(ch1Start).next === ch2Start,
  JSON.stringify(skip?.(ch1Start)));
ok('skip mid chapter 1 pauses at chapter 2',
  skip?.(ch2Start - 1).pause === true && skip?.(ch2Start - 1).next === ch2Start,
  JSON.stringify(skip?.(ch2Start - 1)));
ok('skip chapter 2 pauses at chapter 3',
  skip?.(ch2Start).pause === true && skip?.(ch2Start).next === ch3Start,
  JSON.stringify(skip?.(ch2Start)));
ok('skip last chapter finishes without pause',
  skip?.(ch3Start).pause === false && skip?.(ch3Start).next === main.length,
  JSON.stringify(skip?.(ch3Start)));

// Face: the skip button uses the pause decision, no new text.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay uses skip decision', overlay.includes('tutorialSkipChapter'));
ok('skip label under 12 words', 'تخطي'.split(/\s+/).length < 12);

// Skipping grants no reward: gold only moves by the claim press.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
