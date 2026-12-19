// V3.1285 — coin card help wording + goals header pins on the
// current shorter face (general grant line, less crowd).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1285, GAME_VERSION);
const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'kings_coin');
ok('coin card declares not market payment',
  !!card && card.helpAr.includes('ليست دفع سوق أو بورصة'),
  card?.helpAr);
ok('coin card lines under 12 words',
  !!card && [card.benefitAr, card.helpAr]
    .every((l) => l.split(/\s+/).length < 12));
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('goals grant line present once',
  objectives.includes('الجوائز منحة، تستلمها بضغطك بس.'));
const old = readFileSync(
  'tests/v31007-coin-fees-goals-header-face-promise-test.ts', 'utf8');
ok('v31007 re-pinned to current face',
  old.includes('الجوائز منحة، تستلمها بضغطك بس.')
  && !old.includes('أهداف الشهر — الاستلام بضغطك، منحة.'));
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in run-tests list',
  runTests.includes("'tests/v31285-coin-card-goals-header-pin-test.ts'"));
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0);
console.log(`${fail} FAIL (${pass} pass)`);
process.exit(fail ? 1 : 0);
