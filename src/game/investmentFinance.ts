// V3.75 — investment / rich / finance depth.
//
// The founder's deficit (plan total − his own stake, historically
// "grantAsk") is financed, not gifted. Four lawful forms, each with
// its cost and risk named for the king in the advisor:
//
//  - qard_hasan: benevolent loan from the treasury. Repayable is the
//    principal exactly — no increase for term, delay or anything
//    (same sheikh ruling as bank.ts computeRepayable).
//  - musharaka: the treasury shares the project's REAL monthly book
//    profit (privateBooks net) at share = capital / plan total. A
//    loss month distributes nothing; capital bears the risk. The
//    contract settles when distributions recover the capital, and is
//    written off after MUSHARAKA_MAX_MONTHS — no guaranteed return.
//  - istisna': the treasury commissions the project part
//    (min(deficit, projectCost)) and sells it back at a declared
//    margin (ISTISNA_MARGIN_BASE, the construction istisna' rate);
//    any remainder above the project part rides as qard hasan inside
//    the same contract. The margin is a known sale amount fixed at
//    contract time; it never accrues.
//  - rich_musharaka: a rich citizen partner advances the deficit
//    from his own liquidity above his reserve and takes the same
//    profit share. The treasury pays nothing; the rich man's wealth
//    works — investing and partnering instead of sitting idle (he
//    already hires through privateAds when he owns a business).
//
// Repayment/distribution comes only from the founder's cash ABOVE
// his owner reserve (the half-plot safety of V3.66/V3.69): a thin
// month defers, and deferral adds nothing. Every leg is a transfer
// of existing gold — nothing is minted, nothing burned.
import { ISTISNA_MARGIN_BASE } from './constants';
import { citizensCountAr, monthsCountAr } from './countNounAr';
import { privateBooksNet } from './privateBooks';
import type {
  Citizen,
  Cube,
  InvestmentContract,
  InvestmentFinanceKind,
  PrivateAd,
} from './types';

export const QARD_TERM_MONTHS = 12;
export const ISTISNA_TERM_MONTHS = 12;
export const MUSHARAKA_MAX_MONTHS = 36;

const clean = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

/** V3.131: partner liquidity is the whole purse. Sales settle into
 * wageSilver, so judging partners by gold wealth alone (the founder
 * gate was fixed in V3.104, payroll in V3.111) starved syndicates in
 * no-tax kingdoms while real silver sat idle — private founding
 * stalled at one shop and decision mixes converged on it. */
export const purseGold = (c: Pick<Citizen, 'wealth' | 'wageSilver'>): number =>
  // V3.346: wageSilver is a bounded fraction (0-99, hydrate-capped
  // at 99.5) and purseAdd caps it the same way when spending, so
  // eligibility must not count silver above the fraction cap —
  // otherwise view/pick could display a partner eligible on silver
  // the deduction cannot actually spend. One definition for view,
  // pick, approval gate and deduction.
  Math.max(0, Math.floor(clean(c.wealth) + Math.min(99, clean(c.wageSilver)) / 100));

/** V3.1604: exact purse for display — whole-gold wealth plus
 *  the wageSilver fraction in half-silver steps (forged clamped
 *  at the 99.5 fraction cap). Eligibility keeps whole-gold
 *  purseGold above; faces naming liquidity/net worth must not
 *  floor the silver away. */
export const purseExactGold = (
  c: Pick<Citizen, 'wealth' | 'wageSilver'>
): number =>
  clean(c.wealth) +
  Math.min(
    99.5,
    Math.max(
      0,
      Math.round(
        (typeof c.wageSilver === 'number' && Number.isFinite(c.wageSilver)
          ? c.wageSilver
          : 0) * 2
      ) / 2
    )
  ) / 100;

/**
 * V3.111 owner-liquidity protection. Measured seed11 no-tax: a
 * standing owner could finance another project down to the half-plot
 * partner reserve, then miss his OWN next wage bill although his
 * business had real sales; the unpaid crew stopped the chain and the
 * illiquidity cascaded upstream. A citizen who already employs a
 * filled private crew therefore keeps two months of that real wage
 * bill outside any partner/syndicate pool. This protects existing
 * obligations only; it creates no money and blocks no self-funding.
 */
