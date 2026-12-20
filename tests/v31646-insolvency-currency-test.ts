// V3.1646 — insolvency story causes (rendered in BoursePanel)
// showed raw fractional gold: cash/obligations/stock/equity are
// silver/100 fractions, wageBill/inputCost and the liquidation
// split were bare with no currency, and the liquidated line and
// fax printed decimals like «12.345 ذهب». Name gold and silver
// through formatGoldAmountAr. Display only, no economy change.
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1646, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31646-insolvency-currency-test.ts'"));

const liq = STRINGS.marketStory.liquidated('فلان', 12.345, 3.5);
ok('liquidated names gold and silver',
  liq.includes('12 ذهب و34.5 فضة') && liq.includes('3 ذهب و50 فضة'), liq);
ok('liquidated no raw decimal', !/\d+\.\d+\s*ذهب/.test(liq), liq);
ok('liquidated lines under 12 words',
  liq.split('\n').every((l) => words(l) < 12), liq);

const ins = readFileSync('src/game/insolvency.ts', 'utf8');
ok('cash named gold/silver',
  ins.includes('النقد: ${formatGoldAmountAr(metrics.cash)}'));
ok('obligations parts named',
  ins.includes('أجور ${formatGoldAmountAr(metrics.wageBill)}') &&
  ins.includes('مدخلات دورة ${formatGoldAmountAr(metrics.inputCost)}') &&
  ins.includes('${formatGoldAmountAr(metrics.obligations)}'));
ok('stock and equity named',
  ins.includes('قيمة المخزون بسعر السوق: ${formatGoldAmountAr(metrics.stockValue)}') &&
  ins.includes('صافي المركز: ${formatGoldAmountAr(metrics.equity)}'));
ok('liquidation split named',
  ins.includes('${formatGoldAmountAr(sale.crownBoughtValue)}') &&
  ins.includes('تصدير ${formatGoldAmountAr(sale.exportedValue)}') &&
  ins.includes('${formatGoldAmountAr(sale.saleTotal)}'));
ok('fax amounts named',
  !ins.includes('(${sale.saleTotal} ذهب)') &&
  !ins.includes('(${sale.debtsPaid} ذهب)'));
ok('no raw decimal gold left in causes',
  !/\$\{(metrics|sale)\.\w+\} ذهب/.test(ins));

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
