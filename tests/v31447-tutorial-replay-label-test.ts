// V3.1447 — a guide replay is labelled as a replay.
// App passes the replay id through jitStepId so the picked
// explanation shows over the main card (V3.1440), but the card
// header read jitStepId alone and called every replay
// «خطوة في وقتها» — a just-in-time step it is not.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1447, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31447-tutorial-replay-label-test.ts'"));

const label = (tutorial as any).tutorialStepContextLabel;
ok('context label helper exists', typeof label === 'function');
// The defect: replay arrives via jitStepId, yet must not be
// called a just-in-time step.
ok('guide replay labelled replay, not just-in-time',
  typeof label === 'function' &&
  label({ replay: true, jit: true, index: 0, total: 15 }) === 'إعادة شرح');
ok('just-in-time step keeps its label',
  typeof label === 'function' &&
  label({ replay: false, jit: true, index: 0, total: 15 }) === 'خطوة في وقتها');
ok('main step keeps its counter',
  typeof label === 'function' &&
  label({ replay: false, jit: false, index: 2, total: 15 }) === 'خطوة 3 من 15 خطوة');
// The overlay must ask the helper with its real replay flag.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay labels by replay flag',
  overlay.includes('tutorialStepContextLabel') &&
  overlay.includes('replay, jit: !!jitStepId'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