export function wageBillProtectionByCitizen(
  privateAds: readonly PrivateAd[] | undefined,
  months = 2
): ReadonlyMap<number, number> {
  const out = new Map<number, number>();
  const span = Math.max(0, Math.floor(months));
  if (!privateAds || span <= 0) return out;
  for (const ad of privateAds) {
    if (!ad || ad.filledBy == null) continue;
    const ownerId = clean(ad.ownerId);
    const wage = clean(ad.wage);
    if (ownerId <= 0 || wage <= 0) continue;
    out.set(ownerId, (out.get(ownerId) ?? 0) + wage * span);
  }
  return out;
}

const protectedReserve = (
  reserve: number,
  protectedByCitizen: ReadonlyMap<number, number> | undefined,
  citizenId: number
): number => Math.max(reserve, clean(protectedByCitizen?.get(citizenId)));

export interface FinancingPlanLike {
  landPrice: number;
  projectCost: number;
  workingCapitalGold: number;
  reserveGold: number;
  planTotal: number;
  selfContribution: number;
  grantAsk: number;
}

/** V3.300 — what is funded now vs what waits, in one honest view.
 *  Financing covers only the land+project deficit. The founder's
 *  reserve stays his own safety float, and working capital is NOT
 *  prefunded: it is met month by month from real sales, with the
 *  reserve as float. The advisor and inspector read this same view
 *  so the plan total can never imply money that does not move. */
export interface InvestmentFundingView {
  assetGold: number;
  founderAssetGold: number;
  financingGold: number;
  reserveGold: number;
  workingCapitalGold: number;
  planTotal: number;
  lineAr: string;
  linesAr: string[];
}
export function investmentFundingView(plan: FinancingPlanLike): InvestmentFundingView {
  const assetGold = clean(plan.landPrice) + clean(plan.projectCost);
  const financingGold = Math.min(assetGold, clean(plan.grantAsk));
  const founderAssetGold = assetGold - financingGold;
  const reserveGold = clean(plan.reserveGold);
  const workingCapitalGold = clean(plan.workingCapitalGold);
  const planTotal = clean(plan.planTotal) || assetGold + reserveGold + workingCapitalGold;
  const linesAr = [
    `المموّل الآن للأرض والمشروع ${assetGold} ذهب`,
    financingGold > 0
      ? `منه ${founderAssetGold} ذهب من المؤسس و${financingGold} ذهب تمويل`
      : 'كله من المؤسس',
    `احتياطيه ${reserveGold} ذهب من ماله، مش للبناء`,
    `مال التشغيل ${workingCapitalGold} ذهب مش مموّل مقدمًا`,
    'ينتظر مبيعات كل شهر',
    'الشهر الضيّق يؤجّل الدفع بلا زيادة',
  ];
  return {
    assetGold, founderAssetGold, financingGold, reserveGold,
    workingCapitalGold, planTotal,
    lineAr: linesAr.join('\n'),
    linesAr,
  };
}

/** V3.300 — a standing contract's settlement truth for the player:
 *  what was paid, what remains, how often it deferred, and exactly
 *  what the next monthly settlement reads. No guaranteed return is
 *  ever implied for a partnership; a loss month distributes zero. */
