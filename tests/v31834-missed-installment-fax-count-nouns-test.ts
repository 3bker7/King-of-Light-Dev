// V3.1834 — Missed-installment faxes printed the miss ratio bare
// («(1/3)» benevolent loan, «(2/2)» istisna); name the counted
// noun via missedInstallmentsCountAr/installmentsCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  installmentsCountAr,
  installmentsObjectCountAr,
  missedInstallmentsCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1834, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31834-missed-installment-fax-count-nouns-test.ts'"));

ok('installments one', installmentsCountAr(1) === '1 قسط', installmentsCountAr(1));
ok('installments dual', installmentsCountAr(2) === '2 قسطان', installmentsCountAr(2));
ok('installments few', installmentsCountAr(3) === '3 أقساط', installmentsCountAr(3));
ok('installments many', installmentsCountAr(11) === '11 قسطًا', installmentsCountAr(11));
ok('missed one', missedInstallmentsCountAr(1) === '1 قسط فات');
ok('missed dual', missedInstallmentsCountAr(2) === '2 قسطان فاتا');
ok('missed few', missedInstallmentsCountAr(3) === '3 أقساط فاتت');

const bankLine =
  `${missedInstallmentsCountAr(1)} من ${installmentsObjectCountAr(3)}`;
ok('bank fax line names noun', bankLine === '1 قسط فات من 3 أقساط', bankLine);
ok('bank fax line under 12 words', words(bankLine) < 12, bankLine);
const istisnaLine =
  `قسط تعذّر: ${missedInstallmentsCountAr(2)} من ${installmentsObjectCountAr(2)}.`;
ok('istisna fax line names noun',
  istisnaLine === 'قسط تعذّر: 2 قسطان فاتا من 2 قسطين.', istisnaLine);
ok('istisna fax line under 12 words', words(istisnaLine) < 12, istisnaLine);

const bank = readFileSync('src/game/bank.ts', 'utf8');
ok('no bare bank miss ratio',
  !bank.includes('(${Math.min(loan.missedCount, MISSES_TO_DEFAULT)}/${MISSES_TO_DEFAULT})'));
ok('bank fax uses helpers',
  bank.includes('missedInstallmentsCountAr(Math.min(loan.missedCount, MISSES_TO_DEFAULT))')
  && bank.includes('installmentsObjectCountAr(MISSES_TO_DEFAULT)'));

const construction = readFileSync('src/game/construction.ts', 'utf8');
ok('no bare istisna miss ratio',
  !construction.includes('قسط تعذّر (${missedCount}/${ISTISNA_FREEZE_MISSES})'));
ok('istisna fax uses helpers',
  construction.includes('missedInstallmentsCountAr(missedCount)')
  && construction.includes('installmentsObjectCountAr(ISTISNA_FREEZE_MISSES)'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
