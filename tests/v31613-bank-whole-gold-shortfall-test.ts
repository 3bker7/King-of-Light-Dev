// V3.1613 — qard-hasan full-repay and land-buyback shortfall faces:
// when treasury silver covers the amount but whole gold alone does
// not, both refusals and their card lines named a NEGATIVE shortfall
// («ناقصك -49.5 فضة»). The faces must name the real blocker (whole
// gold), clamp forged silver at 99.5, count NaN as zero, and keep a
// real shortfall exact. Display only: both whole-gold gates untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { executeBuybackCube, executeRepayLoanFull, getBankCubeAskPrice } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1613, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31613-bank-whole-gold-shortfall-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const loan = (gold: number, treasurySilver: number) => executeRepayLoanFull({
  ...base, gold, treasurySilver,
  bankLoans: [{
    id: 'loan-test', principal: 11, repayable: 10.5, termMonths: 6,
    startMonth: 0, monthsElapsed: 0, collateralCubeIds: [],
    missedCount: 0, deferredDue: 0, paidSoFar: 0, status: 'active',
  }],
});

// Silver covers (10 gold + 99.5 silver >= 10.5 remaining after a
// fractional installment), whole gold does not.
const covered = loan(10, 99.5);
ok('loan silver-covered still refuses (gate untouched)', !covered.success);
ok('loan covered names no negative amount',
  !(covered.errorAr ?? '').includes('-'), covered.errorAr);
ok('loan covered names whole-gold blocker',
  (covered.errorAr ?? '').includes('السداد بذهب كامل، زوّد ذهبك'), covered.errorAr);
ok('loan covered treasury exact',
  (covered.errorAr ?? '').includes('10 ذهب و99.5 فضة'), covered.errorAr);

// Real shortfall exact: 10 gold + 20 silver vs 10.5 = 30 silver short.
const short = loan(10, 20);
ok('loan real shortfall exact',
  (short.errorAr ?? '').includes('ناقصك 30 فضة'), short.errorAr);
// Forged silver clamped at 99.5; NaN counts as zero.
ok('loan forged silver clamped',
  (loan(10, 500).errorAr ?? '').includes('السداد بذهب كامل') &&
  !(loan(10, 500).errorAr ?? '').includes('500'), loan(10, 500).errorAr);
ok('loan NaN silver zero',
  (loan(10, NaN).errorAr ?? '').includes('ناقصك 50 فضة'), loan(10, NaN).errorAr);
ok('loan lines under 12 words',
  [covered, short].every((r) =>
    (r.errorAr ?? '').split('\n').every((l) => words(l) < 12)),
  covered.errorAr);

// Buyback: same covered shape against the real ask price.
const cubeId = base.cubes.findIndex((c: any) => c.owner === 'player');
const st = {
  ...base,
  cubes: base.cubes.map((c: any, i: number) =>
    i === cubeId ? { ...c, owner: 'bank', bankSeizedMonth: base.totalMonths } : c),
};
const ask = getBankCubeAskPrice(st.cubes, st.cubes[cubeId], st.totalMonths, st.prices);
const bbCovered = executeBuybackCube({ ...st, gold: ask - 0.5, treasurySilver: 99.5 }, cubeId);
ok('buyback silver-covered still refuses (gate untouched)', !bbCovered.success);
ok('buyback covered names no negative amount',
  !(bbCovered.errorAr ?? '').includes('-'), bbCovered.errorAr);
ok('buyback covered names whole-gold blocker',
  (bbCovered.errorAr ?? '').includes('الاسترداد بذهب كامل، زوّد ذهبك'), bbCovered.errorAr);
const bbShort = executeBuybackCube({ ...st, gold: ask - 1, treasurySilver: 20 }, cubeId);
ok('buyback real shortfall exact',
  (bbShort.errorAr ?? '').includes('ناقصك 80 فضة'), bbShort.errorAr);
ok('buyback forged silver clamped',
  (executeBuybackCube({ ...st, gold: ask - 1, treasurySilver: 500 }, cubeId).errorAr ?? '')
    .includes('ناقصك 0.5 فضة'));
ok('buyback NaN silver zero',
  (executeBuybackCube({ ...st, gold: ask - 1, treasurySilver: NaN }, cubeId).errorAr ?? '')
    .includes('ناقصك 1 ذهب'));
ok('buyback lines under 12 words',
  [bbCovered, bbShort].every((r) =>
    (r.errorAr ?? '').split('\n').every((l) => words(l) < 12)),
  bbCovered.errorAr);

// Card lines: bank overlay loan line + inspector buyback line must
// use the clamped exact treasury and the whole-gold branch, never a
// raw subtraction that can render negative.
const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('overlay loan line whole-gold aware',
  overlay.includes('treasuryExactGold(state.gold, state.treasurySilver)') &&
  overlay.includes('rem - treasuryExactGold(state.gold, state.treasurySilver) > 0'),
  'overlay loan line still raw');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector buyback line whole-gold aware',
  inspector.includes('treasuryExactGold(state.gold, state.treasurySilver)') &&
  inspector.includes('الاسترداد بذهب كامل، زوّد ذهبك'),
  'inspector buyback line still raw');
ok('card lines under 12 words',
  words('السداد بذهب كامل، زوّد ذهبك') < 12 &&
  words('الاسترداد بذهب كامل، زوّد ذهبك') < 12 &&
  words('ناقصك 30 فضة عشان تدفع الكل') < 12);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31613 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
