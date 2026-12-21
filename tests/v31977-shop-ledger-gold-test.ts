// V3.1977 — the shop ledger line printed sales/purchases/wages
// as bare raw numbers («مبيعات 12.5 · مشتريات 8 · أجور 3»)
// with no currency, while the sibling upkeep/tax/net line names
// gold+silver through formatGoldAmountAr. Now all six amounts
// name their money. Display only; no ledger or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1977, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31977-shop-ledger-gold-test.ts'"));

ok('half gold named silver', formatGoldAmountAr(0.5).includes('فضة'),
  formatGoldAmountAr(0.5));
ok('whole gold named gold', formatGoldAmountAr(8).includes('ذهب'),
  formatGoldAmountAr(8));
ok('fractional gold not raw decimal',
  !formatGoldAmountAr(12.5).includes('12.5')
  && formatGoldAmountAr(12.5).includes('ذهب'),
  formatGoldAmountAr(12.5));
const line1 = `الشهر الجاري: مبيعات ${formatGoldAmountAr(12.5)} · مشتريات ${formatGoldAmountAr(8)}`;
const line2 = `أجور ${formatGoldAmountAr(3)} · صيانة ${formatGoldAmountAr(1)}`;
ok('lines under 12 words',
  line1.split(/\s+/).filter(Boolean).length < 12
  && line2.split(/\s+/).filter(Boolean).length < 12,
  `${line1} // ${line2}`);

const src = readFileSync('src/components/HousePanels.tsx', 'utf8');
ok('source formats sales/purchases/wages',
  src.includes('مبيعات {formatGoldAmountAr(l.sales)}')
  && src.includes('مشتريات {formatGoldAmountAr(l.purchases)}')
  && src.includes('أجور {formatGoldAmountAr(l.wages)}'));
ok('no bare ledger amounts left',
  !src.includes('مبيعات {l.sales}')
  && !src.includes('مشتريات {l.purchases}')
  && !src.includes('أجور {l.wages}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31977 OK ${pass}/${pass}` : `v31977 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
