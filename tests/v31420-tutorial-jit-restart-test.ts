// V3.1420 — a just-in-time tutorial step must not offer
// «إعادة المرحلة»: restart() rewrites the MAIN sequence index to
// the chapter start, so pressing it during a place's first-open
// step silently erased the player's main tutorial progress while
// the shown step did not even change. Restart belongs to the
// main sequence only, like skip-all already was.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1420, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31420-tutorial-jit-restart-test.ts'"));

const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
// Restart hidden during just-in-time and replay, shown in main.
const restartAt = overlay.indexOf('إعادة المرحلة');
const restartGate = overlay.slice(Math.max(0, restartAt - 400), restartAt);
ok('restart hidden in jit', restartGate.includes('!jitStepId'), restartGate);
ok('restart label still present', overlay.includes('إعادة المرحلة'));
// Skip-all law unchanged.
ok('skip-all still main-only', (overlay.match(/!compact && !jitStepId/g) ?? []).length >= 2);

// Reward once forever; simulation sound.
const tut: any = await import('../src/game/tutorial');
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const step = tut.TUTORIAL_STEPS.find((x: any) => x.id === 'bank-wages');
ok('jit step exists', !!step?.trigger);
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: step?.id } as any);
ok('press grants light gold', claimed.gold === s.gold + (step?.rewardGold ?? -1));
const again = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: step?.id } as any);
ok('never re-grants', again.gold === claimed.gold);
let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
