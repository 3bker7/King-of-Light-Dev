// V3.1431 — Ahmed: «مش كله ورا بعض». Finishing chapter 1 used
// to roll straight into chapter 2 (and 2 into 3) in the same
// sitting — 15 main steps back to back for a brand-new king.
// A chapter end now pauses the program; saved progress resumes
// the next chapter on the next entry, reward still by press.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as tutorial from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1431, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31431-tutorial-chapter-pause-test.ts'"));

const main = tutorial.TUTORIAL_MAIN_STEPS;
const advance = (tutorial as any).tutorialAdvance as
  ((index: number) => { next: number; pause: boolean }) | undefined;
ok('advance decision exists', typeof advance === 'function');

const ch1End = main.findIndex((s, i) =>
  s.chapter === 1 && main[i + 1]?.chapter === 2);
const ch2End = main.findIndex((s, i) =>
  s.chapter === 2 && main[i + 1]?.chapter === 3);
ok('chapter boundaries exist', ch1End > 0 && ch2End > ch1End,
  `${ch1End}/${ch2End}`);
ok('chapter 1 end pauses, progress at chapter 2',
  advance?.(ch1End).pause === true &&
  advance?.(ch1End).next === ch1End + 1,
  JSON.stringify(advance?.(ch1End)));
ok('chapter 2 end pauses, progress at chapter 3',
  advance?.(ch2End).pause === true &&
  advance?.(ch2End).next === ch2End + 1,
  JSON.stringify(advance?.(ch2End)));
ok('inside a chapter advances without pause',
  advance?.(0).pause === false && advance?.(0).next === 1,
  JSON.stringify(advance?.(0)));
ok('last step finishes without pause',
  advance?.(main.length - 1).pause === false &&
  advance?.(main.length - 1).next === main.length,
  JSON.stringify(advance?.(main.length - 1)));

// Face: chapter-end button promises the pause, under 12 words,
// and both finish paths (press + practice auto-finish) use it.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay uses advance decision',
  (overlay.match(/tutorialAdvance/g) ?? []).length >= 2);
ok('chapter end button names pause',
  overlay.includes('فهمت، نكمل بعدين'));
ok('pause line under 12 words',
  'فهمت، نكمل بعدين'.split(/\s+/).length < 12);

// Resume law already in App: unfinished saved progress reopens.
const app = readFileSync('src/App.tsx', 'utf8');
ok('next entry resumes saved chapter',
  app.includes('progress.index < TUTORIAL_MAIN_STEPS.length'));

// Reward at a chapter end still grants once, by press.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const endStep = main[ch1End];
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: endStep.id } as any);
ok('chapter-end reward grants', claimed.gold === s.gold + endStep.rewardGold,
  `${s.gold} -> ${claimed.gold}`);

let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
