// Noor Al-Shaab — Prompt 5 (bank) numeric verification harness
// Run: bun tests/bank-test.ts
import { createFreshGameState } from '../src/game/gameState';
import { BASE_BUY_PRICES } from '../src/game/constants';
import {
  bankLoanMigrationRefundDue,
  computeRepayable,
  executeBuybackCube,
  executeRepayLoanFull,
  executeTakeLoan,
  getBankCubeAskPrice,
  getCollateralCubeValue,
  getMaxLoan,
  getScheduledInstallment,
  isEligibleCollateralCube,
  processBankMonth,
  sanitizeBankLoansOnHydrate,
} from '../src/game/bank';
import { readFileSync } from 'node:fs';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

function palaceId(s: GameState): number | null {
  const p = s.cubes.find((c) => c.themeId === 'palace');
  return p ? p.id : null;
}
function eligible(s: GameState) {
  const pid = palaceId(s);
  return s.cubes.filter((c) => isEligibleCollateralCube(s.cubes, c, pid));
}
function slice(s: GameState, over: Record<string, unknown> = {}) {
  return {
    cubes: s.cubes,
    gold: s.gold,
    palaceOfPeople: s.palaceOfPeople,
    bankTrust: s.bankTrust,
    bankLoans: s.bankLoans,
    peoplesBank: s.peoplesBank,
    prices: { ...BASE_BUY_PRICES } as Record<string, number>,
    dailyBought: {} as Record<string, number>,
    dailySold: {} as Record<string, number>,
    totalMonths: s.totalMonths,
    day: s.day,
    lastBankNetWorthWarnMonth: -99,
    isOffline: false,
    ...over,
  };
}

// 1. Pure math
check('maxLoan(70) = 1430', getMaxLoan(70) === 1430);
check('maxLoan(100) = 2000', getMaxLoan(100) === 2000);
check('maxLoan(0) = 100', getMaxLoan(0) === 100);
check('repayable(1000) = 1000 (qard hasan: the obligation is the principal)', computeRepayable(1000) === 1000);
{
  const sched: number[] = [];
  let paid = 0;
  for (let m = 0; m < 6; m++) {
    const inst = getScheduledInstallment(1000, 6, m, paid);
    sched.push(inst); paid += inst;
  }
  check('installments 1000/6 = 167x5+165', JSON.stringify(sched) === '[167,167,167,167,167,165]', JSON.stringify(sched));
  check('installments sum = 1000 (never a unit more than the principal)', paid === 1000);
}

// 2. Take a loan on a fresh kingdom
const s0 = createFreshGameState();
const elig = eligible(s0);
const collSum = elig.reduce((a, c) => a + getCollateralCubeValue(s0.cubes, c), 0);
const principal = Math.min(500, collSum);
check('fresh kingdom has >=100 collateral value', principal >= 100, `sum=${collSum}`);
const collIds = elig.map((c) => c.id);
const loanRes = executeTakeLoan(s0, { principal, termMonths: 6, collateralCubeIds: collIds });
check('TAKE_LOAN succeeds', loanRes.success, loanRes.errorAr ?? '');
const s1 = loanRes.state;
const loan = s1.bankLoans.find((l) => l.status === 'active');
check('loan exists and is active', !!loan);
check('palace paid the principal', s1.palaceOfPeople.gold === 1000 - principal, `palace=${s1.palaceOfPeople.gold}`);
check('treasury received the principal', s1.gold === s0.gold + principal, `gold=${s1.gold}`);
check('repayable = principal exactly (qard hasan)', !!loan && loan.repayable === principal);
check('loan record carries no profit field', !!loan && !('profit' in loan));
check('collateral locked', !!loan && collIds.every((id) => s1.cubes[id].collateralLoanId === loan.id));