export interface InvestmentContractView {
  labelAr: string;
  statusAr: string;
  paidGold: number;
  outstandingGold: number;
  deferredMonths: number;
  nextAr: string;
  lineAr: string;
  linesAr: string[];
}
export function investmentContractView(contract: InvestmentContract): InvestmentContractView {
  const labelAr = contract.kind === 'musharaka'
    ? 'شراكة الخزينة'
    : contract.kind === 'rich_musharaka'
      ? 'شراكة مواطنين'
      : contract.kind === 'istisna'
        ? 'استصناع المشروع'
        : 'قرض حسن';
  const paidGold = clean(contract.paidGold);
  const outstandingGold = clean(contract.outstandingGold);
  const deferredMonths = clean(contract.deferredMonths);
  const statusAr = contract.status === 'settled'
    ? 'اتسوى كامل'
    : contract.status === 'written_off'
      ? 'اتشطب الباقي بلا مطالبة'
      : 'قائم';
  let nextAr: string;
  if (contract.status !== 'active') {
    nextAr = 'مفيش دفع جاي على العقد ده';
  } else if (contract.kind === 'musharaka' || contract.kind === 'rich_musharaka') {
    nextAr = `الدفع الجاي: ${contract.sharePct}٪ من ربح الشهر`;
  } else {
    const term = contract.kind === 'istisna' ? ISTISNA_TERM_MONTHS : QARD_TERM_MONTHS;
    const installment = Math.min(outstandingGold, Math.max(1, Math.ceil((clean(contract.amountGold) + clean(contract.marginGold)) / term)));
    nextAr = contract.kind === 'istisna'
      ? `القسط الجاي لحد ${installment} ذهب، أصل وهامش ثابت`
      : `القسط الجاي لحد ${installment} ذهب من الأصل بس`;
  }
  const linesAr = [
    `${labelAr} — ${statusAr}`,
    `اتدفع ${paidGold} ذهب، الباقي ${outstandingGold} ذهب`,
    ...(deferredMonths > 0 ? [`تأجل ${monthsCountAr(deferredMonths)}`] : []),
    nextAr,
    ...(contract.status === 'active'
      ? [
          'من نقد المؤسس فوق احتياطيه',
          ...(contract.kind === 'musharaka' || contract.kind === 'rich_musharaka'
            ? ['شهر الخسارة توزيعه صفر']
            : ['الضيّق يؤجّل بلا زيادة']),
        ]
      : []),
  ];
  return {
    labelAr, statusAr, paidGold, outstandingGold, deferredMonths, nextAr,
    lineAr: linesAr.join('\n'),
    linesAr,
  };
}

export interface FinancingAlternative {
  kind: InvestmentFinanceKind;
  labelAr: string;
  amountGold: number;
  /** What the treasury pays at approval (0 for the rich partner). */
  treasuryCostGold: number;
  /** Fixed total owed back (0 for musharaka: profit share instead). */
  totalRepayableGold: number;
  marginGold: number;
  istisnaPartGold: number;
  sharePct: number;
  termMonths: number;
  monthlyInstallmentGold: number;
  partnerCitizenId: number | null;
  partnerNameAr: string | null;
  eligible: boolean;
  blockedAr: string;
  costAr: string;
  riskAr: string;
}

/** The rich partner candidate: richest citizen (not the founder)
 *  whose liquidity covers the deficit and still leaves his reserve.
 *  Rich/investor class preferred; raw liquidity is the hard gate. */
export function pickRichPartner(input: {
  citizens: readonly Citizen[];
  founderId: number;
  amountGold: number;
  reserveGold: number;
  protectedByCitizen?: ReadonlyMap<number, number>;
}): Citizen | null {
  const amount = clean(input.amountGold);
  if (amount <= 0) return null;
  const reserve = clean(input.reserveGold);
  let best: Citizen | null = null;
  for (const c of input.citizens) {
    if (c.id === input.founderId) continue;
    const wealth = purseGold(c);
    if (wealth < amount + protectedReserve(reserve, input.protectedByCitizen, c.id)) continue;
    const rank = c.wealthClass === 'investor' ? 2 : c.wealthClass === 'rich' ? 1 : 0;
    const bestRank = best
      ? best.wealthClass === 'investor' ? 2 : best.wealthClass === 'rich' ? 1 : 0
      : -1;
    // V3.97: smallest sufficient partner, not richest every time —
    // spreads financing opportunity/risk and prevents repeated
    // concentration in one citizen.
    if (
      !best || rank > bestRank ||
      (rank === bestRank && wealth < purseGold(best))
    ) {
      best = c;
    }
  }
  return best;
}

export interface PartnerContribution {
  citizenId: number;
  amountGold: number;
}

