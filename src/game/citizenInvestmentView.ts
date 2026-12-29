// V3.338 — citizen investment financing/project/contract honesty.
//
// One live view over the same requests, private plots and contracts
// the advisor/inspector show and resolveLandRequest /
// processPrivateConstruction / settleInvestmentContractsMonth move.
// A request card's stored ask goes stale the moment wealth or prices
// move, so every request row recomputes the plan exactly as approval
// does (founder purse incl. wage silver, live prices, reserve held
// from his own money, 65% of land+project after that reserve) and
// the financing alternatives read the same treasury wage-cover cap
// and founder gates approval enforces — a button is never enabled
// for a form the engine would only block after the press. Working
// capital is still not prefunded, a partnership share is still
// amount / whole plan total (reserve + working capital included),
// settlement still reads the founder's gold wealth above reserve
// (his wage-silver purse is not read there), and no number changes.
import {
  computeFinancingAlternatives,
  investmentContractView,
  investmentFundingView,
  purseGold,
  wageBillProtectionByCitizen,
  type FinancingAlternative,
} from './investmentFinance';
import {
  LAND_DENIAL_COOLDOWN_MONTHS,
  LAND_REQUEST_EXPIRY_MONTHS,
  PRIVATE_BUILD_MAX_RETRIES,
  computeInvestmentPlan,
  countPrivatePlots,
  getPrivatePlotCap,
  grantCapGold,
  isPrivateFrontierCube,
  themeFitsTerrain,
} from './privateLand';
import { getCubePurchasePrice } from './production';
import { formatGoldAmountAr, formatSilverAr, roundToCopperStep } from './silver';
import { STRINGS } from './strings';
import {
  contractsCountAr,
  countedVerbAr,
  contractsObjectCountAr,
  landsCountAr,
  landsObjectCountAr,
  monthsCountAr,
  partnersCountAr,
  plotsCountAr,
  plotsObjectCountAr,
  projectsCountAr,
  requestsCountAr,
  workersCountAr,
} from './countNounAr';
import type { GameState, InvestmentContract, LandRequest } from './types';

const clean = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

/** V3.1516: treasury silver purse beside whole gold, forged
 *  clamped under one gold like every silver remainder. */
const treasuryTextAr = (gold: unknown, silver: unknown): string =>
  formatSilverAr(
    clean(gold) * 100 +
      // V3.1522: treasury purse settles in half-silver steps.
      Math.min(
        99.5,
        roundToCopperStep(
          typeof silver === 'number' && Number.isFinite(silver)
            ? Math.max(0, silver)
            : 0
        )
      )
  );

/** V3.838: request-card plan facts as separate short visual lines —
 *  joining land/project/working/reserve/purse/financing/treasury
 *  reached ~17 words in one line (احمد law 2026-12-17). */
export function investmentRequestFactsLinesAr(input: {
  landPriceGold: number;
  projectCostGold: number;
  workingCapitalGold: number;
  reserveGold: number;
  purseGold: number;
  purseSilver?: number;
  financingGold: number;
  treasuryGold: number;
  treasurySilver?: number;
}): string[] {
  return [
    `الأرض ${clean(input.landPriceGold)} ذهب`,
    `المشروع ${clean(input.projectCostGold)} ذهب`,
    `مال تشغيل ${clean(input.workingCapitalGold)} ذهب`,
    `احتياطي ${clean(input.reserveGold)} ذهب`,
    // V3.1546: founder purse silver named beside his gold.
    `معاه ${treasuryTextAr(input.purseGold, input.purseSilver)}`,
    `ينقصه تمويل ${clean(input.financingGold)} ذهب`,
    // V3.1013: the numbers above list working capital and
    // reserve beside the financing gap — declare beside them
    // that financing covers only the land+project deficit.
    'التمويل لعجز الأرض والمشروع بس',
    'الاحتياطي ومال التشغيل مش مموّلين',
    `الخزينة ${treasuryTextAr(input.treasuryGold, input.treasurySilver)}`,
  ];
}