// 3. Rejections
check('reject principal > maxLoan', !executeTakeLoan(s0, { principal: 2000, termMonths: 6, collateralCubeIds: collIds }).success);
check('reject second active loan', !executeTakeLoan(s1, { principal: 100, termMonths: 3, collateralCubeIds: collIds }).success);
{
  const houseCube = s0.cubes.find((c) => c.themeId === 'house');
  check('reject collateral with a building', !!houseCube && !executeTakeLoan(s0, { principal: 100, termMonths: 3, collateralCubeIds: [houseCube.id] }).success);
  const poor = createFreshGameState();
  poor.palaceOfPeople = { gold: 50 };
  check('reject when palace liquidity short', !executeTakeLoan(poor, { principal: 100, termMonths: 3, collateralCubeIds: collIds }).success);
}

// 4. Full repayment through monthly processing (rich king)
{
  let sl = slice(s1, { gold: 100000 });
  let out = sl as any;
  for (let m = 0; m < 6; m++) {
    out = processBankMonth({ ...sl, cubes: out.cubes ?? sl.cubes, gold: out.gold ?? sl.gold, palaceOfPeople: out.palaceOfPeople ?? sl.palaceOfPeople, bankTrust: out.bankTrust ?? sl.bankTrust, bankLoans: out.bankLoans ?? sl.bankLoans, peoplesBank: out.peoplesBank ?? sl.peoplesBank, totalMonths: m + 1 });
    sl = { ...sl, cubes: out.cubes, gold: out.gold, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank };
  }
  const l = out.bankLoans[0];
  check('loan repaid after 6 paid months', l.status === 'repaid', `status=${l.status} paid=${l.paidSoFar}/${l.repayable}`);
  check('paidSoFar = repayable exactly', l.paidSoFar === l.repayable);
  check('trust +10 after clean repayment', out.bankTrust === 80, `trust=${out.bankTrust}`);
  check('collateral unlocked after repayment', collIds.every((id) => out.cubes[id].collateralLoanId == null));
  check('palace ends with 1000 - principal + repayable', out.palaceOfPeople.gold === 1000 - principal + l.repayable, `palace=${out.palaceOfPeople.gold}`);
}

// 5. Default after 3 ACTIVE misses (broke king)
let defaultedCubes: number[] = [];
let sDef: GameState | null = null;
{
  const base = executeTakeLoan(createFreshGameState(), { principal, termMonths: 6, collateralCubeIds: collIds }).state;
  let sl = slice(base, { gold: 0 });
  let out = sl as any;
  for (let m = 0; m < 3; m++) {
    out = processBankMonth({ ...sl, cubes: out.cubes ?? sl.cubes, gold: 0, palaceOfPeople: out.palaceOfPeople ?? sl.palaceOfPeople, bankTrust: out.bankTrust ?? sl.bankTrust, bankLoans: out.bankLoans ?? sl.bankLoans, peoplesBank: out.peoplesBank ?? sl.peoplesBank, totalMonths: m + 1 });
    sl = { ...sl, cubes: out.cubes, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank };
  }
  const l = out.bankLoans[0];
  check('loan defaulted after 3 active misses', l.status === 'defaulted', `status=${l.status} missed=${l.missedCount}`);
  check('missedCount = 3', l.missedCount === 3);
  // Sheikh fix: NO confiscation. The bank BOUGHT pledged land at its
  // market price until the debt was covered — no more land than the
  // debt needed — and the surplus stayed in the king's treasury.
  defaultedCubes = collIds.filter((id) => out.cubes[id].owner === 'bank');
  const proceeds = defaultedCubes.reduce((a, id) => a + getCollateralCubeValue(base.cubes, base.cubes[id]), 0);
  check('default sale happened (bank bought pledged land)', defaultedCubes.length >= 1, `sold=${defaultedCubes.length}`);
  check('sale proceeds cover the debt', proceeds >= principal, `proceeds=${proceeds} principal=${principal}`);
  {
    const lastSoldPrice = defaultedCubes.length > 0 ? getCollateralCubeValue(base.cubes, base.cubes[defaultedCubes[defaultedCubes.length - 1]]) : 0;
    check('sale stopped at the debt (no extra land sold)', proceeds - lastSoldPrice < principal || defaultedCubes.length === collIds.length, `proceeds=${proceeds} lastPrice=${lastSoldPrice}`);
  }
  check('bank paid the full market price', out.peoplesBank.gold === base.peoplesBank.gold - proceeds, `bank=${out.peoplesBank.gold} expected=${base.peoplesBank.gold - proceeds}`);
  check('palace received the whole debt from the price', out.palaceOfPeople.gold === base.palaceOfPeople.gold + principal, `palace=${out.palaceOfPeople.gold} expected=${base.palaceOfPeople.gold + principal}`);
  check('surplus of the sale stayed in the treasury', out.gold === proceeds - principal, `treasury=${out.gold} surplus=${proceeds - principal}`);
  check('paidSoFar settled to the principal', l.paidSoFar === principal, `paid=${l.paidSoFar}`);
  check('unsold pledged land released back to the king', collIds.filter((id) => !defaultedCubes.includes(id)).every((id) => out.cubes[id].owner === 'player' && out.cubes[id].collateralLoanId == null));
  check('world gold conserved across the default sale', out.gold + out.palaceOfPeople.gold + out.peoplesBank.gold === 0 + base.palaceOfPeople.gold + base.peoplesBank.gold, `${out.gold}+${out.palaceOfPeople.gold}+${out.peoplesBank.gold}`);
  check('trust = 70 -15 (misses) -40 (default) = 15', out.bankTrust === 15, `trust=${out.bankTrust}`);
  sDef = { ...base, cubes: out.cubes, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank, bankTrust: out.bankTrust, gold: 100000, totalMonths: 3 } as GameState;
}