/**
 * V3.104 — citizen syndicate (measured seed11 no-tax: mill plan 131,
 * founder self ~57, deficit ~74; no single citizen held deficit +
 * reserve, so the chain stopped at wheat for 36 months while the
 * treasury sat on thousands a no-tax kingdom may not spend). Citizens
 * pool real surplus above their own reserve as musharaka partners —
 * each contribution is his own money at real risk, distributions
 * pro-rata, nobody drained below reserve, no treasury gold, no mint.
 * A single sufficient partner is still preferred (smallest sufficient,
 * V3.97); pooling only when no one citizen can carry it alone.
 * Smallest surpluses first so many citizens share the stake and the
 * unique value; deterministic by surplus then id.
 */
export function pickPartnerSyndicate(input: {
  citizens: readonly Citizen[];
  founderId: number;
  amountGold: number;
  reserveGold: number;
  protectedByCitizen?: ReadonlyMap<number, number>;
}): PartnerContribution[] | null {
  const amount = clean(input.amountGold);
  if (amount <= 0) return null;
  const reserve = clean(input.reserveGold);
  const single = pickRichPartner(input);
  if (single) return [{ citizenId: single.id, amountGold: amount }];
  const pool = input.citizens
    .filter((c) => c.id !== input.founderId)
    .map((c) => ({ id: c.id, surplus: purseGold(c) - protectedReserve(reserve, input.protectedByCitizen, c.id) }))
    .filter((e) => e.surplus > 0)
    .sort((a, b) => a.surplus - b.surplus || a.id - b.id);
  const out: PartnerContribution[] = [];
  let remaining = amount;
  for (const e of pool) {
    if (remaining <= 0) break;
    const give = Math.min(e.surplus, remaining);
    out.push({ citizenId: e.id, amountGold: give });
    remaining -= give;
  }
  return remaining <= 0 && out.length > 1 ? out : null;
}

