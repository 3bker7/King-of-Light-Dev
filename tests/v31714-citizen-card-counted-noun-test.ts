// V3.1714 — citizen card printed one fixed counted form for
// every age/mood count («3 سنة», «3 نقطة»), while the counted
// noun 3-10 takes the plural, 2 the dual and 11-99 the
// accusative singular. Now via countedNounAr yearsCountAr/
// pointsCountAr («3 سنوات», «2 سنتان», «11 سنة», «3 نقاط»).
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { pointsCountAr, yearsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1714, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31714-citizen-card-counted-noun-test.ts'"));

// Age years, every form.
ok('age 1 singular', yearsCountAr(1) === '1 سنة', yearsCountAr(1));
ok('age 2 dual', yearsCountAr(2) === '2 سنتان', yearsCountAr(2));
ok('age 3 plural', yearsCountAr(3) === '3 سنوات', yearsCountAr(3));
ok('age 10 plural', yearsCountAr(10) === '10 سنوات', yearsCountAr(10));
ok('age 11 accusative', yearsCountAr(11) === '11 سنة', yearsCountAr(11));
ok('age 103 plural tail', yearsCountAr(103) === '103 سنوات', yearsCountAr(103));

// Mood points, every form incl. negative.
ok('mood 1 singular', pointsCountAr(1) === '1 نقطة', pointsCountAr(1));
ok('mood 2 dual', pointsCountAr(2) === '2 نقطتان', pointsCountAr(2));
ok('mood 3 plural', pointsCountAr(3) === '3 نقاط', pointsCountAr(3));
ok('mood 11 accusative', pointsCountAr(11) === '11 نقطة', pointsCountAr(11));
ok('mood -5 plural', pointsCountAr(-5) === '-5 نقاط', pointsCountAr(-5));
ok('mood 0 singular', pointsCountAr(0) === '0 نقطة', pointsCountAr(0));

// Source scan: card face uses the helpers, no raw fixed forms.
const src = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('card uses yearsCountAr', src.includes('yearsCountAr('));
ok('card uses pointsCountAr', src.includes('pointsCountAr('));
ok('no raw year form', !/\} سنة/.test(src));
ok('no raw point form', !/\} نقطة/.test(src));

// Every rendered fragment under 12 words.
const frags = [yearsCountAr(3), yearsCountAr(11),
  `+${pointsCountAr(3)}`, pointsCountAr(-5)];
ok('every fragment under 12 words',
  frags.every((l) => words(l) < 12), frags.join(' | '));

// 60-tick simulation stays sound.
let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