// 6. Offline months NEVER seize (broke king, 3 offline months)
{
  const base = executeTakeLoan(createFreshGameState(), { principal, termMonths: 6, collateralCubeIds: collIds }).state;
  const repayable = base.bankLoans[0].repayable;
  const sched = Math.ceil(repayable / 6);
  let sl = slice(base, { gold: 0, isOffline: true });
  let out = sl as any;
  for (let m = 0; m < 3; m++) {
    out = processBankMonth({ ...sl, cubes: out.cubes ?? sl.cubes, gold: 0, palaceOfPeople: out.palaceOfPeople ?? sl.palaceOfPeople, bankTrust: out.bankTrust ?? sl.bankTrust, bankLoans: out.bankLoans ?? sl.bankLoans, peoplesBank: out.peoplesBank ?? sl.peoplesBank, totalMonths: m + 1, isOffline: true });
    sl = { ...sl, cubes: out.cubes, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank };
  }
  const l = out.bankLoans[0];
  check('offline: loan still active after 3 broke months', l.status === 'active', `status=${l.status}`);
  check('offline: missedCount stays 0', l.missedCount === 0, `missed=${l.missedCount}`);
  check('offline: deferredDue = 3 installments', l.deferredDue === Math.min(repayable, 3 * sched), `deferred=${l.deferredDue} expected=${Math.min(repayable, 3 * sched)}`);
  check('offline: no cube seized', collIds.every((id) => out.cubes[id].owner === 'player'));
}

// 7. Buy-back at 1.2x right after seizure
if (sDef && defaultedCubes.length > 0) {
  const cid = defaultedCubes[0];
  const plain = getCollateralCubeValue(sDef.cubes, sDef.cubes[cid]);
  const ask = getBankCubeAskPrice(sDef.cubes, sDef.cubes[cid], 3);
  check('ask at seizure month = round(plain*1.2)', ask === Math.max(plain, Math.round(plain * 1.2)), `ask=${ask} plain=${plain}`);
  const bankGoldBefore = sDef.peoplesBank.gold;
  const res = executeBuybackCube(sDef, cid);
  check('buyback succeeds', res.success, res.errorAr ?? '');
  check('cube returns to player', res.state.cubes[cid].owner === 'player');
  check('bank gold increased by ask', res.state.peoplesBank.gold === bankGoldBefore + ask, `${res.state.peoplesBank.gold} vs ${bankGoldBefore + ask}`);
}

