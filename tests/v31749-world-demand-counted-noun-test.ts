// V3.1749 — neighbour-kingdom face printed a fixed counted
// noun for every count: «سكانها 103 مواطنًا», «صدّرنا 3 وحدة»,
// «واستوردنا 2 وحدة», while 3-10 takes the plural, 2 the dual,
// 11-99 the accusative singular and compounds follow their
// last two digits. Now via citizensCountAr/unitsCountAr
// (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  createWorldDemandState, neighbourKingdomLineAr,
  sanitizeWorldDemandState,
} from '../src/game/worldDemand';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1749, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31749-world-demand-counted-noun-test.ts'"));

const line = (population: number) => neighbourKingdomLineAr({
  id: 'coast', nameAr: 'مملكة الساحل', population,
  treasurySilver: 0, citizenSilver: 0,
  specialtyAr: 'صيد وماء', stock: {},
} as never);
ok('neighbour pop compound few', line(103).includes('سكانها 103 مواطنين'), line(103));
ok('neighbour pop compound many', line(215).includes('سكانها 215 مواطنًا'), line(215));
ok('neighbour pop hundred singular', line(100).endsWith('سكانها 100 مواطن'), line(100));
ok('neighbour line under 12 words', words(line(103)) < 12, line(103));

// Old saves with the long joined trade sentence rebuild short
// lines from stored totals — units counted there too.
const oldLong =
  'تصدير فائض حقيقي للممالك المجاورة: 3 سمك، 2 ماء بـ900 فضة؛ ' +
  'واستيراد ما ينقص المملكة: 2 قمح بـ300 فضة — بأسعار العالم ' +
  'الفضية ومن مخزون مملوك فعلًا.';
const healed = sanitizeWorldDemandState({
  ...createWorldDemandState(),
  lastExportSilver: 900, lastImportSilver: 300,
  lastExportUnits: 3, lastImportUnits: 2,
  lastTradeAr: oldLong,
});
ok('rebuilt export units plural',
  healed.lastTradeAr.includes('صدّرنا 3 وحدات'), healed.lastTradeAr);
ok('rebuilt import units dual',
  healed.lastTradeAr.includes('واستوردنا 2 وحدتين'), healed.lastTradeAr);
ok('rebuilt lines under 12 words',
  healed.lastTradeAr.split('\n').every((l) => words(l) < 12),
  healed.lastTradeAr);

const src = readFileSync('src/game/worldDemand.ts', 'utf8');
const needles = [
  '${k.population} مواطنًا',
  '${lastExportUnits} وحدة', '${lastImportUnits} وحدة',
];
ok('world demand face counted', needles.every((n) => !src.includes(n)),
  needles.filter((n) => src.includes(n)).join(' | '));
ok('world demand face uses helpers',
  ['citizensCountAr(', 'unitsObjectCountAr('].every((n) => src.includes(n)));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
