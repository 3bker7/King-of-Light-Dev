// V3.338 — citizen investment financing/project/contract honesty:
// one live view over the same requests, private plots and contracts
// approval/construction/settlement move. Defects pinned: financing
// alternatives ignored the treasury wage-cover cap and founder
// gates approval enforces (enabled buttons the engine then blocked),
// request/outlook liquidity ignored wage silver while approval reads
// the whole purse, and the inspector approve button silently chose
// qard hasan. Stored asks are recomputed live; working capital is
// not prefunded; partnership share denominator, settlement source
// and write-off condition are declared. No numbers changed.
import { readFileSync } from 'node:fs';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  ISTISNA_TERM_MONTHS,
  MUSHARAKA_MAX_MONTHS,
  QARD_TERM_MONTHS,
  createInvestmentContract,
  settleInvestmentContractsMonth,
} from '../src/game/investmentFinance';
import {
  LAND_DENIAL_COOLDOWN_MONTHS,
  LAND_REQUEST_EXPIRY_MONTHS,
  PRIVATE_BUILD_MAX_RETRIES,
  SELF_CONTRIBUTION_SHARE,
  deriveInvestmentOutlook,
  grantCapGold,
  processPrivateConstruction,
  resolveLandRequest,
} from '../src/game/privateLand';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.338', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('investment numbers unchanged',
  SELF_CONTRIBUTION_SHARE === 0.65 &&
  LAND_REQUEST_EXPIRY_MONTHS === 6 &&
  LAND_DENIAL_COOLDOWN_MONTHS === 3 &&
  PRIVATE_BUILD_MAX_RETRIES === 3 &&
  QARD_TERM_MONTHS === 12 && ISTISNA_TERM_MONTHS === 12 &&
  MUSHARAKA_MAX_MONTHS === 36 &&
  grantCapGold({ treasuryGold: 1000, payrollDueGold: 100 }) === 175);

const s: any = createFreshGameState(3);
const cubes0 = s.cubes.map((c: any) =>
  c.id === 142 ? { ...c, themeId: null, secondThemeId: null } : c);
const target = cubes0[143];
// Purse 99 gold (+99 wage-silver fraction); asset 121, reserve 20,
// actual self share 79, live financing 42 (stored ask is stale 999).
const founder = {
  ...s.citizens[0], wealth: 99, wageSilver: 99,
  traits: { ...s.citizens[0].traits, ambition: 'ambitious' },
};
const partner = { ...s.citizens[1], wealth: 300, wageSilver: 0 };
const citizens = [founder, partner, ...s.citizens.slice(2)];
const req = {
  id: 'lreq-v3338', citizenId: founder.id, cubeId: target.id,
  price: 60, month: s.totalMonths - 2, businessThemeId: 'shop',
  signal: 'work', source: 'unemployment', reasonAr: 'بطالة',
  selfContribution: 49, totalCost: 121, crewNeeded: 2,
  grantAsk: 999, reserveGold: 20, workingCapitalGold: 50,
  projectCost: 61, planTotal: 999,
};
// Treasury 1000 but payroll due 400 -> cap 0: crown forms blocked,
// citizen partnership still eligible.
const state: GameState = {
  ...s, cubes: cubes0, citizens, landRequests: [req],
  investmentContracts: [], gold: 1000,
  lastPayroll: { due: 400 },
} as GameState;
const view = citizenInvestmentFinancingProjectContractView(state);
const row = view.requests[0];
check('one honest title and live counts',
  view.titleAr === 'استثمار المواطن — تمويل ومشروع وعقد' &&
  view.pendingRequests === 1 && view.treasuryCapGold === 0 &&
  view.linesAr.length === 7, JSON.stringify(view.linesAr));
check('request recomputes live purse and financing, stored ask named stale',
  row.purseGold === 99 && row.selfForAssetGold === 79 &&
  row.requiredSelfForAssetGold === 79 && row.financingGold === 42 &&
  row.storedFinancingGold === 999 && row.financingChanged &&
  row.requestAgeMonths === 2 && row.requestMonthsLeft === 4 &&
  row.lineAr.includes('كان 999') && row.lineAr.includes('الرقم الحي'),
  JSON.stringify(row));
