// V3.1497 — refusal faces hid the treasury silver purse: loan,
// buyback and istisna' refusals named the true shortfall including
// silver (V3.1487/V3.1488) but printed «وذهبك» as whole gold only,
// so 99 silver in the purse vanished from the player's own balance
// line. All six refusal sites now name gold and silver; no logic,
// price or eligibility change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { executeBuybackCube, executeRepayLoanFull, getBankCubeAskPrice } from '../src/game/bank';
import { executeRepayIstisnaFull } from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1497, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31497-treasury-face-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);

// Loan: remaining 100, gold 99, silver purse 99.
const loanState = {
  ...base, gold: 99, treasurySilver: 99,
  bankLoans: [{
    id: 'loan-test', principal: 100, repayable: 100, termMonths: 6,
    startMonth: 0, monthsElapsed: 0, collateralCubeIds: [],
    missedCount: 0, deferredDue: 0, paidSoFar: 0, status: 'active',
  }],
};
const loanRes = executeRepayLoanFull(loanState);
ok('loan refusal names own gold and silver',
  !!loanRes.errorAr && loanRes.errorAr.includes('وذهبك 99 ذهب و99 فضة'),
  loanRes.errorAr ?? 'none');
ok('loan refusal lines under 12 words',
  !!loanRes.errorAr && loanRes.errorAr.split('\n').every((l) => words(l) < 12),
  loanRes.errorAr ?? 'none');

// No silver: own balance stays plain gold, no invented silver.
const loanBare = executeRepayLoanFull({ ...loanState, gold: 98, treasurySilver: 0 });
ok('loan refusal bare balance plain gold',
  !!loanBare.errorAr && loanBare.errorAr.includes('وذهبك 98 ذهب') &&
    !loanBare.errorAr.includes('وذهبك 98 ذهب و'),
  loanBare.errorAr ?? 'none');

// Buyback: gold ask-1, silver purse 99.
let st: any = createFreshGameState(1_700_000_000_000, 4242);
const cubeId = st.cubes.findIndex((c: any) => c.owner === 'player');
st = {
  ...st,
  cubes: st.cubes.map((c: any, i: number) =>
    i === cubeId ? { ...c, owner: 'bank', bankSeizedMonth: st.totalMonths } : c),
};
const ask = getBankCubeAskPrice(st.cubes, st.cubes[cubeId], st.totalMonths, st.prices);
const buyRes = executeBuybackCube({ ...st, gold: ask - 1, treasurySilver: 99 }, cubeId);
ok('buyback refusal names own gold and silver',
  !!buyRes.errorAr && buyRes.errorAr.includes(`وذهبك ${ask - 1} ذهب و99 فضة`),
  buyRes.errorAr ?? 'none');
ok('buyback refusal lines under 12 words',
  !!buyRes.errorAr && buyRes.errorAr.split('\n').every((l) => words(l) < 12),
  buyRes.errorAr ?? 'none');

// Istisna': remaining 100, gold 99, silver purse 99.
const istState = {
  ...base, gold: 99, treasurySilver: 99,
  constructionIstisna: {
    ...base.constructionIstisna, status: 'active', principal: 96,
    margin: 4, repayable: 100, paidSoFar: 0,
  },
};
const istRes = executeRepayIstisnaFull(istState);
ok('istisna refusal names own gold and silver',
  !!istRes.errorAr && istRes.errorAr.includes('ذهبك 99 ذهب و99 فضة'),
  istRes.errorAr ?? 'none');
ok('istisna refusal lines under 12 words',
  !!istRes.errorAr && istRes.errorAr.split('\n').every((l) => words(l) < 12),
  istRes.errorAr ?? 'none');

// All six refusal sites (incl. transfer-failure twins) must count
// the silver purse in the own-balance face.
const bank = readFileSync('src/game/bank.ts', 'utf8');
const construction = readFileSync('src/game/construction.ts', 'utf8');
const bankSites = [...bank.matchAll(/وذهبك \$\{([^}]+)\}/g)];
ok('bank own-balance sites found', bankSites.length === 4,
  `found=${bankSites.length}`);
ok('bank own-balance faces count silver purse',
  bankSites.length === 4 && bankSites.every((m) => /treasurySilver/.test(m[1])),
  bankSites.map((m) => m[1]).join(' | '));
const istSites = [...construction.matchAll(/ذهبك \$\{([^}]+)\}/g)];
ok('istisna own-balance sites found', istSites.length === 2,
  `found=${istSites.length}`);
ok('istisna own-balance faces count silver purse',
  istSites.length === 2 && istSites.every((m) => /treasurySilver/.test(m[1])),
  istSites.map((m) => m[1]).join(' | '));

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
