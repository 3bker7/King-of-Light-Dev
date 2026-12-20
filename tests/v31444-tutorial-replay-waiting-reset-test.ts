// V3.1444 — guide replay over a waiting step must not inherit
// its waiting state: a main/place step left while waiting for
// real practice keeps waiting=true in the same overlay, and
// picking a guide explanation swaps the displayed step without
// closing — so a replay whose practice is already done would
// auto-claim its gift with no press (reward by press only,
// V3.1433 exits reset waiting, the step switch did not), and
// its text stayed hidden in the compact hint bar. Switching
// the displayed step resets waiting/confirm; the new step
// waits for the player's own press.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1444, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31444-tutorial-replay-waiting-reset-test.ts'"));

// The defect path exists: replay swaps the displayed step in
// the same overlay instance (V3.1440), waiting is overlay state.
const app = readFileSync('src/App.tsx', 'utf8');
ok('replay swaps displayed step without close',
  app.includes('jitStepId={replayStepId ?? (tutorialOpen ? null : jitStepId)}'));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('waiting auto-claims when practice done',
  overlay.includes('if (!active || !hasPractice || !builtNow || !waiting) return;'));

// Fix: displayed-step switch resets waiting and skip-all confirm.
ok('step switch resets waiting',
  /useEffect\(\(\) => \{\s*\/\/ V3\.1444[^\n]*\n(?:.*\n)*?\s*setWaiting\(false\); setConfirmSkipAll\(false\);\s*\n\s*\}, \[step\?\.id, replay\]\);/.test(overlay));
ok('reset keyed on step identity and replay',
  overlay.includes('}, [step?.id, replay]);'));

// Replay practice already done still needs the press: gift
// grants once by claim action, never repeats.
const step = tutorial.tutorialStepById('bourse-trade')!;
ok('replay step practice can pre-exist',
  tutorial.practiceDone(step, [], ['bourse-opened']));
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const gift = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'bourse-trade' } as any);
ok('gift grants once by press', gift.gold === s.gold + 4,
  `${s.gold} -> ${gift.gold}`);
const again = gameReducer(gift,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'bourse-trade' } as any);
ok('gift never repeats', again.gold === gift.gold);
let sim: any = gift;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
