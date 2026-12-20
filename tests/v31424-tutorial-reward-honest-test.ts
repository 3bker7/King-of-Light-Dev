// V3.1424 — tutorial reward face must be honest: the welcome
// step (reward 0) toasted «هدية تعليم 0 ذهب», and restarting /
// replaying a claimed step still promised «هدية N ذهب» while the
// grant never re-pays. No zero toast; gift shown only unclaimed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1424, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31424-tutorial-reward-honest-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const gold0 = s.gold;
const welcome: any = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'welcome-treasury' } as any);
ok('welcome grants no gold', welcome.gold === gold0, `${welcome.gold}`);
ok('welcome toasts no zero gift',
  !(welcome.toasts ?? []).some((t: any) =>
    String(t.text ?? t.message ?? '').includes('0 ذهب')),
  JSON.stringify(welcome.toasts));

const paid: any = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'build-menu' } as any);
ok('real step still pays once', paid.gold === gold0 + 2, `${paid.gold}`);
const again: any = gameReducer(paid,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'build-menu' } as any);
ok('claimed step never re-pays', again.gold === paid.gold);

// Face: overlay knows claimed steps and hides their gift promise;
// App passes the claimed list through.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay receives claimedIds', overlay.includes('claimedIds'));
ok('gift hidden when claimed',
  /rewardGold > 0 && !claimedIds\.includes\(step\.id\)/.test(overlay));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app passes claimedIds to overlay',
  /<TutorialOverlay[\s\S]{0,600}claimedIds=\{state\.tutorialClaimed/.test(app));

// Simulation sound.
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
