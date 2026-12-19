// V3.546 — palace revenue/business-tax rows and the chains tools
// unmet row read lastMonthStats (written at month close) but their
// labels spoke in the present, presenting last month's gold as
// current. Neighbouring rows (salary tax/grants, measured income,
// fish unmet) already name الشهر الماضي. Labels must too.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.546', Number(/^V3\.(\d+)$/.exec(GAME_VERSION)?.[1] ?? 0) >= 546, GAME_VERSION);

const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok('food/leisure revenue label names last month',
  /إيراد غذاء وترفيه المواطنين الشهر الماضي/.test(inspector));
ok('business tax label names last month',
  /ضريبة مشاريع محصّلة الشهر الماضي/.test(inspector));
ok('project tax statement names last month',
  /كشف ضريبة المشاريع الخاصة الشهر الماضي/.test(inspector));

const chains = readFileSync(new URL('../src/game/materialChains.ts', import.meta.url), 'utf8');
ok('tools unmet row names last month',
  /صيانة غير ملباة الشهر الماضي/.test(chains));
console.log(fails ? `${fails} FAIL` : 'v3546 ok');
process.exit(fails ? 1 : 0);
