// V3.538 — advisor medicine-depleted warning read last month's
// snapshot: clinics restocked since still alarmed, clinics emptied
// since stayed hidden. Live clinic stock is the truth.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as advisor from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.538', parseFloat(GAME_VERSION.slice(1)) >= 3.538, GAME_VERSION);
const fn = (advisor as any).advisorMedicineStockTotal;
ok('advisorMedicineStockTotal exported', typeof fn === 'function');
if (typeof fn === 'function') {
  ok('live stock sums', fn({ '1': 10, '2': 14 }) === 24);
  ok('empty is zero', fn({}) === 0);
  ok('forged rejected', fn({ '1': -5, '2': NaN, '3': Infinity, '4': 3.9 }) === 3);
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('warning uses live helper', src.includes('advisorMedicineStockTotal(input.clinicStock'));
ok('briefing passes live stock', src.includes('clinicStock: state.health.clinicStock'));
console.log(fails ? `${fails} FAIL` : 'v3538 ok');
process.exit(fails ? 1 : 0);
