// V3.547 — daily-bond emergent line and alliance-rescue offer read
// lastMonthStats.unmetFood (written at month close) but spoke in the
// present, presenting last month's unmet count as current hunger.
// Neighbouring lines (advisor, chains, business signals) already
// name الشهر الماضي. These two must too.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.547', parseFloat(GAME_VERSION.slice(1)) >= 3.547, GAME_VERSION);

const bond = readFileSync(new URL('../src/game/dailyBond.ts', import.meta.url), 'utf8');
ok('emergent line names last month',
  /حدث ناشئ: غذاء غير ملبّى الشهر الماضي/.test(bond));
ok('emergent line drops present-tense claim',
  !/حدث ناشئ: غذاء غير ملبّى \$\{/.test(bond));

const supply = readFileSync(new URL('../src/game/supplyContracts.ts', import.meta.url), 'utf8');
ok('rescue offer names last month',
  /إنقاذ تحالف: غذاء غير ملبّى الشهر الماضي/.test(supply));
ok('rescue offer drops present-tense claim',
  !/جوع\/غذاء غير ملبّى \$\{/.test(supply));
console.log(fails ? `${fails} FAIL` : 'v3547 ok');
process.exit(fails ? 1 : 0);