// 8. The bot trades and moves the market accumulators
{
  const baseFish = (BASE_BUY_PRICES as any).fish as number;
  const cheap = Math.floor(baseFish * 0.8);
  const s = createFreshGameState();
  const out = processBankMonth(slice(s, { prices: { ...BASE_BUY_PRICES, fish: cheap } as Record<string, number> }));
  check('bot buys 100 fish at 0.8x base', (out.peoplesBank.portfolio as any).fish === 100, `portfolio=${JSON.stringify(out.peoplesBank.portfolio)}`);
  check('bot buying feeds dailyBought (+100 fish)', out.dailyBought.fish === 100);
  check('bot gold paid 100*price', (out.peoplesBank.gold * 100 + (out.peoplesBank.silver ?? 0)) === 500000 - 100 * cheap, `gold=${out.peoplesBank.gold}`);
  const rich = Math.ceil(baseFish * 1.5);
  const s2 = createFreshGameState();
  s2.peoplesBank = { ...s2.peoplesBank, portfolio: { fish: 100 } };
  const out2 = processBankMonth(slice(s2, { prices: { ...BASE_BUY_PRICES, fish: rich } as Record<string, number> }));
  check('bot sells 100 fish at 1.5x base', ((out2.peoplesBank.portfolio as any).fish ?? 0) === 0);
  check('bot selling feeds dailySold (+100 fish)', out2.dailySold.fish === 100);
  check('bot sell proceeds at 70% rule', (out2.peoplesBank.gold * 100 + (out2.peoplesBank.silver ?? 0)) === 500000 + 100 * Math.floor(rich * 0.7 * 2) / 2, `gold=${out2.peoplesBank.gold}`);
}

// 9. Sheikh fix — migration of live old-style contracts at hydrate
{
  const oldActive = {
    id: 'old-1', principal: 1000, profit: 100, repayable: 1100,
    termMonths: 12, startMonth: 0, monthsElapsed: 11,
    collateralCubeIds: [], missedCount: 0, deferredDue: 50,
    paidSoFar: 1050, status: 'active',
  };
  const migrated = sanitizeBankLoansOnHydrate([oldActive]);
  check('migration: obligation recomputed as the principal', migrated[0].repayable === 1000, `repayable=${migrated[0].repayable}`);
  check('migration: paidSoFar clamped to the principal', migrated[0].paidSoFar === 1000, `paid=${migrated[0].paidSoFar}`);
  check('migration: contract paid up to its principal settles as repaid', migrated[0].status === 'repaid', `status=${migrated[0].status}`);
  check('migration: profit field is gone', !('profit' in migrated[0]));
  check('migration: increase already collected above principal is refundable (50)', bankLoanMigrationRefundDue([oldActive]) === 50, `refund=${bankLoanMigrationRefundDue([oldActive])}`);

  const oldPartial = { ...oldActive, id: 'old-2', paidSoFar: 700, monthsElapsed: 8, deferredDue: 500 };
  const mig2 = sanitizeBankLoansOnHydrate([oldPartial]);
  check('migration: debtor never owes the increase on the remainder (owes 300, not 400)', mig2[0].repayable - mig2[0].paidSoFar === 300, `owed=${mig2[0].repayable - mig2[0].paidSoFar}`);
  check('migration: deferredDue clamped to the true remainder', mig2[0].deferredDue === 300, `deferred=${mig2[0].deferredDue}`);
  check('migration: nothing refundable when collections stayed under the principal', bankLoanMigrationRefundDue([oldPartial]) === 0);

  const honest = { id: 'new-1', principal: 500, repayable: 500, termMonths: 6, startMonth: 2, monthsElapsed: 1, collateralCubeIds: [], missedCount: 0, deferredDue: 0, paidSoFar: 400, status: 'active' };
  check('migration: honest qard-hasan records are untouched (refund 0)', bankLoanMigrationRefundDue([honest]) === 0);
  const mig3 = sanitizeBankLoansOnHydrate([honest]);
  check('migration: honest record keeps its numbers', mig3[0].repayable === 500 && mig3[0].paidSoFar === 400 && mig3[0].status === 'active');

  const forged = { id: 'fake-1', principal: 100, profit: 1e9, repayable: 1e12, termMonths: 9999, startMonth: -5, monthsElapsed: 1e9, collateralCubeIds: [0, 0, 99999], missedCount: -3, deferredDue: 1e12, paidSoFar: 1e12, status: 'active' };
  check('migration: forged refund capped at the old increase actually collectible (10)', bankLoanMigrationRefundDue([forged]) === 10, `refund=${bankLoanMigrationRefundDue([forged])}`);
  const migF = sanitizeBankLoansOnHydrate([forged]);
  check('migration: forged record collapses to principal-bounded fields', migF[0].repayable === migF[0].principal && migF[0].paidSoFar <= migF[0].principal && migF[0].deferredDue <= migF[0].principal, JSON.stringify(migF[0]));
  check('migration: garbage input yields no loans and no refund', sanitizeBankLoansOnHydrate(null).length === 0 && bankLoanMigrationRefundDue('x') === 0);
}