export function computeFinancingAlternatives(input: {
  plan: FinancingPlanLike;
  treasuryGold: number;
  citizens: readonly Citizen[];
  founderId: number;
  reserveGold: number;
  protectedByCitizen?: ReadonlyMap<number, number>;
  /** V3.338: the same treasury wage-cover cap approval enforces. */
  treasuryCapGold?: number;
  /** V3.338: founder gates approval enforces before any form. */
  approvalBlockersAr?: readonly string[];
}): FinancingAlternative[] {
  const amount = clean(input.plan.grantAsk);
  const planTotal = Math.max(1, clean(input.plan.planTotal));
  const projectCost = clean(input.plan.projectCost);
  const treasury = clean(input.treasuryGold);
  const sharePct = Math.round((amount / planTotal) * 10000) / 100;
  const istisnaPart = Math.min(amount, projectCost);
  const margin = Math.round(istisnaPart * ISTISNA_MARGIN_BASE);
  const partner = pickRichPartner({
    citizens: input.citizens,
    founderId: input.founderId,
    amountGold: amount,
    reserveGold: input.reserveGold,
    protectedByCitizen: input.protectedByCitizen,
  });
  const syndicate = partner
    ? null
    : pickPartnerSyndicate({
        citizens: input.citizens,
        founderId: input.founderId,
        amountGold: amount,
        reserveGold: input.reserveGold,
        protectedByCitizen: input.protectedByCitizen,
      });
  const treasuryCap = input.treasuryCapGold === undefined
    ? null
    : clean(input.treasuryCapGold);
  const approvalBlockers = (input.approvalBlockersAr ?? []).filter(Boolean);
  const crownBlockedAr = [
    ...approvalBlockers,
    ...(amount > 0 && treasury < amount
      ? [`الخزينة ${treasury} ذهب لا تكفي التمويل ${amount} ذهب`]
      : []),
    ...(amount > 0 && treasuryCap !== null && amount > treasuryCap
      ? [`التمويل ${amount} ذهب فوق سقف فائض الخزينة ${treasuryCap} ذهب`]
      : []),
  ].join('؛ ');
  const crownBlocked = crownBlockedAr.length > 0;
  const base = {
    amountGold: amount,
    marginGold: 0,
    istisnaPartGold: 0,
    sharePct: 0,
    partnerCitizenId: null,
    partnerNameAr: null,
  };
  return [
    {
      ...base,
      kind: 'qard_hasan',
      labelAr: 'قرض حسن من الخزينة',
      treasuryCostGold: amount,
      totalRepayableGold: amount,
      termMonths: QARD_TERM_MONTHS,
      monthlyInstallmentGold: amount > 0 ? Math.ceil(amount / QARD_TERM_MONTHS) : 0,
      eligible: !crownBlocked,
      blockedAr: crownBlockedAr,
      costAr: `الخزينة تدفع ${amount} ذهب، تسترد الأصل فقط`,
      riskAr: 'السداد فوق احتياطيه؛ الضيّق يؤجّل بلا غرامة',
    },
    {
      ...base,
      kind: 'musharaka',
      labelAr: 'شراكة الخزينة في المشروع',
      treasuryCostGold: amount,
      totalRepayableGold: 0,
      sharePct,
      termMonths: MUSHARAKA_MAX_MONTHS,
      monthlyInstallmentGold: 0,
      eligible: !crownBlocked,
      blockedAr: crownBlockedAr,
      costAr: `الخزينة ${amount} ذهب مقابل ${sharePct}٪ صافي الربح`,
      riskAr: 'شهر الخسارة صفر؛ لا عائد مضمون',
    },
    {
      ...base,
      kind: 'istisna',
      labelAr: 'استصناع المشروع',
      treasuryCostGold: amount,
      totalRepayableGold: amount + margin,
      marginGold: margin,
      istisnaPartGold: istisnaPart,
      termMonths: ISTISNA_TERM_MONTHS,
      monthlyInstallmentGold:
        amount > 0 ? Math.ceil((amount + margin) / ISTISNA_TERM_MONTHS) : 0,
      eligible: !crownBlocked,
      blockedAr: crownBlockedAr,
      costAr: `استصناع ${istisnaPart} ذهب، هامش بيع ${margin} ذهب ثابت`,
      riskAr: 'الهامش لا يتراكم؛ الباقي قرض حسن',
    },
    {
      ...base,
      kind: 'rich_musharaka',
      labelAr: 'شراكة مواطن غني',
      treasuryCostGold: 0,
      totalRepayableGold: 0,
      sharePct,
      termMonths: MUSHARAKA_MAX_MONTHS,
      monthlyInstallmentGold: 0,
      partnerCitizenId: partner ? partner.id : null,
      partnerNameAr: partner ? partner.name : null,
      eligible: approvalBlockers.length === 0 &&
        (partner !== null || syndicate !== null),
      blockedAr: [
        ...approvalBlockers,
        ...(partner || syndicate
          ? []
          : ['لا فائض مواطنين يكفي التمويل الآن']),
      ].join('؛ '),
      costAr: partner
        ? `${partner.name} يدفع ${amount} ذهب مقابل ${sharePct}٪ الربح`
        : syndicate
          ? `${citizensCountAr(syndicate.length)} ${syndicate.length === 2 ? 'يدفعان' : 'يدفعون'} ${amount} ذهب مقابل ${sharePct}٪ الربح`
          : 'الخزينة صفر؛ المواطنون من مالهم',
      riskAr: 'الغني يتحمل المخاطرة؛ الخسارة بلا توزيع',
    },
  ];
}

export function createInvestmentContract(input: {
  id: string;
  kind: InvestmentFinanceKind;
  founderId: number;
  partnerCitizenId?: number | null;
  partners?: PartnerContribution[];
  cubeId: number;
  amountGold: number;
  planTotal: number;
  projectCost: number;
  month: number;
}): InvestmentContract {
  const amount = clean(input.amountGold);
  const planTotal = Math.max(1, clean(input.planTotal));
  const isMusharaka =
    input.kind === 'musharaka' || input.kind === 'rich_musharaka';
  const margin =
    input.kind === 'istisna'
      ? Math.round(Math.min(amount, clean(input.projectCost)) * ISTISNA_MARGIN_BASE)
      : 0;
  return {
    id: input.id,
    kind: input.kind,
    founderId: input.founderId,
    partnerCitizenId:
      input.kind === 'rich_musharaka'
        ? input.partnerCitizenId ?? input.partners?.[0]?.citizenId ?? null
        : null,
    ...(input.kind === 'rich_musharaka' && input.partners && input.partners.length > 1
      ? { partners: input.partners.map((p) => ({ ...p })) }
      : {}),
    cubeId: input.cubeId,
    amountGold: amount,
    marginGold: margin,
    sharePct: isMusharaka
      ? Math.round((amount / planTotal) * 10000) / 100
      : 0,
    outstandingGold: isMusharaka ? amount : amount + margin,
    paidGold: 0,
    startMonth: Math.max(0, Math.trunc(input.month)),
    deferredMonths: 0,
    status: amount > 0 ? 'active' : 'settled',
  };
}

