// V3.1557 — neighbour export/import totals are silver amounts that
// routinely pass one gold, but the bourse trade lines named the raw
// silver count («قبضنا 250.5 فضة»), hiding the gold part.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { runWorldDemandMonth, sanitizeWorldDemandState } from '../src/game/worldDemand';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1557, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31557-neighbour-trade-silver-name-test.ts'"));

// Old-save rebuild from stored totals.
const rebuilt = sanitizeWorldDemandState({
  month: 3,
  lastExportSilver: 250.5,
  lastImportSilver: 120,
  lastExportUnits: 10,
  lastImportUnits: 4,
  lastTradeAr: 'سطر قديم طويل جدًا فيه كلمات كتير أوي فوق اتناشر كلمة عشان يتبني من جديد دلوقتي حالا',
});
ok('rebuilt export named gold and silver',
  rebuilt.lastTradeAr.includes(`بـ${formatSilverAr(250.5)}`),
  rebuilt.lastTradeAr);
ok('rebuilt export not raw silver count',
  !rebuilt.lastTradeAr.includes('250.5 فضة'), rebuilt.lastTradeAr);
ok('rebuilt import named gold and silver',
  rebuilt.lastTradeAr.includes(`بـ${formatSilverAr(120)}`),
  rebuilt.lastTradeAr);
ok('rebuilt import not raw silver count',
  !rebuilt.lastTradeAr.includes('120 فضة'), rebuilt.lastTradeAr);

// Live month: a real export total past one gold.
const s: any = createFreshGameState(1767225600000, 11);
const warehouse = { ...s.warehouse, stone: 5000 };
const month = runWorldDemandMonth({
  demand: undefined,
  warehouse,
  prices: { ...s.prices, stone: 20 },
  population: 10,
  month: 1,
  treasurySilver: 100000,
  minimumWageGold: 12,
});
ok('export happened past a gold', month.exportSilver > 100,
  String(month.exportSilver));
ok('live export named gold and silver',
  month.demand.lastTradeAr.includes(`قبضنا ${formatSilverAr(month.exportSilver)}`),
  month.demand.lastTradeAr);
ok('live export not raw silver count',
  !month.demand.lastTradeAr.includes(`${month.exportSilver} فضة`),
  month.demand.lastTradeAr);
if (month.importSilver > 100) {
  ok('live import named gold and silver',
    month.demand.lastTradeAr.includes(`دفعنا ${formatSilverAr(month.importSilver)}`),
    month.demand.lastTradeAr);
  ok('live import not raw silver count',
    !month.demand.lastTradeAr.includes(`${month.importSilver} فضة`),
    month.demand.lastTradeAr);
}

ok('every line under 12 words',
  [rebuilt.lastTradeAr, month.demand.lastTradeAr]
    .flatMap((m) => m.split('\n'))
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  [rebuilt.lastTradeAr, month.demand.lastTradeAr].join(' | '));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31557 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
