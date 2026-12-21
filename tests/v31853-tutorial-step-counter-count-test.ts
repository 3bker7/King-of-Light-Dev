// V3.1853 — tutorial card header printed the main-program
// progress as a bare ratio («1/28») while its sibling labels
// name what they count («إعادة شرح» / «خطوة في وقتها»).
// The counter now names steps on the total side. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { tutorialStepContextLabel } from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1853, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31853-tutorial-step-counter-count-test.ts'"));

const main = (index: number, total: number) =>
  tutorialStepContextLabel({ replay: false, jit: false, index, total });

ok('first of many named', main(0, 28) === 'خطوة 1 من 28 خطوة', main(0, 28));
ok('few total named', main(1, 3) === 'خطوة 2 من 3 خطوات', main(1, 3));
ok('dual total named', main(0, 2) === 'خطوة 1 من 2 خطوتين', main(0, 2));
ok('eleven total named', main(10, 11) === 'خطوة 11 من 11 خطوة', main(10, 11));
ok('no bare ratio', !/\d+\/\d+/.test(main(0, 28)), main(0, 28));
ok('replay label kept',
  tutorialStepContextLabel({ replay: true, jit: true, index: 0, total: 28 }) === 'إعادة شرح');
ok('jit label kept',
  tutorialStepContextLabel({ replay: false, jit: true, index: 0, total: 28 }) === 'خطوة في وقتها');
for (const s of [main(0, 28), main(1, 3), main(0, 2), main(10, 11)]) {
  ok(`line under 12 words: ${s}`, words(s) < 12, s);
}

const src = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no bare counter source', !src.includes('return `${args.index + 1}/${args.total}`;'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