// 10. Default sale stops at the debt (small loan, rich collateral)
{
  const base = executeTakeLoan(createFreshGameState(), { principal: 100, termMonths: 3, collateralCubeIds: collIds }).state;
  let sl = slice(base, { gold: 0 });
  let out = sl as any;
  for (let m = 0; m < 3; m++) {
    out = processBankMonth({ ...sl, cubes: out.cubes ?? sl.cubes, gold: 0, palaceOfPeople: out.palaceOfPeople ?? sl.palaceOfPeople, bankTrust: out.bankTrust ?? sl.bankTrust, bankLoans: out.bankLoans ?? sl.bankLoans, peoplesBank: out.peoplesBank ?? sl.peoplesBank, totalMonths: m + 1 });
    sl = { ...sl, cubes: out.cubes, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank };
  }
  const sold = collIds.filter((id) => out.cubes[id].owner === 'bank');
  const proceeds = sold.reduce((a, id) => a + getCollateralCubeValue(base.cubes, base.cubes[id]), 0);
  check('small debt: sale covered exactly the 100 owed', out.bankLoans[0].paidSoFar === 100 && out.bankLoans[0].status === 'defaulted', `paid=${out.bankLoans[0].paidSoFar} status=${out.bankLoans[0].status}`);
  check('small debt: surplus returned to the treasury', out.gold === proceeds - 100, `treasury=${out.gold} proceeds=${proceeds}`);
  check('small debt: remaining pledged land released, not sold', collIds.filter((id) => !sold.includes(id)).every((id) => out.cubes[id].owner === 'player' && out.cubes[id].collateralLoanId == null), `sold=${sold.length}/${collIds.length}`);
}

// 11. Shortfall: collateral worth less than the debt — the palace bears the rest
{
  const s = createFreshGameState();
  const cheap = eligible(s).sort((a, b) => getCollateralCubeValue(s.cubes, a) - getCollateralCubeValue(s.cubes, b))[0];
  const price = getCollateralCubeValue(s.cubes, cheap);
  const loanId = 'synthetic-shortfall';
  const cubes = s.cubes.map((c) => (c.id === cheap.id ? { ...c, collateralLoanId: loanId } : c));
  const synthLoan: any = { id: loanId, principal: 1000, repayable: 1000, termMonths: 6, startMonth: 0, monthsElapsed: 0, collateralCubeIds: [cheap.id], missedCount: 0, deferredDue: 0, paidSoFar: 0, status: 'active' };
  let sl = slice(s, { cubes, gold: 0, bankLoans: [synthLoan] });
  let out = sl as any;
  for (let m = 0; m < 3; m++) {
    out = processBankMonth({ ...sl, cubes: out.cubes ?? sl.cubes, gold: 0, palaceOfPeople: out.palaceOfPeople ?? sl.palaceOfPeople, bankTrust: out.bankTrust ?? sl.bankTrust, bankLoans: out.bankLoans ?? sl.bankLoans, peoplesBank: out.peoplesBank ?? sl.peoplesBank, totalMonths: m + 1 });
    sl = { ...sl, cubes: out.cubes, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank };
  }
  const l = out.bankLoans[0];
  check('shortfall: loan closed as defaulted', l.status === 'defaulted', `status=${l.status}`);
  check('shortfall: palace received only the sale price', out.palaceOfPeople.gold === s.palaceOfPeople.gold + price, `palace=${out.palaceOfPeople.gold} expected=${s.palaceOfPeople.gold + price}`);
  check('shortfall: debtor kept no surplus and owed nothing more', out.gold === 0 && l.paidSoFar === price, `treasury=${out.gold} paid=${l.paidSoFar}`);
  check('shortfall: the one pledged cube was bought by the bank', out.cubes[cheap.id].owner === 'bank');
  check('shortfall: world gold conserved', out.gold + out.palaceOfPeople.gold + out.peoplesBank.gold === 0 + s.palaceOfPeople.gold + s.peoplesBank.gold);
}