export interface FinanceLedgerItem {
  kind: 'investment_finance' | 'land';
  amount: number;
  labelAr: string;
}

/**
 * Monthly settlement of every active contract. Qard/istisna collect
 * the scheduled installment capped at founder cash above reserve;
 * musharaka distributes sharePct of the project's positive book net
 * (last month's closed books), also capped above reserve and at the
 * capital still unrecovered. Gold moves founder -> treasury (or
 * founder -> rich partner); totals are conserved exactly.
 */
export function settleInvestmentContractsMonth(input: {
  contracts: readonly InvestmentContract[];
  citizens: Citizen[];
  cubes: readonly Cube[];
  gold: number;
  totalMonths: number;
  reserveByCitizen: ReadonlyMap<number, number>;
}): {
  contracts: InvestmentContract[];
  citizens: Citizen[];
  gold: number;
  ledgerItems: FinanceLedgerItem[];
  collectedGold: number;
} {
  let gold = clean(input.gold);
  const wealthById = new Map<number, number>();
  const silverById = new Map<number, number>();
  for (const c of input.citizens) {
    wealthById.set(c.id, clean(c.wealth));
    silverById.set(c.id, clean(c.wageSilver));
  }
  const cubeById = new Map<number, Cube>();
  for (const c of input.cubes) cubeById.set(c.id, c);
  const ledgerItems: FinanceLedgerItem[] = [];
  let collectedGold = 0;

  const contracts = input.contracts.map((contract) => {
    if (contract.status !== 'active' || contract.outstandingGold <= 0) {
      return contract;
    }
    const founderWealth = wealthById.get(contract.founderId);
    if (founderWealth === undefined) return contract;
    const reserve = clean(input.reserveByCitizen.get(contract.founderId) ?? 0);
    // V3.502: settlement reads the same capped purse eligibility
    // judged (purseGold) — silver fraction never pays a whole gold
    // installment, forged silver never creates one.
    const payableCash = Math.max(
      0,
      purseGold({ wealth: founderWealth, wageSilver: silverById.get(contract.founderId) ?? 0 }) - reserve
    );
    const isMusharaka =
      contract.kind === 'musharaka' || contract.kind === 'rich_musharaka';
    // V3.500 dead-project law: failed construction returns the plot
    // to the crown (privateOwnerId no longer the founder). A
    // partnership then has no project and no profit ever again —
    // stale books must not pay, and the contract writes off now
    // instead of deferring 36 months. Istisna margin was for a
    // project never delivered, so it cancels; principal (cash
    // actually received, qard and istisna alike) still collects.
    // A cube absent from the list is unknown, never proof of death.
    const projectCube = cubeById.get(contract.cubeId);
    const projectDead =
      projectCube !== undefined &&
      projectCube.privateOwnerId !== undefined &&
      projectCube.privateOwnerId !== contract.founderId;
    if (projectDead && isMusharaka) {
      return { ...contract, status: 'written_off' as const };
    }
    if (projectDead && contract.kind === 'istisna') {
      const principalLeft = Math.max(
        0,
        Math.min(contract.outstandingGold, contract.amountGold - contract.paidGold)
      );
      if (principalLeft <= 0) {
        return {
          ...contract,
          outstandingGold: 0,
          status: 'settled' as const,
        };
      }
      contract = { ...contract, outstandingGold: principalLeft, marginGold: 0 };
    }
    let due = 0;
    if (isMusharaka) {
      const cube = cubeById.get(contract.cubeId);
      const net = cube ? privateBooksNet(cube.privateBooksLastMonth) : 0;
      if (net > 0) {
        due = Math.round((net * contract.sharePct) / 100);
      }
    } else {
      const term =
        contract.kind === 'istisna' ? ISTISNA_TERM_MONTHS : QARD_TERM_MONTHS;
      const total = contract.amountGold + contract.marginGold;
      due = Math.min(
        contract.outstandingGold,
        Math.max(1, Math.ceil(total / term))
      );
    }
    const paid = Math.min(due, payableCash, contract.outstandingGold);
    const ageMonths = Math.max(0, Math.trunc(input.totalMonths) - contract.startMonth);
    if (paid <= 0) {
      const writtenOff = isMusharaka && ageMonths >= MUSHARAKA_MAX_MONTHS;
      return {
        ...contract,
        deferredMonths: contract.deferredMonths + 1,
        status: writtenOff ? ('written_off' as const) : contract.status,
      };
    }
    wealthById.set(contract.founderId, founderWealth - paid);
    if (contract.kind === 'rich_musharaka' && contract.partnerCitizenId != null) {
      // V3.104 syndicate: distribution pro-rata to real contributions,
      // deterministic remainder to the first partner; a gone partner's
      // share falls to the treasury — gold is conserved exactly.
      const shares =
        contract.partners && contract.partners.length > 1
          ? contract.partners
          : [{ citizenId: contract.partnerCitizenId, amountGold: contract.amountGold }];
      const totalShares = shares.reduce((a, p) => a + clean(p.amountGold), 0) || 1;
      let distributed = 0;
      shares.forEach((p, i) => {
        const part =
          i === shares.length - 1
            ? paid - distributed
            : Math.floor((paid * clean(p.amountGold)) / totalShares);
        distributed += part;
        if (part <= 0) return;
        const w = wealthById.get(p.citizenId);
        if (w !== undefined) wealthById.set(p.citizenId, w + part);
        else { gold += part; collectedGold += part; }
      });
    } else {
      gold += paid;
      collectedGold += paid;
      ledgerItems.push({
        kind: 'investment_finance',
        amount: paid,
        labelAr:
          contract.kind === 'musharaka'
            ? 'حصة شراكة الخزينة من ربح مشروع مواطن'
            : contract.kind === 'istisna'
              ? 'قسط استصناع مشروع مواطن'
              : 'قسط سداد قرض حسن لمواطن',
      });
    }
    const outstandingGold = contract.outstandingGold - paid;
    return {
      ...contract,
      outstandingGold,
      paidGold: contract.paidGold + paid,
      status: outstandingGold <= 0 ? ('settled' as const) : contract.status,
    };
  });

  const citizens = input.citizens.map((c) => {
    const w = wealthById.get(c.id);
    return w !== undefined && w !== clean(c.wealth) ? { ...c, wealth: w } : c;
  });
  return { contracts, citizens, gold, ledgerItems, collectedGold };
}

