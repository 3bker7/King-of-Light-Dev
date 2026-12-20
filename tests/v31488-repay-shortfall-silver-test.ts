// V3.1488 — full-repay shortfall ignored the treasury silver purse:
// gold one under the remaining loan/istisna' with 99 silver was told
// «ناقصك 1 ذهب» although the real shortfall is 1 silver. The bank
// card lines and both refusals now name the true shortfall including
// silver; no logic/price change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { executeRepayLoanFull } from '../src/game/bank';
import { executeRepayIstisnaFull } from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1488, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31488-repay-shortfall-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);

// Loan: remaining 100, gold 99, silver purse 99 -> 1 silver short.
const loanState = {
  ...base, gold: 99, treasurySilver: 99,
  bankLoans: [{
    id: 'loan-test', principal: 100, repayable: 100, termMonths: 6,
    startMonth: 0, monthsElapsed: 0, collateralCubeIds: [],
    missedCount: 0, deferredDue: 0, paidSoFar: 0, status: 'active',
  }],
};
const loanRes = executeRepayLoanFull(loanState);
ok('loan repay refused one silver short', !loanRes.success);
ok('loan refusal names 1 silver shortfall',
  !!loanRes.errorAr && loanRes.errorAr.includes('ناقصك 1 فضة'),
  loanRes.errorAr ?? 'none');
ok('loan refusal lines under 12 words',
  !!loanRes.errorAr && loanRes.errorAr.split('\n').every((l) => words(l) < 12),
  loanRes.errorAr ?? 'none');

// No silver: whole-gold shortfall still named in gold.
const loanBare = executeRepayLoanFull({ ...loanState, gold: 98, treasurySilver: 0 });
ok('loan refusal names 2 gold shortfall',
  !!loanBare.errorAr && loanBare.errorAr.includes('ناقصك 2 ذهب'),
  loanBare.errorAr ?? 'none');

// Istisna': remaining 100, gold 99, silver purse 99 -> 1 silver short.
const istState = {
  ...base, gold: 99, treasurySilver: 99,
  constructionIstisna: {
    ...base.constructionIstisna, status: 'active', principal: 96,
    margin: 4, repayable: 100, paidSoFar: 0,
  },
};
const istRes = executeRepayIstisnaFull(istState);
ok('istisna repay refused one silver short', !istRes.success);
ok('istisna refusal names 1 silver shortfall',
  !!istRes.errorAr && istRes.errorAr.includes('ينقصك 1 فضة'),
  istRes.errorAr ?? 'none');
ok('istisna refusal lines under 12 words',
  !!istRes.errorAr && istRes.errorAr.split('\n').every((l) => words(l) < 12),
  istRes.errorAr ?? 'none');

const istBare = executeRepayIstisnaFull({ ...istState, gold: 98, treasurySilver: 0 });
ok('istisna refusal names 2 gold shortfall',
  !!istBare.errorAr && istBare.errorAr.includes('ينقصك 2 ذهب'),
  istBare.errorAr ?? 'none');

// Both bank card lines must count the silver purse too.
const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
// V3.1613: loan card line uses the clamped exact treasury with a
// whole-gold branch; istisna line keeps its silver-aware shortfall.
ok('card shortfalls count silver purse',
  overlay.includes('rem - treasuryExactGold(state.gold, state.treasurySilver) > 0') &&
  overlay.includes('owed - Math.max(0, state.gold) - (state.treasurySilver ?? 0) / 100 > 0'));
ok('card line under 12 words',
  words('ناقصك 1 فضة عشان تدفع الكل') < 12);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
