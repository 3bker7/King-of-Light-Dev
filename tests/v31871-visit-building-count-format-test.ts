// V3.1871 — visit building summary printed a bare multiplier
// («بيت ×3») while the sibling overflow entry names its counted
// noun («و2 نوعان آخران»). Now each type names buildings via
// buildingsCountAr («بيت 2 مبنيان», «بيت 3 مبانٍ», «بيت 11 مبنى»).
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  shapeBuildingSummaryAr,
  shapeBuildingSummaryLinesAr,
} from '../src/game/kingdomShape';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1871, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31871-visit-building-count-format-test.ts'"));

const countsOnly = (counts: Record<string, number>) => ({
  cells: [], counts, publishedCounts: counts, updatedAt: 5,
}) as never;

const dual = shapeBuildingSummaryLinesAr(countsOnly({ house: 2 }));
ok('dual named', dual.some((l) => l === 'بيت 2 مبنيان'), dual.join(' / '));
const few = shapeBuildingSummaryLinesAr(countsOnly({ house: 3 }));
ok('few named', few.some((l) => l === 'بيت 3 مبانٍ'), few.join(' / '));
const many = shapeBuildingSummaryLinesAr(countsOnly({ house: 11 }));
ok('many named', many.some((l) => l === 'بيت 11 مبنى'), many.join(' / '));
const single = shapeBuildingSummaryLinesAr(countsOnly({ house: 1 }));
ok('single stays bare name', single.some((l) => l === 'بيت'),
  single.join(' / '));
ok('no bare multiplier in lines',
  ![...dual, ...few, ...many].some((l) => l.includes('×')));
ok('no bare multiplier in joined summary',
  !shapeBuildingSummaryAr(countsOnly({ house: 3 })).includes('×'));
ok('each line under 12 words',
  [...dual, ...few, ...many].every((l) => words(l) < 12));

const src = readFileSync('src/game/kingdomShape.ts', 'utf8');
ok('no bare multiplier source', !src.includes('${name} ×${n}'));
ok('counted buildings used', src.includes('buildingsCountAr(n ?? 0)'));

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
