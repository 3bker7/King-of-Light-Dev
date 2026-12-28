// V3.500 — dead-project investment contract settlement.
// ChatGPT risk, proven: after failed construction returns the plot
// to the crown (privateOwnerId null), a musharaka contract could
// never earn again yet stayed active/deferring for 36 months, and
// istisna kept collecting its margin for a project never built.
// Law: partnership on a dead project writes off at once (capital
// bears the loss); istisna margin cancels, principal still owed;
// qard principal (cash actually received) still collects. A cube
// absent from the list is unknown, never proof of death. Wage
// silver is a 0-99 fraction and eligibility floors the purse, so
// no whole gold hides from settlement.
import {
  createInvestmentContract,
  purseGold,
  settleInvestmentContractsMonth,
} from '../src/game/investmentFinance';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped >=V3.500', Number(GAME_VERSION.replace('V3.', '')) >= 500, GAME_VERSION);

const founder: any = { id: 1, name: 'مؤسس', wealth: 100, wageSilver: 99 };
const partner: any = { id: 2, name: 'شريك', wealth: 300, wageSilver: 0 };
const deadCube: any = {
  id: 7, privateOwnerId: null, themeId: null,
  privateBooksLastMonth: { sales: 100, purchases: 0, wages: 0, upkeep: 0, tax: 0 },
};
const liveCube: any = { ...deadCube, privateOwnerId: 1, themeId: 'shop' };
const settle = (contract: any, cubes: any[], citizens = [founder, partner]) =>
  settleInvestmentContractsMonth({
    contracts: [contract], citizens, cubes, gold: 1000,
    totalMonths: 11, reserveByCitizen: new Map([[1, 20]]),
  });

// Musharaka (treasury) on reverted plot: written off now, no deferral.
const mush = createInvestmentContract({
  id: 'fin-mush', kind: 'musharaka', founderId: 1, cubeId: 7,
  amountGold: 42, planTotal: 191, projectCost: 61, month: 10,
});
const mushRes = settle(mush, [deadCube]);
check('treasury musharaka on dead project writes off at once',
  mushRes.contracts[0].status === 'written_off' &&
  mushRes.contracts[0].deferredMonths === 0 &&
  mushRes.gold === 1000 && mushRes.citizens[0].wealth === 100,
  JSON.stringify(mushRes.contracts[0]));

// Rich musharaka on reverted plot: same, partner bears loss, no pay.
const rich = createInvestmentContract({
  id: 'fin-rich', kind: 'rich_musharaka', founderId: 1,
  partnerCitizenId: 2, cubeId: 7, amountGold: 42, planTotal: 191,
  projectCost: 61, month: 10,
});
const richRes = settle(rich, [deadCube]);
check('rich musharaka on dead project writes off, partner unpaid',
  richRes.contracts[0].status === 'written_off' &&
  richRes.citizens[1].wealth === 300,
  JSON.stringify(richRes.contracts[0]));

// Live project musharaka still distributes real profit (control).
const liveRes = settle(mush, [liveCube]);
check('live musharaka still pays profit share',
  liveRes.contracts[0].status === 'active' &&
  liveRes.contracts[0].paidGold > 0 && liveRes.gold > 1000,
  JSON.stringify(liveRes.contracts[0]));

// Cube absent from list: unknown, contract untouched (control).
const absentRes = settle(mush, []);
check('absent cube is unknown, musharaka not written off',
  absentRes.contracts[0].status === 'active',
  JSON.stringify(absentRes.contracts[0]));

// Istisna on dead project: margin cancels, principal installment pays.
const ist = createInvestmentContract({
  id: 'fin-ist', kind: 'istisna', founderId: 1, cubeId: 7,
  amountGold: 42, planTotal: 191, projectCost: 61, month: 10,
});
check('istisna margin exists before death', ist.marginGold > 0 &&
  ist.outstandingGold === 42 + ist.marginGold);
const istRes = settle(ist, [deadCube]);
check('dead istisna cancels margin, collects principal only',
  istRes.contracts[0].outstandingGold ===
    42 - istRes.contracts[0].paidGold &&
  istRes.contracts[0].paidGold > 0 &&
  istRes.gold === 1000 + istRes.contracts[0].paidGold,
  JSON.stringify(istRes.contracts[0]));

// Istisna already paid past principal: settles, no margin collected.
const istPaid = { ...ist, paidGold: 42, outstandingGold: ist.marginGold };
const istPaidRes = settle(istPaid, [deadCube]);
check('dead istisna paid to principal settles with zero collection',
  istPaidRes.contracts[0].status === 'settled' &&
  istPaidRes.contracts[0].outstandingGold === 0 &&
  istPaidRes.gold === 1000,
  JSON.stringify(istPaidRes.contracts[0]));

// Qard on dead project: cash was received, principal still collects.
const qard = createInvestmentContract({
  id: 'fin-qard', kind: 'qard_hasan', founderId: 1, cubeId: 7,
  amountGold: 42, planTotal: 191, projectCost: 61, month: 10,
});
const qardRes = settle(qard, [deadCube]);
check('dead qard still collects principal installment',
  qardRes.contracts[0].status === 'active' &&
  qardRes.contracts[0].paidGold === 4 && qardRes.gold === 1004,
  JSON.stringify(qardRes.contracts[0]));

// Wage silver: fraction only; eligibility purse floors it away.
check('wage silver hides no whole gold from settlement',
  purseGold({ wealth: 20, wageSilver: 99 }) === 20 &&
  purseGold({ wealth: 20, wageSilver: 0 }) === 20);

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
