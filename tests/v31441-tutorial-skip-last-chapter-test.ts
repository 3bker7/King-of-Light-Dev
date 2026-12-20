// V3.1441 — skipping the last chapter is not «تخطي الكل».
// skipChapter saved {index:end, skipped:true}, the exact shape
// tutorialAutoStepsOff reads as expert skip-all, so one press of
// «تخطي» on the final main step silently silenced every
// just-in-time place lesson. Only the confirmed skip-all may
// silence automatic steps; a chapter skip keeps them.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as tut from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1441, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31441-tutorial-skip-last-chapter-test.ts'"));

const len = tut.TUTORIAL_MAIN_STEPS.length;
const off = tut.tutorialAutoStepsOff as (p: unknown) => boolean;
// The defect: last-chapter skip shape must keep place lessons.
ok('last-chapter skip keeps automatic steps',
  off({ index: len, skipped: true, autoOff: false, seen: [] }) === false);
// Confirmed skip-all still silences them.
ok('confirmed skip-all silences automatic steps',
  off({ index: len, skipped: true, autoOff: true, seen: [] }) === true);
// Legacy progress (pre-flag skip-all) stays silent, not revived.
ok('legacy skip-all stays silent',
  off({ index: len, skipped: true, seen: [] }) === true);
ok('normal finish keeps automatic steps',
  off({ index: len, skipped: false, autoOff: false, seen: [] }) === false);
ok('mid-program skip keeps automatic steps',
  off({ index: 6, skipped: true, autoOff: false, seen: [] }) === false);

const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('chapter skip saves autoOff false',
  overlay.includes('go(skip.next, true, skip.pause, false)'));
ok('skip-all saves autoOff true',
  overlay.includes('go(TUTORIAL_MAIN_STEPS.length, true, false, true)'));
ok('markSeen preserves autoOff',
  overlay.includes('autoOff: p?.autoOff'));
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('progress loads autoOff flag',
  tutorial.includes('autoOff: typeof parsed.autoOff'));
ok('restart clears autoOff',
  tut.restartTutorialProgress(
    { index: len, skipped: true, autoOff: true, seen: [] } as never)
    .autoOff === false);

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
