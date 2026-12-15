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
import { STRINGS } from './strings';
import type { GameState, InvestmentContract, LandRequest } from './types';

const clean = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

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
  lineAr: string;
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
  | 'gold' | 'totalMonths' | 'prices' | 'lastPayroll' | 'privateAds'
>;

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
    approvalBlockersAr.push('المواطن أو الأرض مش موجودة دلوقتي — الطلب هيتلغي عند الفحص، ومفيش تمويل هيتحرك');
  } else {
    if (reserveShortfallGold > 0) {
      approvalBlockersAr.push(
        `احتياطي المؤسس ${reserveGold} ذهب لازم يكون من ماله وينقصه ${reserveShortfallGold} ذهب — التمويل ما بيموّلش الاحتياطي`
      );
    }
    if (selfShortfallGold > 0) {
      approvalBlockersAr.push(
        `مساهمة المؤسس الفعلية بعد احتياطيه ${selfForAssetGold} ذهب أقل من 65٪ من الأرض والمشروع (${requiredSelfForAssetGold} ذهب) وينقصه ${selfShortfallGold} ذهب`
      );
    }
    if (state.cubes.some(
      (c) => c.owner === 'player' && c.privateOwnerId === req.citizenId
    )) {
      approvalBlockersAr.push('المؤسس عنده أرض خاصة بالفعل — أرض خاصة واحدة لكل مواطن');
    }
    if (countPrivatePlots(state.cubes) >= getPrivatePlotCap(state.cubes)) {
      approvalBlockersAr.push(
        `سقف الأراضي الخاصة ممتلئ (${countPrivatePlots(state.cubes)}/${getPrivatePlotCap(state.cubes)})`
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
      approvalBlockersAr.push('الأرض المطلوبة ما عادتش صالحة للمشروع — الطلب هيتلغي عند القبول أو الفحص الشهري ومفيش تمويل هيتحرك');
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
  const fundingLineAr = investmentFundingView({
    landPrice: landPriceGold,
    projectCost: projectCostGold,
    workingCapitalGold,
    reserveGold,
    planTotal: planTotalGold,
    selfContribution: purse,
    grantAsk: financingGold,
  }).lineAr;
  const requestAgeMonths = Math.max(
    0, Math.trunc(state.totalMonths) - Math.trunc(req.month)
  );
  const requestMonthsLeft = Math.max(
    0, LAND_REQUEST_EXPIRY_MONTHS - requestAgeMonths
  );
  const financingChanged = financingGold !== storedFinancingGold;
  return {
    requestId: req.id,
    founderNameAr: applicant?.name ?? 'مواطن',
    themeNameAr: STRINGS.themes[req.businessThemeId].name,
    landPriceGold,
    projectCostGold,
    reserveGold,
    workingCapitalGold,
    planTotalGold,
    purseGold: purse,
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
    lineAr:
      `التمويل بيتحسب لحظة القبول من محفظة المؤسس كلها (ذهب وفضة أجر) والأسعار الحية: ` +
      `معاه ${purse} ذهب، مساهمته في الأرض والمشروع بعد احتياطيه ${selfForAssetGold} من ${requiredSelfForAssetGold} ذهب (65٪)، ` +
      `والتمويل المطلوب دلوقتي ${financingGold} ذهب` +
      (financingChanged
        ? ` (كان ${storedFinancingGold} ذهب وقت الطلب، والقبول بياخد الرقم الحي مش القديم)`
        : '') +
      ` · الطلب عمره ${requestAgeMonths} شهر وبيتلغي بعد ${LAND_REQUEST_EXPIRY_MONTHS} أشهر من غير قرار (باقي ${requestMonthsLeft})` +
      (approvalBlockersAr.length > 0
        ? ` · القبول واقف دلوقتي: ${approvalBlockersAr.join('؛ ')}`
        : ''),
  };
}

function contractRow(
  state: InvestmentState,
  contract: InvestmentContract
): CitizenInvestmentContractRow {
  const founder = state.citizens.find((c) => c.id === contract.founderId);
  const cube = state.cubes[contract.cubeId];
  const themeId = cube?.themeId ?? cube?.privateIntendedTheme ?? null;
  const partnerIds = contract.partners && contract.partners.length > 1
    ? contract.partners.map((p) => p.citizenId)
    : contract.partnerCitizenId != null
      ? [contract.partnerCitizenId]
      : [];
  const partnerNamesAr = partnerIds.map(
    (id) => state.citizens.find((c) => c.id === id)?.name ?? 'شريك مش موجود دلوقتي'
  );
  const ageMonths = Math.max(
    0, Math.trunc(state.totalMonths) - contract.startMonth
  );
  const view = investmentContractView(contract);
  const partnerAr = contract.kind === 'rich_musharaka'
    ? ` · الشركاء ${partnerNamesAr.length}: ${partnerNamesAr.join('، ')}`
    : '';
  return {
    contractId: contract.id,
    founderNameAr: founder?.name ?? 'مواطن',
    themeNameAr: themeId ? STRINGS.themes[themeId].name : 'مشروع',
    partnerNamesAr,
    ageMonths,
    status: contract.status,
    paidGold: view.paidGold,
    outstandingGold: view.outstandingGold,
    deferredMonths: view.deferredMonths,
    lineAr: `${view.lineAr}${partnerAr} · عمر العقد ${ageMonths} شهر`,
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
    `دلوقتي: طلبات استثمار معلقة ${requests.length}، مشاريع خاصة مستنية بناء ${waitingBuildProjects}، ` +
      `مشاريع خاصة مبنية ${builtPrivateProjects}، أراضٍ خاصة ${privatePlots} من سقف ${privatePlotCap}، ` +
      `وعقود قائمة ${active.length}.`,
    `التمويل: المؤسس يدفع 65٪ على الأقل من الأرض والمشروع بعد احتياطي من ماله، والتمويل بيغطي عجز الأرض والمشروع بس؛ ` +
      `الاحتياطي ما بيتموّلش ومال التشغيل مش مموّل مقدمًا وينتظر مبيعات كل شهر. ` +
      `صيغ الخزينة واقفة عند سقف ${treasuryCapGold} ذهب (ربع فائض الخزينة ${treasuryGold} فوق تغطية رواتب ${payrollDueGold} ذهب لثلاثة أشهر)، ` +
      `وشراكة المواطنين من فائضهم فوق احتياطيهم والخزينة تدفع صفر.`,
    `المشروع: القبول بيبيع الأرض للمؤسس وبيحاول البناء فورًا، ولو ما اتبنتش بيتحاول شهريًا؛ ` +
      `بعد ${PRIVATE_BUILD_MAX_RETRIES} محاولات فاشلة الأرض بترجع للتاج (محاولات، مش وعد بثلاثة أشهر كاملة). ` +
      `أرض خاصة واحدة لكل مواطن، والطلب بيتلغي بعد ${LAND_REQUEST_EXPIRY_MONTHS} أشهر من غير قرار، ` +
      `والرفض بيوقف طلب نفس المشروع ${LAND_DENIAL_COOLDOWN_MONTHS} أشهر.`,
    `العقد: القرض الحسن أصله بس، والاستصناع أصل وهامش بيع ثابت من يوم العقد، ` +
      `والشراكة حصة من صافي ربح الشهر الحقيقي محسوبة من إجمالي الخطة شامل الاحتياطي ومال التشغيل، وشهر الخسارة توزيعه صفر ومفيش عائد مضمون.`,
    `التسوية: شهرية من ذهب المؤسس فوق احتياطيه بس (فضة أجره مش بتتقرأ في التسوية)، ` +
      `والشهر الضيّق يؤجّل بلا زيادة ولا غرامة؛ القرض والاستصناع ما بيتمسحوش بانتهاء جدول الأقساط، ` +
      `والشراكة بتتشطب بس بعد 36 شهر في شهر مفيهوش دفع.`,
    `العقود القائمة: اتدفع منها ${activePaidGold} ذهب، الباقي أو رأس المال غير المسترد ${activeOutstandingGold} ذهب، ` +
      `وتأجيلاتها ${activeDeferredMonths} شهر؛ المتسوية ${settledContracts} والمشطوبة ${writtenOffContracts}.`,
    `حدود معلنة: قبول التمويل مش ضمان إن المشروع يتبني أو يشتغل أو يربح، ومال التشغيل بييجي من المبيعات شهر بشهر، ` +
      `والأرقام بتتحسب لحظة القبول فممكن تتغير عن رقم يوم الطلب.`,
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
