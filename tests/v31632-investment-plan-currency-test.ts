// V3.1632 — investment plan money without currency: Inspector
// «إجمالي الخطة {planTotalGold}» named no currency while the
// advisor header for the same total reads «الإجمالي … ذهب»;
// citizenInvestmentView lines likewise left the founder's
// self-contribution and the stored financing as bare numbers.
// All three are whole gold; name ذهب. Display only, no economy
// number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1632, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31632-investment-plan-currency-test.ts'"));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('plan total names gold',
  inspector.includes('إجمالي الخطة {row.planTotalGold} ذهب'));
ok('no currencyless plan total',
  !inspector.includes('إجمالي الخطة {row.planTotalGold}</span>'));

const view = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('self contribution names gold',
  view.includes('بعد احتياطيه مساهمته ${selfForAssetGold} ذهب'));
ok('stored financing names gold',
  view.includes('كان ${storedFinancingGold} ذهب وقت الطلب'));
ok('no currencyless self contribution',
  !view.includes('مساهمته ${selfForAssetGold}`'));
ok('no currencyless stored financing',
  !view.includes('كان ${storedFinancingGold} وقت الطلب'));

for (const line of [
  'إجمالي الخطة 320 ذهب',
  'معاه 19 ذهب و99.5 فضة، بعد احتياطيه مساهمته 12 ذهب',
  'كان 40 ذهب وقت الطلب؛ القبول بالرقم الحي',
]) ok(`line under 12 words: ${line}`, line.split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