// 12. Bank liquidity short at the default month: NO confiscation — the sale waits
{
  const base = executeTakeLoan(createFreshGameState(), { principal, termMonths: 6, collateralCubeIds: collIds }).state;
  const brokeBank = { ...base.peoplesBank, gold: 0 };
  let sl = slice(base, { gold: 0, peoplesBank: brokeBank });
  let out = sl as any;
  for (let m = 0; m < 3; m++) {
    out = processBankMonth({ ...sl, cubes: out.cubes ?? sl.cubes, gold: 0, palaceOfPeople: out.palaceOfPeople ?? sl.palaceOfPeople, bankTrust: out.bankTrust ?? sl.bankTrust, bankLoans: out.bankLoans ?? sl.bankLoans, peoplesBank: out.peoplesBank ?? sl.peoplesBank, totalMonths: m + 1 });
    sl = { ...sl, cubes: out.cubes, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank };
  }
  check('liquidity: loan still active when the bank cannot buy', out.bankLoans[0].status === 'active', `status=${out.bankLoans[0].status}`);
  check('liquidity: nothing confiscated while the sale waits', collIds.every((id) => out.cubes[id].owner === 'player' && out.cubes[id].collateralLoanId === out.bankLoans[0].id));
  check('liquidity: trust charged the default once (70-15-40=15)', out.bankTrust === 15, `trust=${out.bankTrust}`);
  // Month 4: the bank has gold again — the sale completes; trust takes only the -5 miss.
  const richBank = { ...out.peoplesBank, gold: 5000 };
  const out4 = processBankMonth({ ...sl, cubes: out.cubes, gold: 0, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: richBank, totalMonths: 4 });
  check('liquidity: sale completes when the bank can buy', out4.bankLoans[0].status === 'defaulted', `status=${out4.bankLoans[0].status}`);
  check('liquidity: no second default penalty on the retry (trust 10)', out4.bankTrust === 10, `trust=${out4.bankTrust}`);
}

