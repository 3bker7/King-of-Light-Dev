// V3.1752 — trade-verb faces printed the nominative dual for
// a unit count in object position: «شراء 2 وحدتان · بيع 2
// وحدتان», «اشتريت 2 وحدتان · بعت 2 وحدتان», «واستوردنا 2
// وحدتان», while the dual as object (accusative) or after a
// verbal noun (genitive) is «وحدتين». Now via unitsObjectCountAr
// (V3.1689 family). Display only; trade amounts unchanged.
import { readFileSync } from 'node:fs';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  createWorldDemandState, sanitizeWorldDemandState,
} from '../src/game/worldDemand';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1752, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31752-trade-units-oblique-dual-test.ts'"));

const vol2 = STRINGS.bourse.volumeLine(2, 2);
ok('volume dual oblique',
  vol2 === 'تداول اليوم: شراء 2 وحدتين · بيع 2 وحدتين', vol2);
const vol3 = STRINGS.bourse.volumeLine(3, 11);
ok('volume plural and many',
  vol3.includes('شراء 3 وحدات') && vol3.includes('بيع 11 وحدة'), vol3);
ok('volume one singular',
  STRINGS.bourse.volumeLine(1, 1).includes('شراء 1 وحدة'), vol2);
ok('volume under 12 words', words(vol2) < 12, vol2);

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
const traded = {
  ...game,
  dailyBought: { ...game.dailyBought, bread: 2 },
  dailySold: { ...game.dailySold, bread: 2 },
} as typeof game;
const view = boursePriceDealSourceView(traded);
const today = view.linesAr.find((l) => l.startsWith('اليوم:')) ?? '';
ok('bourse today dual oblique',
  today.includes('اشتريت 2 وحدتين') && today.includes('بعت 2 وحدتين'),
  today);
ok('bourse today under 12 words', words(today) < 12, today);

const oldLong =
  'تصدير فائض حقيقي للممالك المجاورة: 3 سمك، 2 ماء بـ900 فضة؛ ' +
  'واستيراد ما ينقص المملكة: 2 قمح بـ300 فضة — بأسعار العالم ' +
  'الفضية ومن مخزون مملوك فعلًا.';
const healed = sanitizeWorldDemandState({
  ...createWorldDemandState(),
  lastExportSilver: 900, lastImportSilver: 300,
  lastExportUnits: 2, lastImportUnits: 2,
  lastTradeAr: oldLong,
});
ok('rebuilt export dual oblique',
  healed.lastTradeAr.includes('صدّرنا 2 وحدتين'), healed.lastTradeAr);
ok('rebuilt import dual oblique',
  healed.lastTradeAr.includes('واستوردنا 2 وحدتين'), healed.lastTradeAr);
ok('rebuilt lines under 12 words',
  healed.lastTradeAr.split('\n').every((l) => words(l) < 12),
  healed.lastTradeAr);

for (const [file, needle] of [
  ['src/game/strings.ts', 'شراء ${unitsCountAr(bought)}'],
  ['src/game/bourseView.ts', 'اشتريت ${unitsCountAr(boughtToday)}'],
  ['src/game/worldDemand.ts', 'صدّرنا ${unitsCountAr(lastExportUnits)}'],
] as const) {
  const src = readFileSync(file, 'utf8');
  ok(`${file} trade units oblique`,
    !src.includes(needle) && src.includes('unitsObjectCountAr('));
}

for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