/** V3.838: founder finance facts, one per short visual line. */
export function investmentRequestFinanceLinesAr(input: {
  liquidityGold: number;
  netWorthGold: number;
  outstandingGold: number;
}): string[] {
  // V3.1604: liquidity/net worth carry purse silver — name
  // gold and silver, never floored whole gold alone.
  return [
    `معاه الآن ${formatGoldAmountAr(input.liquidityGold)}`,
    `كل ما يملكه ${formatGoldAmountAr(input.netWorthGold)}`,
    clean(input.outstandingGold) > 0
      ? `عليه تمويل ${formatGoldAmountAr(input.outstandingGold)}`
      : 'لا دين تمويل عليه',
  ];
}

/** V3.838: inspector request purse/plan/crew facts, one per line. */
export function investmentRequestInspectorLinesAr(input: {
  purseGold: number;
  purseSilver?: number;
  landPriceGold: number;
  projectCostGold: number;
  crewNeeded: number;
}): string[] {
  const land = clean(input.landPriceGold);
  const project = clean(input.projectCostGold);
  return [
    `معاه دلوقتي ${treasuryTextAr(input.purseGold, input.purseSilver)}`,
    `الأرض والمشروع ${land + project} ذهب`,
    `الأرض ${land} ذهب + المشروع ${project} ذهب`,
    // V3.1664: crew count names its workers, like the gold
    // lines above name «ذهب».
    `الطاقم ${workersCountAr(clean(input.crewNeeded))}`,
  ];
}

/** V3.1479: qard-only blockers for the inspector approve button.
 * Founder blockers already render in the request lines, so only
 * the treasury / treasury-cap reasons are returned here. */
