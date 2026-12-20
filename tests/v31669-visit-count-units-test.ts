// V3.1669 — visit published counts printed bare with no unit:
// published population, shown people and published/positioned
// building counts all ended in naked numbers, while the notices
// beside them name «مواطنًا» / «مبنى» / «أنواع أخرى» and the
// visit performance cap was a bare parenthesised number too.
// Name citizens/buildings. Display only, no visit logic or
// numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  buildKingdomShape,
  visitKingdomPublishedSimulationView,
  MAX_PUBLISHED_APPEARANCES,
} from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1669, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31669-visit-count-units-test.ts'"));

const state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 11,
  createSeededRng(11));
const shape = buildKingdomShape(state.cubes, 1_000, {
  population: 40,
  citizens: state.citizens,
  totalMonths: state.totalMonths,
  bridges: state.bridges ?? [],
});
const view = visitKingdomPublishedSimulationView(shape, {
  kingdomNameAr: 'مملكة الاختبار',
  registryPopulation: 40,
  registryUpdatedAt: 1_000,
  patternPublished: shape.land?.pattern != null,
});
const lines = view.linesAr;
ok('published population names citizens',
  lines.some((l) => l === 'سكانها المنشور عددهم 40 مواطنًا'),
  lines.join(' | '));
ok('shown people names citizens',
  lines.some((l) =>
    l === `والظاهر منهم في الزيارة ${MAX_PUBLISHED_APPEARANCES} مواطنًا`),
  lines.join(' | '));
ok('published buildings names buildings',
  lines.some((l) => /^مبانيها المنشورة \d+ (مبنى|مبنيان|مبانٍ)$/.test(l)),
  lines.join(' | '));
ok('positioned buildings names buildings',
  lines.some((l) => /^منها \d+ (مبنى|مبنيان|مبانٍ) بمواقع أصلية منشورة$/.test(l)),
  lines.join(' | '));
ok('visit cap names citizens',
  lines.some((l) =>
    l === `لحد أداء الزيارة (${MAX_PUBLISHED_APPEARANCES} مواطنًا)`),
  lines.join(' | '));

const countsOnly = visitKingdomPublishedSimulationView(
  { cells: [], counts: { house: 3 }, publishedCounts: { house: 3 }, updatedAt: 5 },
  { registryPopulation: 5, registryUpdatedAt: 5 });
ok('counts-only positioned names buildings',
  countsOnly.linesAr.some((l) =>
    /^مبانيها بمواقع منشورة \d+ (مبنى|مبنيان|مبانٍ)$/.test(l) ||
    /^منها \d+ (مبنى|مبنيان|مبانٍ) بمواقع أصلية منشورة$/.test(l)),
  countsOnly.linesAr.join(' | '));
ok('published clothes names citizens',
  lines.some((l) => /^اللبس الحقيقي منشور لـ\d+ (مواطن|مواطنين|مواطنًا) فقط$/.test(l)),
  lines.join(' | '));
ok('counts-only population names citizens',
  countsOnly.linesAr.some((l) => l === 'سكانها المنشور عددهم 5 مواطنين'),
  countsOnly.linesAr.join(' | '));

ok('unplaced population names citizens',
  countsOnly.linesAr.some((l) => l === 'السكان 5 مواطنين'),
  countsOnly.linesAr.join(' | '));

const allLines = [...lines, ...countsOnly.linesAr];
ok('every visit line under 12 words',
  allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

// 60-tick simulation stays sound.
let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
