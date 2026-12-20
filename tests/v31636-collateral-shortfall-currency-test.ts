// V3.1636 — loan collateral shortfall without currency:
// «الرهن {value}، القرض {principal} ذهب — ناقص {shortfall}»
// left the collateral value and the shortfall bare, while the
// bank.ts twin for the same refusal names every amount «ذهب»,
// and the collateral picker header «قيمتها {value} / القرض
// {principal} ذهب» left the value bare too. Name gold on all
// three. Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1636, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31636-collateral-shortfall-currency-test.ts'"));

const src = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('block reason names gold on collateral and shortfall',
  src.includes('الرهن ${collateralTotalValue} ذهب، القرض ${effectivePrincipal} ذهب\\nناقص رهن بقيمة ${effectivePrincipal - collateralTotalValue} ذهب'));
ok('no currencyless block reason',
  !src.includes('الرهن ${collateralTotalValue}، القرض'));
ok('picker header names gold on value',
  src.includes('قيمتها {collateralTotalValue} ذهب / القرض {effectivePrincipal} ذهب'));
ok('no currencyless picker header',
  !src.includes('قيمتها {collateralTotalValue} / القرض'));

for (const line of [
  'الرهن 80 ذهب، القرض 100 ذهب',
  'ناقص رهن بقيمة 20 ذهب',
  'قيمتها 80 ذهب / القرض 100 ذهب',
]) ok(`line under 12 words: ${line}`, line.split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