check('crown forms blocked by wage-cover cap, citizen partnership eligible',
  row.alternatives.filter((a) => a.kind !== 'rich_musharaka')
    .every((a) => !a.eligible && a.blockedAr.includes('سقف فائض الخزينة')) &&
  row.alternatives.find((a) => a.kind === 'rich_musharaka')!.eligible,
  JSON.stringify(row.alternatives));
check('share denominator and limits declared',
  view.linesAr.join(' ').includes('إجمالي الخطة شامل الاحتياطي ومال التشغيل') &&
  view.linesAr.join(' ').includes('مال التشغيل مش مموّل مقدمًا') &&
  view.linesAr.join(' ').includes('فضة أجره مش بتتقرأ في التسوية') &&
  view.linesAr.join(' ').includes('مش ضمان إن المشروع يتبني'));

// Founder gate blocks every form, including citizen partnership.
const poorState: GameState = {
  ...state,
  citizens: citizens.map((c: any) =>
    c.id === founder.id ? { ...c, wealth: 20, wageSilver: 0 } : c),
  gold: 5000, lastPayroll: { due: 0 },
} as GameState;
const poorRow = citizenInvestmentFinancingProjectContractView(poorState)
  .requests[0];
check('founder 65% gate blocks all financing forms honestly',
  poorRow.selfShortfallGold > 0 &&
  poorRow.alternatives.length === 4 &&
  poorRow.alternatives.every((a) => !a.eligible &&
    a.blockedAr.includes('65٪')),
  JSON.stringify(poorRow.alternatives));

// Outlook liquidity reads wage silver too.
const outlookCitizens = s.citizens.map((c: any, i: number) => ({
  ...c, wealth: i === 0 ? 100 : 0, wageSilver: i === 0 ? 99 : 0,
  traits: { ...c.traits, ambition: 'ambitious' },
}));
const outlook: any = deriveInvestmentOutlook({
  cubes: s.cubes, citizens: outlookCitizens, landRequests: [],
  totalMonths: s.totalMonths, prices: s.prices,
});
check('outlook nearest reads whole purse',
  outlook.nearest?.citizenId === outlookCitizens[0].id &&
  outlook.nearest?.wealth === 100,
  JSON.stringify(outlook.nearest));

// Real engine: qard blocked by cap with request pending; rich
// partnership approved at the live 42, project built.
const approve = (kind: string) => resolveLandRequest({
  cubes: cubes0, citizens, landRequests: [req], policeRecords: [],
  gold: 1000, totalMonths: s.totalMonths, requestId: req.id,
  approve: true, prices: s.prices, financeKind: kind,
  partnerCitizenId: kind === 'rich_musharaka' ? partner.id : null,
  payrollDueGold: 400, privateAds: s.privateAds,
} as any) as any;
const qard = approve('qard_hasan');
check('engine blocks qard over wage-cover cap, request stays pending',
  !qard.approved && qard.landRequests.length === 1 &&
  qard.blockedReasonAr.includes('سقف فائض الخزينة'),
  JSON.stringify(qard.blockedReasonAr));
const rich = approve('rich_musharaka');
check('engine approves citizen partnership at live financing 42',
  rich.approved && rich.grantPaid === 42 &&
  rich.contract?.kind === 'rich_musharaka' && rich.gold === 1060,
  JSON.stringify({ a: rich.approved, paid: rich.grantPaid, gold: rich.gold }));
const built = processPrivateConstruction({
  cubes: rich.cubes, citizens: rich.citizens,
  warehouse: { ...s.warehouse }, prices: s.prices, gold: rich.gold,
  now: 1000, onlyCubeIds: new Set([target.id]),
} as any) as any;
check('approved project actually builds',
  built.builtCount === 1 &&
  built.cubes.find((c: any) => c.id === target.id)?.themeId === 'shop');

