// V3.1464 — replaying the bourse explanation from the kingdom
// guide at level 1 ordered «افتح البورصة الأول» although the
// bourse opens at level 2 and its button is hidden at level 1 —
// an impossible practice order, AUD-11 law (V3.1457-63): name
// the opening level instead. Level 2 keeps the real hint.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { adviceAvailability } from '../src/game/adviceAvailability';
import {
  tutorialStepById, tutorialPracticeHintAr,
} from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1464, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31464-tutorial-locked-bourse-hint-test.ts'"));

ok('bourse really locked at level 1',
  !adviceAvailability({ type: 'open_bourse' } as never, 1).available);
ok('bourse open at level 2',
  adviceAvailability({ type: 'open_bourse' } as never, 2).available);

const step = tutorialStepById('bourse-trade');
ok('bourse step exists', !!step);
const hint1 = step ? tutorialPracticeHintAr(step, 1) : '';
ok('level 1 hint names bourse opening level',
  hint1.includes('البورصة تفتح في المستوى 2'), hint1);
ok('level 1 hint gives no impossible open order',
  !hint1.includes('افتح البورصة الأول'), hint1);
ok('level 1 hint under 12 words',
  hint1.split(/\s+/).length < 12, hint1);
const hint2 = step ? tutorialPracticeHintAr(step, 2) : '';
ok('level 2 keeps real practice hint',
  hint2 === 'افتح البورصة الأول وشوف الأسعار.', hint2);

// An open place step keeps its own hint at level 1.
const market = tutorialStepById('market-players');
ok('market hint unchanged at level 1',
  !!market && tutorialPracticeHintAr(market, 1) === market.practiceHintAr);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31464 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