// 13. Exploit pass: no borrow/repay or default/buyback cycle mints gold
{
  const s = createFreshGameState();
  const world = (st: GameState) => st.gold + st.palaceOfPeople.gold + st.peoplesBank.gold;
  const w0 = world(s);
  const t1 = executeTakeLoan(s, { principal, termMonths: 3, collateralCubeIds: collIds });
  check('cycle: take succeeds', t1.success);
  check('cycle: world conserved at take', world(t1.state) === w0);
  const rich = { ...t1.state, gold: t1.state.gold + 10000 };
  const r1 = executeRepayLoanFull(rich);
  check('cycle: early full repay succeeds', r1.success);
  check('cycle: palace ends exactly whole (a qard hasan yields nothing)', r1.state.palaceOfPeople.gold === s.palaceOfPeople.gold, `palace=${r1.state.palaceOfPeople.gold}`);
  check('cycle: debtor repaid exactly the principal over the cycle', (t1.state.gold + 10000) - r1.state.gold === principal, `net=${(t1.state.gold + 10000) - r1.state.gold}`);
  // Default then buy back every sold cube: still pure transfers.
  let cur = executeTakeLoan(s, { principal, termMonths: 3, collateralCubeIds: collIds }).state;
  let sl = slice(cur, { gold: 0 });
  let out = sl as any;
  for (let m = 0; m < 3; m++) {
    out = processBankMonth({ ...sl, cubes: out.cubes ?? sl.cubes, gold: 0, palaceOfPeople: out.palaceOfPeople ?? sl.palaceOfPeople, bankTrust: out.bankTrust ?? sl.bankTrust, bankLoans: out.bankLoans ?? sl.bankLoans, peoplesBank: out.peoplesBank ?? sl.peoplesBank, totalMonths: m + 1 });
    sl = { ...sl, cubes: out.cubes, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank };
  }
  let st: GameState = { ...cur, cubes: out.cubes, bankLoans: out.bankLoans, peoplesBank: out.peoplesBank, palaceOfPeople: out.palaceOfPeople, bankTrust: out.bankTrust, gold: out.gold + 100000, totalMonths: 3 } as GameState;
  const wBefore = world(st);
  // Genesis note (world-placement adoption, 2026-12-06): cube 118 is no
  // longer empty collateral land — the Diamond & Designs Store stands on
  // it at genesis (relocated there by fix round 2's property audit), and
  // isEligibleCollateralCube rightly requires an
  // empty cube (the crown landmark must never be pledgeable). collIds
  // therefore holds 5 cubes, not 6, and the buyback loop below runs one
  // fewer iteration; the count check pins that the loop still covered
  // EVERY defaulted cube.
  const bankOwnedIds = collIds.filter((id) => st.cubes[id].owner === 'bank');
  // Current law sells only as much pledged land as the debt needs;
  // the rest is released, never confiscated.
  check(
    'cycle: sale stopped at the debt, unsold pledge released',
    bankOwnedIds.length >= 1 &&
      collIds.filter((id) => !bankOwnedIds.includes(id))
        .every((id) => st.cubes[id].owner === 'player' && st.cubes[id].collateralLoanId == null),
    `bankOwned=${bankOwnedIds.length} collIds=${collIds.length}`
  );
  for (const cid of bankOwnedIds) {
    const bb = executeBuybackCube(st, cid);
    check('cycle: buyback succeeds', bb.success, bb.errorAr ?? '');
    st = bb.state;
  }
  check('cycle: world conserved across default + full buyback', world(st) === wBefore, `${world(st)} vs ${wBefore}`);
}

// 14. Vocabulary truth gate: the retired facility's naming is gone from the surface
{
  const files = [
    '../src/game/bank.ts',
    '../src/game/gameState.ts',
    '../src/game/save.ts',
    '../src/game/monthlyProcessor.ts',
    '../src/game/advisor.ts',
    '../src/game/types.ts',
    '../src/components/BankOverlay.tsx',
    '../src/components/AdvisorOverlay.tsx',
    '../src/components/Inspector.tsx',
    '../src/components/AwayReport.tsx',
  ];
  for (const f of files) {
    const text = readFileSync(new URL(f, import.meta.url), 'utf8');
    const base = f.split('/').pop();
    check(`truth: no retired «شرعي» facility naming in ${base}`, !text.replaceAll('مش شرعية دقيقة', '').includes('شرعي'));
    check(`truth: no «فائدة» in ${base}`, !text.includes('فائدة'));
    check(`truth: no «ائتمان» naming in ${base}`, !text.includes('ائتمان'));
    check(`truth: no "interest" in ${base}`, !/interest\b/i.test(text));
  }
  const bankSrc = readFileSync(new URL('../src/game/bank.ts', import.meta.url), 'utf8');
  check('truth: the facility is named qard hasan in code', bankSrc.includes('قرض حسن') && bankSrc.includes('QARD HASAN'));
}

console.log(`\n==== BANK RESULT: ${pass} passed, ${fail} failed ====`);
