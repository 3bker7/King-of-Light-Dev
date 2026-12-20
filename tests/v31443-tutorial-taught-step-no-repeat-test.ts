// V3.1443 — a main lesson taught early by a current obstacle
// must not repeat when the main sequence reaches it: the clinic
// obstacle teaches «صحة وتعليم وصلاة» just-in-time and claims its
// gift, but main progress never moved, so the same explanation
// showed again later with no gift. Resume skips a main step only
// when it was both shown (seen) and learned (claimed); a skipped
// obstacle lesson (seen, unclaimed) still teaches in main, and a
// chapter restart (claimed, seen cleared) still replays.
import { readFileSync } from 'node:fs';

const tutorial = await import('../src/game/tutorial');
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1443, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31443-tutorial-taught-step-no-repeat-test.ts'"));

const main = tutorial.TUTORIAL_MAIN_STEPS;
const idx = main.findIndex((s) => s.id === 'services-faith');
ok('services-faith is a main step', idx > 0, String(idx));
ok('clinic obstacle teaches it early',
  tutorial.obstacleTutorialStep('clinic', [], [])?.id === 'services-faith');

const resume = (tutorial as any).tutorialResumeIndex;
ok('resume helper exists', typeof resume === 'function');
if (typeof resume === 'function') {
  ok('taught main step skipped on resume',
    resume(idx, ['services-faith'], ['services-faith']) === idx + 1);
  ok('seen but unclaimed still teaches in main',
    resume(idx, ['services-faith'], []) === idx);
  ok('claimed but unseen replays on restart',
    resume(idx, [], ['services-faith']) === idx);
  const nextId = main[idx + 1].id;
  ok('consecutive taught steps skipped',
    resume(idx, ['services-faith', nextId],
      ['services-faith', nextId]) === idx + 2);
  ok('untaught step untouched',
    resume(idx, ['bourse-trade'], ['bourse-trade']) === idx);
}

// Full restart replays main lessons, place lessons stay seen.
const restarted = tutorial.restartTutorialProgress(
  { index: 12, skipped: false, seen: ['services-faith', 'bourse-trade'] });
ok('restart drops taught main seen',
  !(restarted.seen ?? []).includes('services-faith'),
  JSON.stringify(restarted.seen));
ok('restart keeps place seen',
  (restarted.seen ?? []).includes('bourse-trade'));

// Overlay wiring: resume/advance skip taught, chapter restart
// clears that chapter's seen so replay is not skipped.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay resumes past taught step',
  overlay.includes('tutorialResumeIndex'));
ok('chapter restart clears chapter seen',
  overlay.includes('s.chapter === step.chapter && s.id === id'));

// Gift still once, by press; simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const gift = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'services-faith' } as any);
ok('gift grants once', gift.gold === s.gold + 3, `${s.gold} -> ${gift.gold}`);
const again = gameReducer(gift,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'services-faith' } as any);
ok('gift never repeats', again.gold === gift.gold);
let sim: any = gift;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
