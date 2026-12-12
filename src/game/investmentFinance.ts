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
import { privateBooksNet } from './privateBooks';
import type {
  Citizen,
  Cube,
  InvestmentContract,
  InvestmentFinanceKind,
} from './types';

export const QARD_TERM_MONTHS = 12;
export const ISTISNA_TERM_MONTHS = 12;
export const MUSHARAKA_MAX_MONTHS = 36;

const clean = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

export interface FinancingPlanLike {
  landPrice: number;
  projectCost: number;
  workingCapitalGold: number;
  reserveGold: number;
  planTotal: number;
  selfContribution: number;
  grantAsk: number;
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
}): Citizen | null {
  const amount = clean(input.amountGold);
  if (amount <= 0) return null;
  const reserve = clean(input.reserveGold);
  let best: Citizen | null = null;
  for (const c of input.citizens) {
    if (c.id === input.founderId) continue;
    const wealth = clean(c.wealth);
    if (wealth < amount + reserve) continue;
    const rank = c.wealthClass === 'investor' ? 2 : c.wealthClass === 'rich' ? 1 : 0;
    const bestRank = best
      ? best.wealthClass === 'investor' ? 2 : best.wealthClass === 'rich' ? 1 : 0
      : -1;
    // V3.97: smallest sufficient partner, not richest every time —
    // spreads financing opportunity/risk and prevents repeated
    // concentration in one citizen.
    if (
      !best || rank > bestRank ||
      (rank === bestRank && wealth < clean(best.wealth))
    ) {
      best = c;
    }
  }
  return best;
}

export function computeFinancingAlternatives(input: {
  plan: FinancingPlanLike;
  treasuryGold: number;
  citizens: readonly Citizen[];
  founderId: number;
  reserveGold: number;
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
  });
  const crownBlocked = amount > 0 && treasury < amount;
  const crownBlockedAr = crownBlocked
    ? `الخزينة (${treasury}) لا تكفي التمويل (${amount} ذهب)`
    : '';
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
      costAr: `تدفع الخزينة ${amount} ذهب الآن وتستردها كاملة بلا أي زيادة — أصل المال فقط`,
      riskAr: 'السداد من نقد المؤسس فوق احتياطيه فقط؛ الشهر الضيّق يؤجّل بلا غرامة ولا زيادة',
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
      costAr: `تدفع الخزينة ${amount} ذهب مقابل حصة ${sharePct}٪ من صافي ربح المشروع الشهري الحقيقي`,
      riskAr: 'شهر الخسارة لا يوزّع شيئاً ورأس المال يتحمل المخاطرة؛ لا عائد مضمون',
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
      costAr: `تستصنع الخزينة جزء المشروع (${istisnaPart} ذهب) وتبيعه بثمن مؤجل معلن: الأصل + هامش بيع ${margin} ذهب ثابت من يوم العقد`,
      riskAr: 'الهامش مبلغ بيع معلوم لا يتراكم مع التأجيل؛ الباقي فوق جزء المشروع قرض حسن بلا زيادة',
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
      eligible: partner !== null,
      blockedAr: partner
        ? ''
        : 'لا مواطن غني سيولته تكفي التمويل فوق احتياطيه الآن',
      costAr: partner
        ? `يدفع ${partner.name} ${amount} ذهب من ماله مقابل حصة ${sharePct}٪ من صافي الربح — الخزينة تدفع صفراً`
        : 'الخزينة تدفع صفراً؛ الغني يموّل من ماله',
      riskAr: 'الغني يتحمل مخاطرة الشراكة: شهر الخسارة بلا توزيع، وثروته تعمل بدل أن ترقد',
    },
  ];
}

export function createInvestmentContract(input: {
  id: string;
  kind: InvestmentFinanceKind;
  founderId: number;
  partnerCitizenId?: number | null;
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
      input.kind === 'rich_musharaka' ? input.partnerCitizenId ?? null : null,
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
  kind: 'gift' | 'land';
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
  for (const c of input.citizens) wealthById.set(c.id, clean(c.wealth));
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
    const payableCash = Math.max(0, founderWealth - reserve);
    const isMusharaka =
      contract.kind === 'musharaka' || contract.kind === 'rich_musharaka';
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
      const partnerWealth = wealthById.get(contract.partnerCitizenId);
      if (partnerWealth !== undefined) {
        wealthById.set(contract.partnerCitizenId, partnerWealth + paid);
      } else {
        // Partner gone (death/emigration): distribution falls to the
        // treasury rather than vanishing — gold is conserved.
        gold += paid;
        collectedGold += paid;
      }
    } else {
      gold += paid;
      collectedGold += paid;
      ledgerItems.push({
        kind: 'land',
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
  const liquidityGold = clean(input.liquidityGold);
  const capitalGold = clean(input.capitalGold);
  let outstandingGold = 0;
  let partnerCapitalGold = 0;
  for (const c of input.contracts) {
    if (c.status !== 'active') continue;
    if (c.founderId === input.citizenId) outstandingGold += clean(c.outstandingGold);
    if (c.partnerCitizenId === input.citizenId) {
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
    out.push({
      id: c.id,
      kind: c.kind as InvestmentFinanceKind,
      founderId: c.founderId,
      partnerCitizenId,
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
