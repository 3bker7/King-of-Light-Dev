// V3.1723 — visit faces printed one fixed counted form for
// every citizen/building count («السكان 5 مواطنًا», «3 مبنى»,
// «جلد 3 مبنى»), while the counted noun 3-10 takes the plural,
// 2 the dual (oblique after من/لـ) and 11-99 the accusative
// singular. Now via countedNounAr («5 مواطنين», «3 مبانٍ»).
// Display only.
import { readFileSync } from 'node:fs';
import { buildingsCountAr, citizensCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  sanitizeKingdomShape,
  shapeBuildingSummaryLinesAr,
  visitKingdomPublishedSimulationView,
  visitTruth,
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1723, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31723-visit-counted-noun-test.ts'"));

ok('citizens 1/2/3/11',
  citizensCountAr(1) === '1 مواطن' && citizensCountAr(2) === '2 مواطنان'
  && citizensCountAr(3) === '3 مواطنين' && citizensCountAr(11) === '11 مواطنًا');
ok('buildings 1/2/3/11',
  buildingsCountAr(1) === '1 مبنى' && buildingsCountAr(2) === '2 مبنيان'
  && buildingsCountAr(3) === '3 مبانٍ' && buildingsCountAr(11) === '11 مبنى');

// Counts-only publish: 3 buildings, 5 citizens, none positioned.
const countsOnly = visitKingdomPublishedSimulationView(
  { cells: [], counts: { house: 3 }, publishedCounts: { house: 3 }, updatedAt: 5 },
  { registryPopulation: 5, registryUpdatedAt: 5 });
const cl = countsOnly.linesAr;
ok('published population plural',
  cl.includes('سكانها المنشور عددهم 5 مواطنين'), cl.join(' | '));
ok('shown people zero singular',
  cl.includes('والظاهر منهم في الزيارة 0 مواطن'), cl.join(' | '));
ok('published buildings plural',
  cl.includes('مبانيها المنشورة 3 مبانٍ'), cl.join(' | '));
ok('positioned buildings zero singular',
  cl.includes('منها 0 مبنى بمواقع أصلية منشورة'), cl.join(' | '));
ok('unplaced population plural',
  cl.includes('السكان 5 مواطنين'), cl.join(' | '));

// Dual population/buildings.
const dual = visitKingdomPublishedSimulationView(
  { cells: [], counts: { house: 2 }, publishedCounts: { house: 2 }, updatedAt: 5 },
  { registryPopulation: 2, registryUpdatedAt: 5 });
ok('dual population',
  dual.linesAr.includes('سكانها المنشور عددهم 2 مواطنان'),
  dual.linesAr.join(' | '));
ok('dual buildings',
  dual.linesAr.includes('مبانيها المنشورة 2 مبنيان'),
  dual.linesAr.join(' | '));

// Old cells: 3 cells missing slot/package, 1 unpositioned surplus,
// 12 citizens shown in full.
const oldCells = sanitizeKingdomShape({
  cells: [
    { r: 10, c: 10, theme: 'palace' },
    { r: 10, c: 11, theme: 'house' },
    { r: 10, c: 11, theme: 'shop' },
  ],
  counts: { palace: 1, house: 2, shop: 1, _pop: 12 },
  updatedAt: 1200,
});
const oldTruth = visitTruth(oldCells, {
  registryPopulation: 12, registryUpdatedAt: 1100, patternPublished: false,
});
ok('missing slot oblique plural',
  oldTruth.noticesAr.some((n) =>
    n === 'الموضع الدقيق داخل القطعة غير منشور لـ3 مبانٍ'),
  oldTruth.noticesAr.join(' | '));
ok('missing package plural',
  oldTruth.noticesAr.includes('جلد 3 مبانٍ غير منشور'),
  oldTruth.noticesAr.join(' | '));
ok('unpositioned singular',
  oldTruth.noticesAr.includes('1 مبنى منشور العدد'),
  oldTruth.noticesAr.join(' | '));
ok('all shown accusative singular',
  oldTruth.noticesAr.some((n) =>
    n === 'يظهر كل السكان المنشور عددهم (12 مواطنًا)'),
  oldTruth.noticesAr.join(' | '));

// Building-type summary overflow: 11 types -> 3 shown types over.
const manyTypes = sanitizeKingdomShape({
  cells: [],
  counts: {
    palace: 1, house: 1, shop: 1, clinic: 1, school: 1, mosque: 1,
    theatre: 1, well: 1, bakery: 1, farm: 1, pasture: 1, _pop: 3,
  },
  updatedAt: 1300,
});
const summaryLines = shapeBuildingSummaryLinesAr(manyTypes);
ok('overflow types dual',
  summaryLines.includes('و2 نوعان آخران'), summaryLines.join(' | '));

const src = readFileSync('src/game/kingdomShape.ts', 'utf8');
ok('no raw counted forms in visit face',
  !src.includes('} مواطنًا') && !src.includes('} مبنى')
  && !src.includes('} مرعى') && !src.includes('} أنواع أخرى'));

ok('every visit line under 12 words',
  [...cl, ...dual.linesAr, ...oldTruth.noticesAr, ...summaryLines]
    .every((l) => words(l) < 12));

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
