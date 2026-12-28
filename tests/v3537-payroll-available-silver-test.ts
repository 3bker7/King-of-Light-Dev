// V3.537 — payroll warning counted treasury+palace GOLD only.
// Wages settle in exact silver and treasury/palace silver is real
// spendable value (upkeep forecast already counts it), so a king
// holding silver was warned his resources were a fraction of truth.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as advisor from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.537', Number(GAME_VERSION.replace('V3.', '')) >= 537, GAME_VERSION);
const fn = (advisor as any).advisorPayrollAvailable;
ok('advisorPayrollAvailable exported', typeof fn === 'function');
if (typeof fn === 'function') {
  ok('silver counts', fn({ gold: 10, treasurySilver: 5000, palaceGold: 20, palaceSilver: 2500 }) === 105);
  ok('gold only unchanged', fn({ gold: 10, palaceGold: 20 }) === 30);
  ok('forged rejected', fn({ gold: -5, treasurySilver: NaN, palaceGold: Infinity, palaceSilver: -100 }) === 0);
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('both warnings use helper', (src.match(/advisorPayrollAvailable\(input\)/g) ?? []).length >= 2);
console.log(fails ? `${fails} FAIL` : 'v3537 ok');
process.exit(fails ? 1 : 0);
