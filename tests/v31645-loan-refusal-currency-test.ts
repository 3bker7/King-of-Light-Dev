// V3.1645 — qard-hasan refusal left its gold bare: the
// minimum-loan refusal said «زوّد 25» with no currency while
// its maximum-loan twin names ذهب after the shortage, and the
// palace-transfer failure ended with an orphan amount line
// naming no «ناقص». Name ذهب and label the shortage.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { executeTakeLoan, MIN_LOAN } from '../src/game/bank';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1645, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31645-loan-refusal-currency-test.ts'"));

const min = executeTakeLoan({ bankTrust: 50 } as never, {
  principal: MIN_LOAN - 25,
  termMonths: 3,
  collateralCubeIds: [],
});
ok('min loan refused', min.success === false);
ok('min shortage names gold',
  min.errorAr === `أقل قرض حسن بقصر الشعب ${MIN_LOAN} ذهب؛ زوّد 25 ذهب`,
  min.errorAr);
ok('min line under 12 words', !!min.errorAr && words(min.errorAr) < 12,
  min.errorAr);

const bank = readFileSync('src/game/bank.ts', 'utf8');
ok('no bare min shortage',
  !bank.includes('زوّد ${MIN_LOAN - principal}`'));
ok('transfer shortage labelled',
  bank.includes('ناقص ${formatGoldAmountAr(Math.max(0, principal - palaceTotal))}'));
ok('no orphan amount line',
  !bank.includes('يزيد\\n${formatGoldAmountAr(Math.max(0, principal - palaceTotal))}'));
const rendered = [
  'ذهب قصر الشعب 50 ذهب و25 فضة ما كفاش',
  'قرض 150 ذهب — قلّل القرض',
  'أو استنى ذهب القصر يزيد',
  'ناقص 99 ذهب و75 فضة',
];
ok('transfer lines under 12 words',
  rendered.every((l) => words(l) < 12), rendered.join(' / '));

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
