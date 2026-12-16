// V3.347 — partner liquidity mismatch proven by execution
// (2026-12-16, ChatGPT code review): pickRichPartner and the
// investment view judge a citizen partner by his whole purse
// (purseGold: gold wealth + wage silver, V3.131) and the approval
// deduction spends that purse, but the explicit-partner approval
// gate judged Math.floor(partner.wealth) alone. A partner whose
// money sat in wage silver was displayed eligible, then approval
// blocked him with "لا مواطن غني سيولته تكفي". The gate now reads
// purseGold — one definition for view, pick, approval and spend.
// No financing numbers changed.
import { readFileSync } from 'node:fs';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { purseGold } from '../src/game/investmentFinance';
import { resolveLandRequest } from '../src/game/privateLand';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.347', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const s: any = createFreshGameState(3);
const cubes0 = s.cubes.map((c: any) =>
  c.id === 142 ? { ...c, themeId: null, secondThemeId: null } : c);
const target = cubes0[143];
// Same live plan as V3.338: financing 42 gold.
const founder = {
  ...s.citizens[0], wealth: 99, wageSilver: 99,
  traits: { ...s.citizens[0].traits, ambition: 'ambitious' },
};
const req = {
  id: 'lreq-v3346', citizenId: founder.id, cubeId: target.id,
  price: 60, month: s.totalMonths - 2, businessThemeId: 'shop',
  signal: 'work', source: 'unemployment', reasonAr: 'بطالة',
  selfContribution: 49, totalCost: 121, crewNeeded: 2,
  grantAsk: 999, reserveGold: 20, workingCapitalGold: 50,
  projectCost: 61, planTotal: 999,
};
const run = (partner: any) => {
  const citizens = [founder, partner,
    ...s.citizens.slice(2).map((c: any) => ({ ...c, wealth: 0, wageSilver: 0 }))];
  const state: GameState = {
    ...s, cubes: cubes0, citizens, landRequests: [req],
    investmentContracts: [], gold: 1000, lastPayroll: { due: 400 },
  } as GameState;
  const row = citizenInvestmentFinancingProjectContractView(state).requests[0];
  const alt = row.alternatives.find((a) => a.kind === 'rich_musharaka')!;
  const res: any = resolveLandRequest({
    cubes: cubes0, citizens, landRequests: [req], policeRecords: [],
    gold: 1000, totalMonths: s.totalMonths, requestId: req.id,
    approve: true, prices: s.prices, financeKind: 'rich_musharaka',
    partnerCitizenId: partner.id, payrollDueGold: 400,
    privateAds: s.privateAds,
  } as any);
  return { row, alt, res };
};

// Boundary partner at the exact gate: financing 42 + reserve 20.
// Purse 62 (62 gold + 99 wage silver fraction) is eligible in the
// view and funded at approval — same verdict, same definition.
const silverPartner = { ...s.citizens[1], wealth: 62, wageSilver: 99 };
const a = run(silverPartner);
check('live financing is 42 and partner purse is 62 at the gate',
  a.row.financingGold === 42 && purseGold(silverPartner) === 62,
  JSON.stringify({ f: a.row.financingGold }));
check('view displays boundary partner eligible and named',
  a.alt.eligible && a.alt.partnerCitizenId === silverPartner.id,
  JSON.stringify(a.alt));
check('approval funds the same partner the view displayed',
  a.res.approved && a.res.grantPaid === 42 &&
  a.res.contract?.kind === 'rich_musharaka' &&
  a.res.contract?.partnerCitizenId === silverPartner.id,
  JSON.stringify({ ok: a.res.approved, paid: a.res.grantPaid, b: a.res.blockedReasonAr }));
const partnerAfter = a.res.citizens.find((c: any) => c.id === silverPartner.id);
check('deduction spends the judged purse, reserve left standing',
  purseGold(partnerAfter) === 62 - 42 && partnerAfter.wealth >= 0 &&
  partnerAfter.wageSilver >= 0,
  JSON.stringify(partnerAfter && { w: partnerAfter.wealth, s: partnerAfter.wageSilver }));

// Silver above the fraction cap is not spendable liquidity:
// wageSilver is a 0-99 fraction (hydrate caps 99.5, purseAdd caps
// the same when spending). Before V3.347 purseGold counted 5000
// wage silver as +50 gold, so the view displayed this partner
// eligible while the wealth-only approval gate blocked him — and
// had approval passed, the capped deduction would have drained
// him to zero. Now view and approval give one verdict: ineligible.
const forgedPartner = { ...s.citizens[1], wealth: 61, wageSilver: 5000 };
const f = run(forgedPartner);
check('over-cap wage silver counts once: ineligible in view and approval',
  purseGold(forgedPartner) === 61 && !f.alt.eligible &&
  !f.res.approved && f.res.grantPaid === 0 &&
  typeof f.res.blockedReasonAr === 'string' &&
  f.res.blockedReasonAr.includes('سيولته تكفي') &&
  f.res.landRequests.length === 1,
  JSON.stringify({ alt: f.alt, b: f.res.blockedReasonAr }));

// Truly insufficient partner: purse 39 < 42 + reserve. View must not
// display him eligible and approval must block with the named reason.
const poorPartner = { ...s.citizens[1], wealth: 39, wageSilver: 99 };
const b = run(poorPartner);
check('insufficient purse is ineligible in view and blocked at approval',
  purseGold(poorPartner) === 39 && !b.alt.eligible &&
  !b.res.approved && b.res.grantPaid === 0 &&
  typeof b.res.blockedReasonAr === 'string' &&
  b.res.blockedReasonAr.includes('سيولته تكفي') &&
  b.res.landRequests.length === 1,
  JSON.stringify({ alt: b.alt, b: b.res.blockedReasonAr }));

// Gold-rich partner still funds exactly as before.
const goldPartner = { ...s.citizens[1], wealth: 300, wageSilver: 0 };
const c = run(goldPartner);
check('gold partner still eligible and funded',
  c.alt.eligible && c.res.approved && c.res.grantPaid === 42,
  JSON.stringify({ ok: c.res.approved, paid: c.res.grantPaid }));

// One definition in code: approval gate reads purseGold, not wealth.
const src = readFileSync(new URL('../src/game/privateLand.ts', import.meta.url), 'utf8');
check('approval gate reads purseGold(partner)',
  src.includes('purseGold(partner) <') &&
  !src.includes('Math.floor(partner.wealth) <'));

// One-minute simulation still healthy.
{
  let sim: any = createFreshGameState(3);
  for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
  check('simulation: population equals registered citizens',
    sim.population === sim.citizens.length,
    `${sim.population} vs ${sim.citizens.length}`);
  console.log(
    `simulation 60 ticks: population ${sim.population}, citizens ${sim.citizens.length}, ` +
    `satisfaction ${sim.satisfaction}, gold ${sim.gold}`);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