export function landRequestQardBlockedLinesAr(input: {
  financingGold: number;
  approvalBlockersAr: readonly string[];
  qard: { eligible: boolean; blockedAr: string } | null;
}): string[] {
  if (clean(input.financingGold) <= 0 || !input.qard || input.qard.eligible) {
    return [];
  }
  let rest = input.qard.blockedAr;
  for (const blocker of input.approvalBlockersAr) {
    rest = rest.replace(blocker, '');
  }
  return rest
    .split('؛')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export interface CitizenInvestmentRequestView {
  requestId: string;
  founderNameAr: string;
  themeNameAr: string;
  landPriceGold: number;
  projectCostGold: number;
  reserveGold: number;
  workingCapitalGold: number;
  planTotalGold: number;
  /** Founder's whole purse now (gold + wage silver), live. */
  purseGold: number;
  /** V3.1546: wage-silver remainder beside purseGold (0-99.5). */
  purseSilver: number;
  selfForAssetGold: number;
  requiredSelfForAssetGold: number;
  /** Financing approval would actually move now (live recompute). */
  financingGold: number;
  storedFinancingGold: number;
  financingChanged: boolean;
  reserveShortfallGold: number;
  selfShortfallGold: number;
  treasuryCapGold: number;
  requestAgeMonths: number;
  requestMonthsLeft: number;
  approvalBlockersAr: string[];
  alternatives: FinancingAlternative[];
  fundingLineAr: string;
  fundingLinesAr: string[];
  lineAr: string;
  linesAr: string[];
}

export interface CitizenInvestmentContractRow {
  contractId: string;
  founderNameAr: string;
  themeNameAr: string;
  partnerNamesAr: string[];
  ageMonths: number;
  status: InvestmentContract['status'];
  paidGold: number;
  outstandingGold: number;
  deferredMonths: number;
  lineAr: string;
  linesAr: string[];
}

export interface CitizenInvestmentFinancingProjectContractView {
  titleAr: string;
  pendingRequests: number;
  waitingBuildProjects: number;
  builtPrivateProjects: number;
  privatePlots: number;
  privatePlotCap: number;
  activeContracts: number;
  settledContracts: number;
  writtenOffContracts: number;
  activePaidGold: number;
  activeOutstandingGold: number;
  activeDeferredMonths: number;
  treasuryGold: number;
  payrollDueGold: number;
  treasuryCapGold: number;
  requests: CitizenInvestmentRequestView[];
  contracts: CitizenInvestmentContractRow[];
  linesAr: string[];
}

type InvestmentState = Pick<
  GameState,
  | 'citizens' | 'cubes' | 'landRequests' | 'investmentContracts'
  | 'gold' | 'treasurySilver' | 'totalMonths' | 'prices'
  | 'lastPayroll' | 'privateAds' | 'eternalRecord'
  | 'departureRecord'
>;

// V3.2263/V3.2264: a contract founder/partner or
// land-request applicant may die or leave the
// kingdom in-session while his contract/request
// stays (monthly settlement returns a contract
// as-is when the founder is absent and hydrate
// alone prunes it; visa/daily exits spread state
// without touching contracts or requests, and a
// request is pruned only at the monthly pass); the
// eternal and departure records retain his real
// name under the same id, so party names fall back
// living -> eternal -> departure (last well-formed
// entry each, mirroring V3.2261 dailyBond and
// V3.2262 conversation book) -> the existing honest
// fallback, with a status suffix so a bare name
// never implies the party is still here.
const recordedNameOf = (
  record: unknown, id: number
): string | null => {
  const entries = Array.isArray(record) ? record : [];
  for (let i = entries.length - 1; i >= 0; i--) {
    const rec = entries[i] as
      { citizenId?: unknown; name?: unknown } | null;
    if (rec && rec.citizenId === id &&
      typeof rec.name === 'string' && rec.name.trim()) {
      return rec.name;
    }
  }
  return null;
};
const partyNameOf = (
  state: InvestmentState, id: number, fallback: string
): string => {
  const living = state.citizens.find((c) => c.id === id)?.name;
  if (living) return living;
  const dead = recordedNameOf(state.eternalRecord, id);
  if (dead) return `${dead} · متوفى`;
  const departed = recordedNameOf(state.departureRecord, id);
  if (departed) return `${departed} · غادر المملكة`;
  return fallback;
};

function requestView(
  state: InvestmentState,
  req: LandRequest,
  treasuryCapGold: number
): CitizenInvestmentRequestView {
  const applicant = state.citizens.find((c) => c.id === req.citizenId);
  const cube = state.cubes[req.cubeId];
  const storedFinancingGold = clean(req.grantAsk);
  const livePlan = applicant && cube
    ? computeInvestmentPlan({
        citizen: applicant,
        landPrice: req.price,
        crownPlotPrice: getCubePurchasePrice(state.cubes, cube),
        themeId: req.businessThemeId,
        prices: state.prices,
      })
    : null;
  const landPriceGold = clean(req.price);
  const projectCostGold = livePlan
    ? livePlan.projectCost
    : clean(req.projectCost ?? Math.max(0, req.totalCost - req.price));
  const reserveGold = livePlan ? livePlan.reserveGold : clean(req.reserveGold);
  const workingCapitalGold = livePlan
    ? livePlan.workingCapitalGold
    : clean(req.workingCapitalGold);
  const planTotalGold = livePlan
    ? livePlan.planTotal
    : clean(req.planTotal) || landPriceGold + projectCostGold + reserveGold + workingCapitalGold;
  const financingGold = livePlan ? livePlan.grantAsk : storedFinancingGold;
  const purse = applicant ? purseGold(applicant) : clean(req.selfContribution);
  const purseSilver = applicant
    ? Math.min(99.5, roundToCopperStep(
        typeof applicant.wageSilver === 'number' &&
        Number.isFinite(applicant.wageSilver)
          ? Math.max(0, applicant.wageSilver)
          : 0))
    : 0;
  const selfForAssetGold = livePlan
    ? livePlan.selfForAssetGold
    : Math.max(0, purse - reserveGold);
  const requiredSelfForAssetGold = livePlan
    ? livePlan.requiredSelfForAssetGold
    : Math.ceil(0.65 * (landPriceGold + projectCostGold));
  const reserveShortfallGold = livePlan
    ? livePlan.reserveShortfallGold
    : Math.max(0, reserveGold - purse);
  const selfShortfallGold = Math.max(
    0, requiredSelfForAssetGold - selfForAssetGold
  );

  const approvalBlockersAr: string[] = [];
  if (!applicant || !cube) {
    approvalBlockersAr.push('المواطن أو الأرض مش موجودة؛ هيتلغي قبل التنفيذ');
  } else {
    if (reserveShortfallGold > 0) {
      approvalBlockersAr.push(
        `احتياطي ${reserveGold} ذهب من ماله؛ ينقصه ${reserveShortfallGold} ذهب`
      );
    }
    if (selfShortfallGold > 0) {
      approvalBlockersAr.push(
        `مساهمته ${formatGoldAmountAr(selfForAssetGold)} أقل من 65٪ (${formatGoldAmountAr(requiredSelfForAssetGold)})؛ ينقصه ${formatGoldAmountAr(selfShortfallGold)}`
      );
    }
    if (state.cubes.some(
      (c) => c.owner === 'player' && c.privateOwnerId === req.citizenId
    )) {
      approvalBlockersAr.push('عنده أرض خاصة؛ واحدة لكل مواطن');
    }
    if (countPrivatePlots(state.cubes) >= getPrivatePlotCap(state.cubes)) {
      approvalBlockersAr.push(
        `سقف الأراضي الخاصة ممتلئ: ${plotsCountAr(countPrivatePlots(state.cubes))} من ${plotsObjectCountAr(getPrivatePlotCap(state.cubes))}`
      );
    }
    const plotInvalid =
      !(cube.owner === 'player' || isPrivateFrontierCube(state.cubes, cube)) ||
      cube.privateOwnerId != null ||
      cube.collateralLoanId != null ||
      cube.themeId !== null ||
      cube.secondThemeId !== null ||
      !themeFitsTerrain(cube, req.businessThemeId);
    if (plotInvalid) {
      approvalBlockersAr.push('الأرض ما عادتش صالحة؛ هيتلغي قبل التنفيذ');
    }
  }

  const alternatives = financingGold > 0
    ? computeFinancingAlternatives({
        plan: {
          landPrice: landPriceGold,
          projectCost: projectCostGold,
          workingCapitalGold,
          reserveGold,
          planTotal: planTotalGold,
          selfContribution: purse,
          grantAsk: financingGold,
        },
        treasuryGold: state.gold,
        citizens: state.citizens,
        founderId: req.citizenId,
        reserveGold: livePlan?.partnerReserveGold ??
          req.partnerReserveGold ?? Math.ceil(reserveGold / 2),
        protectedByCitizen: wageBillProtectionByCitizen(state.privateAds),
        treasuryCapGold,
        approvalBlockersAr,
      })
    : [];
  const fundingView = investmentFundingView({
    landPrice: landPriceGold,
    projectCost: projectCostGold,
    workingCapitalGold,
    reserveGold,
    planTotal: planTotalGold,
    selfContribution: purse,
    grantAsk: financingGold,
  });
  const fundingLineAr = fundingView.lineAr;
  const requestAgeMonths = Math.max(
    0, Math.trunc(state.totalMonths) - Math.trunc(req.month)
  );
  const requestMonthsLeft = Math.max(
    0, LAND_REQUEST_EXPIRY_MONTHS - requestAgeMonths
  );
  const financingChanged = financingGold !== storedFinancingGold;
  const linesAr = [
    'التمويل يتحسب لحظة القبول بالأسعار الحية',
    `معاه ${treasuryTextAr(purse, purseSilver)}، بعد احتياطيه مساهمته ${formatGoldAmountAr(selfForAssetGold)}`,
    `المطلوب منه ${formatGoldAmountAr(requiredSelfForAssetGold)} (65٪)`,
    `التمويل المطلوب دلوقتي ${formatGoldAmountAr(financingGold)}`,
    // V3.1048: the amount above sits in these lines with no
    // scope — declare beside it deficit-only financing.
    'التمويل لعجز الأرض والمشروع بس',
    'الاحتياطي ومال التشغيل مش مموّلين',
    ...(financingChanged
      ? [`كان ${formatGoldAmountAr(storedFinancingGold)} وقت الطلب؛ القبول بالرقم الحي`]
      : []),
    `عمر الطلب ${monthsCountAr(requestAgeMonths)}، باقي ${monthsCountAr(requestMonthsLeft)}`,
    `يتلغي بعد ${monthsCountAr(LAND_REQUEST_EXPIRY_MONTHS)} من غير قرار`,
    ...(approvalBlockersAr.length > 0
      ? ['القبول واقف دلوقتي:', ...approvalBlockersAr]
      : []),
  ];
  return {
    requestId: req.id,
    founderNameAr: partyNameOf(state, req.citizenId, 'مواطن'),
    themeNameAr: STRINGS.themes[req.businessThemeId].name,
    landPriceGold,
    projectCostGold,
    reserveGold,
    workingCapitalGold,
    planTotalGold,
    purseGold: purse,
    purseSilver,
    selfForAssetGold,
    requiredSelfForAssetGold,
    financingGold,
    storedFinancingGold,
    financingChanged,
    reserveShortfallGold,
    selfShortfallGold,
    treasuryCapGold,
    requestAgeMonths,
    requestMonthsLeft,
    approvalBlockersAr,
    alternatives,
    fundingLineAr,
    fundingLinesAr: fundingView.linesAr,
    lineAr: linesAr.join('\n'),
    linesAr,
  };
}

function contractRow(
  state: InvestmentState,
  contract: InvestmentContract
): CitizenInvestmentContractRow {
  const cube = state.cubes[contract.cubeId];
  const themeId = cube?.themeId ?? cube?.privateIntendedTheme ?? null;
  const partnerIds = contract.partners && contract.partners.length > 1
    ? contract.partners.map((p) => p.citizenId)
    : contract.partnerCitizenId != null
      ? [contract.partnerCitizenId]
      : [];
  const partnerNamesAr = partnerIds.map(
    (id) => partyNameOf(state, id, 'شريك مش موجود دلوقتي')
  );
  const ageMonths = Math.max(
    0, Math.trunc(state.totalMonths) - contract.startMonth
  );
  const view = investmentContractView(contract);
  const partnerLinesAr = contract.kind === 'rich_musharaka'
    ? [`عدد الشركاء: ${partnersCountAr(partnerNamesAr.length)}`, ...partnerNamesAr]
    : [];
  return {
    contractId: contract.id,
    founderNameAr: partyNameOf(state, contract.founderId, 'مواطن'),
    themeNameAr: themeId ? STRINGS.themes[themeId].name : 'مشروع',
    partnerNamesAr,
    ageMonths,
    status: contract.status,
    paidGold: view.paidGold,
    outstandingGold: view.outstandingGold,
    deferredMonths: view.deferredMonths,
    lineAr: [...view.linesAr, ...partnerLinesAr, `عمر العقد ${monthsCountAr(ageMonths)}`].join('\n'),
    linesAr: [
      ...view.linesAr,
      // V3.817/V3.1059: syndicates have no partner cap — joining
      // names (or whole lines) reached 14+ words (احمد law
      // 2026-12-17), so each name and line stands alone.
      ...partnerLinesAr,
      `عمر العقد ${monthsCountAr(ageMonths)}`,
    ],
  };
}

export function citizenInvestmentFinancingProjectContractView(
  state: InvestmentState
): CitizenInvestmentFinancingProjectContractView {
  const treasuryGold = clean(state.gold);
  const payrollDueGold = clean(state.lastPayroll?.due);
  const treasuryCapGold = grantCapGold({ treasuryGold, payrollDueGold });
  const requests = state.landRequests.map((req) =>
    requestView(state, req, treasuryCapGold)
  );
  const contracts = (state.investmentContracts ?? []).map((contract) =>
    contractRow(state, contract)
  );
  const waitingBuildProjects = state.cubes.filter(
    (c) => typeof c.privateOwnerId === 'number' &&
      c.themeId === null && c.privateIntendedTheme != null
  ).length;
  const builtPrivateProjects = state.cubes.filter(
    (c) => typeof c.privateOwnerId === 'number' && c.themeId !== null
  ).length;
  const privatePlots = countPrivatePlots(state.cubes);
  const privatePlotCap = getPrivatePlotCap(state.cubes);
  const active = contracts.filter((c) => c.status === 'active');
  const activePaidGold = active.reduce((a, c) => a + c.paidGold, 0);
  const activeOutstandingGold = active.reduce(
    (a, c) => a + c.outstandingGold, 0
  );
  const activeDeferredMonths = active.reduce(
    (a, c) => a + c.deferredMonths, 0
  );
  const settledContracts = contracts.filter(
    (c) => c.status === 'settled'
  ).length;
  const writtenOffContracts = contracts.filter(
    (c) => c.status === 'written_off'
  ).length;

  const linesAr = [
    // V3.1664: summary counts name their unit, like the gold
    // lines below name «ذهب».
    `${countedVerbAr(requests.length, 'طلب معلق', 'طلبان معلقان', 'طلبات معلقة')} ${requestsCountAr(requests.length)}، ${countedVerbAr(waitingBuildProjects, 'مستني', 'مستنيان', 'مستنية')} بناء ${projectsCountAr(waitingBuildProjects)}`,
    `${countedVerbAr(builtPrivateProjects, 'مشروع مبني', 'مشروعان مبنيان', 'مشاريع مبنية')} ${projectsCountAr(builtPrivateProjects)}، ${countedVerbAr(active.length, 'عقد قائم', 'عقدان قائمان', 'عقود قائمة')} ${contractsCountAr(active.length)}`,
    `${countedVerbAr(privatePlots, 'أرض خاصة', 'أرضان خاصتان', 'أراضٍ خاصة')} ${landsCountAr(privatePlots)} من سقف ${landsObjectCountAr(privatePlotCap)}`,
    'المؤسس يدفع 65٪ على الأقل بعد احتياطيه',
    'التمويل يغطي عجز الأرض والمشروع بس',
    'الاحتياطي ما بيتموّلش، من مال المؤسس',
    'مال التشغيل مش مموّل مقدمًا؛ من المبيعات',
    `سقف صيغ الخزينة ${treasuryCapGold} ذهب`,
    `ربع فائض الخزينة ${treasuryTextAr(treasuryGold, state.treasurySilver)}`,
    `فوق رواتب ${payrollDueGold} ذهب لثلاثة أشهر`,
    'شراكة المواطنين من فائضهم؛ الخزينة صفر',
    'القبول يبيع الأرض ويحاول البناء فورًا',
    'لو ما اتبنتش، المحاولة شهريًا',
    `بعد ${PRIVATE_BUILD_MAX_RETRIES} محاولات فاشلة ترجع للتاج`,
    'محاولات، مش وعد بثلاثة أشهر كاملة',
    'أرض خاصة واحدة لكل مواطن',
    `الطلب يتلغي بعد ${monthsCountAr(LAND_REQUEST_EXPIRY_MONTHS)} بلا قرار`,
    `الرفض يوقف نفس المشروع ${monthsCountAr(LAND_DENIAL_COOLDOWN_MONTHS)}`,
    'القرض الحسن أصله بس',
    'الاستصناع أصل وهامش ثابت من العقد',
    'الشراكة حصة من صافي ربح الشهر',
    'من إجمالي الخطة شامل الاحتياطي ومال التشغيل',
    'شهر الخسارة صفر؛ مفيش عائد مضمون',
    'الدفع كل شهر من ذهب المؤسس الزايد',
    'فضة أجره مش بتتحسب في الدفع',
    'الشهر الضيّق يؤجّل بلا زيادة ولا غرامة',
    'القرض والاستصناع ما بيتمسحوش بالجدول',
    'الشراكة تتشطب بعد 36 شهر بلا دفع',
    'لو رجعت الأرض، الشراكة تتشطب فورًا',
    'الاستصناع يلغي هامشه؛ الأصل بس',
    'القرض الحسن أصله يفضل مستحقًا',
    `اتدفع ${activePaidGold} ذهب، الباقي ${activeOutstandingGold} ذهب`,
    `${countedVerbAr(activeDeferredMonths, 'تأجيل', 'تأجيلان', 'تأجيلات')} ${monthsCountAr(activeDeferredMonths)}، خلصت ${contractsObjectCountAr(settledContracts)}، ${countedVerbAr(writtenOffContracts, 'مشطوب', 'مشطوبان', 'مشطوبة')} ${contractsCountAr(writtenOffContracts)}`,
    'مش ضمان إن المشروع يتبني أو يربح',
    'الأرقام لحظة القبول، ممكن تتغير',
  ];

  return {
    titleAr: 'استثمار المواطن — تمويل ومشروع وعقد',
    pendingRequests: requests.length,
    waitingBuildProjects,
    builtPrivateProjects,
    privatePlots,
    privatePlotCap,
    activeContracts: active.length,
    settledContracts,
    writtenOffContracts,
    activePaidGold,
    activeOutstandingGold,
    activeDeferredMonths,
    treasuryGold,
    payrollDueGold,
    treasuryCapGold,
    requests,
    contracts,
    linesAr,
  };
}