/** Net worth vs liquidity, with financing debt named: net worth is
 *  cash + real capital − outstanding financing; liquidity is cash. */
export function citizenFinanceView(input: {
  citizenId: number;
  liquidityGold: number;
  capitalGold: number;
  contracts: readonly InvestmentContract[];
}): {
  liquidityGold: number;
  capitalGold: number;
  outstandingGold: number;
  partnerCapitalGold: number;
  netWorthGold: number;
} {
  // V3.1604: liquidity may carry the purse silver fraction;
  // flooring it hid up to 99.5 silver from net worth.
  const liquidityGold =
    typeof input.liquidityGold === 'number' &&
    Number.isFinite(input.liquidityGold)
      ? Math.max(0, input.liquidityGold)
      : 0;
  const capitalGold = clean(input.capitalGold);
  let outstandingGold = 0;
  let partnerCapitalGold = 0;
  for (const c of input.contracts) {
    if (c.status !== 'active') continue;
    if (c.founderId === input.citizenId) outstandingGold += clean(c.outstandingGold);
    if (c.partners && c.partners.length > 1) {
      const mine = c.partners.find((p) => p.citizenId === input.citizenId);
      if (mine && c.amountGold > 0) {
        partnerCapitalGold += Math.floor(
          (clean(c.outstandingGold) * clean(mine.amountGold)) / c.amountGold
        );
      }
    } else if (c.partnerCitizenId === input.citizenId) {
      partnerCapitalGold += clean(c.outstandingGold);
    }
  }
  return {
    liquidityGold,
    capitalGold,
    outstandingGold,
    partnerCapitalGold,
    netWorthGold: liquidityGold + capitalGold + partnerCapitalGold - outstandingGold,
  };
}

