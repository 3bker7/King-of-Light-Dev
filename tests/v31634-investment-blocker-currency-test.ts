// V3.1634 — investment approval blockers without currency:
// «احتياطي {reserveGold} من ماله» and «مساهمته {self} أقل من
// 65٪ ({required})؛ ينقصه {shortfall}» left whole-gold amounts
// bare while the same file names reserve/self/required «ذهب»
// in its facts and lines. Name ذهب. Display only, no economy
// number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1634, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31634-investment-blocker-currency-test.ts'"));

const view = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('reserve blocker names gold',
  view.includes('احتياطي ${reserveGold} ذهب من ماله؛ ينقصه ${reserveShortfallGold} ذهب'));
ok('self blocker names gold',
  view.includes('مساهمته ${selfForAssetGold} ذهب أقل من 65٪ (${requiredSelfForAssetGold} ذهب)؛ ينقصه ${selfShortfallGold} ذهب'));
ok('no currencyless reserve blocker',
  !view.includes('احتياطي ${reserveGold} من ماله'));
ok('no currencyless self blocker',
  !view.includes('مساهمته ${selfForAssetGold} أقل'));

for (const line of [
  'احتياطي 30 ذهب من ماله؛ ينقصه 12 ذهب',
  'مساهمته 40 ذهب أقل من 65٪ (130 ذهب)؛ ينقصه 90 ذهب',
]) ok(`line under 12 words: ${line}`, line.split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