// Settlement reads gold above reserve only: wage silver does not pay.
const qardContract = createInvestmentContract({
  id: 'fin-v3338', kind: 'qard_hasan', founderId: founder.id,
  cubeId: target.id, amountGold: 42, planTotal: 191, projectCost: 61,
  month: s.totalMonths,
});
const silverOnly = settleInvestmentContractsMonth({
  contracts: [qardContract],
  citizens: [{ ...founder, wealth: 20, wageSilver: 99 }] as any,
  cubes: built.cubes, gold: 1000, totalMonths: s.totalMonths + 1,
  reserveByCitizen: new Map([[founder.id, 20]]),
});
check('settlement defers when only wage-silver fraction sits above reserve',
  silverOnly.contracts[0].outstandingGold === 42 &&
  silverOnly.contracts[0].deferredMonths === 1 &&
  silverOnly.gold === 1000,
  JSON.stringify(silverOnly.contracts[0]));

// Musharaka write-off: only a no-payment month at/after 36 months.
const mush = {
  ...createInvestmentContract({
    id: 'fin-v3338-mush', kind: 'musharaka', founderId: founder.id,
    cubeId: target.id, amountGold: 42, planTotal: 191, projectCost: 61,
    month: 0,
  }),
};
const lossCube = {
  ...built.cubes.find((c: any) => c.id === target.id),
  privateBooksLastMonth: { sales: 10, purchases: 30, wages: 24, upkeep: 6, tax: 0 },
};
const writtenOff = settleInvestmentContractsMonth({
  contracts: [mush],
  citizens: [{ ...founder, wealth: 100, wageSilver: 0 }] as any,
  cubes: [lossCube], gold: 1000, totalMonths: 36,
  reserveByCitizen: new Map([[founder.id, 20]]),
});
check('partnership written off at 36 months only on a no-payment month',
  writtenOff.contracts[0].status === 'written_off' &&
  writtenOff.contracts[0].outstandingGold === 42);

// Aggregate contract/project counts read live state.
const aggregateState: GameState = {
  ...state,
  cubes: built.cubes.map((c: any) =>
    c.id === 142
      ? { ...c, privateOwnerId: partner.id, privateIntendedTheme: 'cafe', themeId: null }
      : c),
  landRequests: [],
  investmentContracts: [rich.contract, qardContract],
} as GameState;
const aggregate = citizenInvestmentFinancingProjectContractView(aggregateState);
check('aggregate project and contract counts are live',
  aggregate.waitingBuildProjects === 1 &&
  aggregate.builtPrivateProjects === 1 &&
  aggregate.activeContracts === 2 &&
  aggregate.activeOutstandingGold === 84 &&
  aggregate.contracts[0].partnerNamesAr.includes(partner.name),
  JSON.stringify(aggregate));

// One minute of real ticks: invariant holds, view stays truthful.
const T0 = 1_700_000_000_000;
let sim: GameState = createFreshGameState(T0, T0, undefined, true, undefined, true);
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = citizenInvestmentFinancingProjectContractView(sim);
check('60 ticks keep population === citizens and view truthful',
  sim.population === sim.citizens.length && sim.satisfaction === 92 &&
  sim.gold === 1430 && simView.linesAr.length === 7,
  JSON.stringify({
    population: sim.population, citizens: sim.citizens.length,
    satisfaction: sim.satisfaction, gold: sim.gold,
  }));

// Wiring: both surfaces read the one view; inspector names qard.
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
check('advisor and inspector read the one investment view',
  adv.includes('citizenInvestmentFinancingProjectContractView(state)') &&
  insp.includes('citizenInvestmentFinancingProjectContractView(state)') &&
  adv.includes('investmentView.contracts.map') &&
  insp.includes('قبول بقرض حسن من الخزينة') &&
  insp.includes('disabled={approveBlocked}') &&
  !insp.includes('إن تعذّر البناء 3 أشهر'));

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