const KINDS: InvestmentFinanceKind[] = [
  'qard_hasan', 'musharaka', 'istisna', 'rich_musharaka',
];

/** Hydrate law: forged kinds/founders dropped, every amount clamped,
 *  outstanding can never exceed amount + declared margin. */
export function sanitizeInvestmentContractsOnHydrate(
  raw: unknown,
  livingCitizenIds: ReadonlySet<number>
): InvestmentContract[] {
  if (!Array.isArray(raw)) return [];
  const out: InvestmentContract[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<InvestmentContract>;
    if (typeof c.id !== 'string' || !c.id) continue;
    if (!KINDS.includes(c.kind as InvestmentFinanceKind)) continue;
    if (typeof c.founderId !== 'number' || !livingCitizenIds.has(c.founderId)) continue;
    const amountGold = clean(c.amountGold);
    if (amountGold <= 0) continue;
    const marginGold = c.kind === 'istisna' ? clean(c.marginGold) : 0;
    const ceiling = amountGold + marginGold;
    const outstandingGold = Math.min(ceiling, clean(c.outstandingGold));
    const partnerCitizenId =
      c.kind === 'rich_musharaka' &&
      typeof c.partnerCitizenId === 'number' &&
      livingCitizenIds.has(c.partnerCitizenId)
        ? c.partnerCitizenId
        : null;
    // V3.104 syndicate hydrate law: living partners only, deduped,
    // founder never his own partner, contributions rescaled to sum
    // exactly amountGold (forged sums cannot mint distribution).
    let partners: PartnerContribution[] | undefined;
    if (c.kind === 'rich_musharaka' && Array.isArray(c.partners)) {
      const seen = new Set<number>();
      const raw = c.partners
        .filter(
          (p): p is PartnerContribution =>
            !!p && typeof p.citizenId === 'number' &&
            livingCitizenIds.has(p.citizenId) && p.citizenId !== c.founderId &&
            clean(p.amountGold) > 0 && !seen.has(p.citizenId) &&
            (seen.add(p.citizenId), true)
        )
        .map((p) => ({ citizenId: p.citizenId, amountGold: clean(p.amountGold) }));
      const sum = raw.reduce((a, p) => a + p.amountGold, 0);
      if (raw.length > 1 && sum > 0) {
        let acc = 0;
        partners = raw.map((p, i) => {
          const v = i === raw.length - 1
            ? amountGold - acc
            : Math.floor((amountGold * p.amountGold) / sum);
          acc += v;
          return { citizenId: p.citizenId, amountGold: Math.max(0, v) };
        }).filter((p) => p.amountGold > 0);
        if (partners.length <= 1) partners = undefined;
      }
    }
    out.push({
      id: c.id,
      kind: c.kind as InvestmentFinanceKind,
      founderId: c.founderId,
      partnerCitizenId: partners ? partners[0].citizenId : partnerCitizenId,
      ...(partners ? { partners } : {}),
      cubeId: typeof c.cubeId === 'number' ? Math.trunc(c.cubeId) : -1,
      amountGold,
      marginGold,
      sharePct:
        typeof c.sharePct === 'number' && Number.isFinite(c.sharePct)
          ? Math.max(0, Math.min(100, c.sharePct))
          : 0,
      outstandingGold,
      paidGold: Math.min(ceiling, clean(c.paidGold)),
      startMonth: clean(c.startMonth),
      deferredMonths: clean(c.deferredMonths),
      status:
        outstandingGold <= 0
          ? 'settled'
          : c.status === 'written_off'
            ? 'written_off'
            : 'active',
    });
    if (out.length >= 200) break;
  }
  return out;
}
