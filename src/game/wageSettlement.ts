import { getCrownCrewAssignments } from './laborOffice';
import { flooredWage } from './payroll';
import {
  creditCitizenSilver,
  dailyWageSilver,
  formatSilverAr,
  monthlyAdvanceSilver,
  purseAdd,
  purseValueSilver,
  SILVER_PER_GOLD,
  type SilverPurse,
} from './silver';
import { formatTransferLabelAr } from './goldLedger';
import { normalizeTaxPolicy, wageGrantTaperFactor } from './taxPolicy';
import { wageFactorFor } from './wagePressure';
import type { Citizen, Cube, LedgerKind, TaxPolicy, ThemeId } from './types';

/**
 * Board repair V1 — the silver-exact wage settlement engine.
 *
 * Both crown cadences settle HERE, in integer silver, so every
 * promise the UI makes is the mechanism's own truth:
 *  - MONTHLY: at the month boundary, each seated crown worker is
 *    advanced monthlyAdvanceSilver(wage) — the 25% premium
 *    (علاوة النظام الشهري) computed per worker IN SILVER, where it
 *    is exact; crew totals are therefore exact too (farm crew of 2
 *    at wage 10 -> 2,500 silver = 25 gold, never the retired
 *    per-worker gold rounding's 26). A newcomer's FIRST advance is
 *    pro-rated by whole days present since arrival (hacker
 *    amendment): nobody harvests a full 125% advance and defects
 *    the same week.
 *  - DAILY: each day, each seated crown worker is paid
 *    dailyWageSilver(wage, dayOfMonth) — cumulative-floor, so 30
 *    daily pays sum EXACTLY to the monthly wage, and a full month
 *    returns every purse and fraction to its starting value.
 *
 * Money: the treasury is a purse { gold, silver } whose value is
 * gold x 100 + silver; citizens hold gold wealth + a silver
 * fraction (Citizen.wageSilver). A settlement moves VALUE exactly:
 * the treasury loses precisely what citizens and the palace gain,
 * to the coin. Shortfalls are shared proportionally (largest
 * remainder, in silver) and the unpaid gross becomes the arrears
 * pool — kept exact as { gold, silver } — which feeds the existing
 * proportional satisfaction penalty. The palace release valve tops
 * the treasury up first (ledgered as palace_funding, never payroll:
 * funding is not wage cost — V3.244). Declared unheld-seat policy
 * (V3.244): an unheld seat's wage is a debt TO THE PALACE in exact
 * silver — whole gold settles each settlement, the sub-gold
 * remainder carries in arrears.palaceSilver, and it NEVER enters
 * the crew arrears pool to be redistributed to other workers.
 * Ledger entries are separated by kind (payroll_due memo,
 * payroll paid, payroll_tax memo, payroll_grant, palace_funding)
 * and each carries amountSilver, the accounting unit of record:
 * a settlement's entries sum exactly to the treasury's actual
 * silver movement. Tax/grant reports are exact silver too;
 * the gold figures are silver/100, never floored per settlement.
 *
 * The Prompt 6 wage tax/grant transform applies per citizen in
 * silver (its twin at finer grain: same rates — 'take' withholds
 * round(gross x p%), 'grant' adds round(gross x p%) capped by what
 * the treasury can actually pay, 'none' is the identity). Withheld
 * tax never leaves the treasury; grant bonuses are real treasury
 * money. credit + withheld === gross for every citizen, always.
 */

export interface WageArrearsPool {
  gold: number;
  silver: number;
  /** Exact silver owed TO THE PALACE for unheld seats (V3.244
   * declared policy). Separate from the crew arrears pool above:
   * it is settled to the palace in whole gold and the remainder
   * carries here — never redistributed to the crew. */
  palaceSilver?: number;
}

export interface WageSettlementInput {
  citizens: Citizen[];
  cubes: Cube[];
  population: number;
  minimumWageGold: number;
  taxPolicy: TaxPolicy;
  treasury: SilverPurse;
  palaceGold: number;
  arrears: WageArrearsPool;
  /**
   * Mizan م4: the market factor map (wagePressure.ts). It prices
   * HELD posts only, prospectively: unheld posts settle at the
   * floored table wage (board condition C2) and the arrears pool is
   * never re-priced or re-weighted by it (C1 — the wage of work
   * already done is a fixed debt). Absent ⇒ every factor 1 ⇒ the
   * pre-م4 settlement, exactly.
   */
  wagePressure?: Partial<Record<ThemeId, number>>;
  /** V3.673: kingdom month for the registered-seat age gate —
   * a child/slotless/forged-slot record is paid no crown wage. */
  totalMonths?: number;
}

export interface WageLedgerItem {
  kind: LedgerKind;
  /** Treasury movement in gold (fractional, silver-exact). */
  amount: number;
  /** Treasury movement in exact silver; amount === amountSilver/100.
   * Memo entries (payroll_due, crown payroll_tax) move 0. */
  amountSilver: number;
  /** V3.256: explanatory silver that did not move (memo rows). */
  memoSilver?: number;
  labelAr: string;
}

export interface WageSettlementResult {
  citizens: Citizen[];
  treasury: SilverPurse;
  palaceGold: number;
  arrears: WageArrearsPool;
  workers: number;
  /** Staffed crown slots with no seated citizen this settlement. */
  unheldSlots: number;
  /** Gross new dues of this settlement (citizens + unheld slots). */
  dueSilver: number;
  /** Gross value allocated toward dues + the arrears pool. */
  paidSilver: number;
  /** Report figures for the tax/grant lines: exact silver first
   * (V3.244 — daily fractions are never floored away), gold is
   * silver/100 for display/report consumers. */
  taxWithheldSilver: number;
  grantsPaidSilver: number;
  taxWithheldGold: number;
  grantsPaidGold: number;
  /** V3.265 settlement statement (display truth, no rule change):
   * crew gross owed incl. the incoming arrears pool, crew gross
   * actually covered, new debt this settlement added to the pool,
   * treasury value before paying, palace cover moved in, and
   * whether the palace had no cover left while a shortfall stood. */
  crewDueSilver: number;
  crewPaidSilver: number;
  shortfallAddedSilver: number;
  treasuryBeforeSilver: number;
  palaceCoverSilver: number;
  palaceExhausted: boolean;
  ledgerItems: WageLedgerItem[];
}

interface Entitlement {
  citizen: Citizen | null; // null = unheld slot (settles to palace)
  grossSilver: number;
  weight: number;
}

const VALVE_LABEL_AR = 'تغطية قصر الشعب لعجز الخزينة (رواتب)';

function transformSilver(
  grossSilver: number,
  policy: TaxPolicy,
  citizenWealthGold: number = 0
): { credit: number; withheld: number; bonus: number } {
  const gross = Math.max(0, Math.floor(grossSilver));
  if (gross === 0 || policy.mode === 'none' || policy.percent <= 0) {
    return { credit: gross, withheld: 0, bonus: 0 };
  }
  const safe = normalizeTaxPolicy(policy.mode, policy.percent);
  if (safe.mode === 'take') {
    const credit = Math.max(
      0,
      Math.min(gross, Math.round(gross * (1 - safe.percent / 100)))
    );
    return { credit, withheld: gross - credit, bonus: 0 };
  }
  if (safe.mode === 'grant') {
    // V3.900: same wealth taper as the private path — the face
    // promises the grant fades with wealth and stops for the rich.
    const bonus = Math.floor(
      Math.round(gross * (safe.percent / 100)) *
        wageGrantTaperFactor(citizenWealthGold)
    );
    return { credit: gross + bonus, withheld: 0, bonus };
  }
  return { credit: gross, withheld: 0, bonus: 0 };
}

/** Largest-remainder split of `total` across weights (silver-exact). */
function splitByWeights(total: number, weights: number[]): number[] {
  // Copper-exact: split in half-silver units so a treasury holding
  // 100.5 silver can never allocate 101 silver of wage credits.
  const totalCopper = Math.round(total * 2);
  const out = weights.map(() => 0);
  const sum = weights.reduce((a, b) => a + Math.max(0, b), 0);
  if (totalCopper <= 0 || sum <= 0) return out;
  let allocated = 0;
  const remainders: Array<{ i: number; rem: number }> = [];
  for (let i = 0; i < weights.length; i++) {
    const exact = (totalCopper * Math.max(0, weights[i])) / sum;
    const base = Math.floor(exact);
    out[i] = base;
    allocated += base;
    remainders.push({ i, rem: exact - base });
  }
  remainders.sort((a, b) => b.rem - a.rem || a.i - b.i);
  let leftover = totalCopper - allocated;
  for (let k = 0; k < remainders.length && leftover > 0; k++) {
    out[remainders[k].i] += 1;
    leftover -= 1;
  }
  return out.map((copper) => copper / 2);
}

function settleEntitlements(
  input: WageSettlementInput,
  entitlements: Entitlement[],
  labelAr: string
): WageSettlementResult {
  const ledgerItems: WageLedgerItem[] = [];
  let treasury: SilverPurse = {
    gold: Math.max(0, Math.floor(input.treasury.gold)),
    silver: Math.min(99.5, Math.max(0, Math.round(input.treasury.silver * 2) / 2)),
  };
  let palaceGold = Math.max(0, Math.floor(input.palaceGold));
  const citizensById = new Map<number, Citizen>();
  for (const c of input.citizens) citizensById.set(c.id, c);
  const changed = new Map<number, Citizen>();

  // V3.1538: arrears silver settles in half steps to 99.5 — the
  // pool keeps its half, forged clamped at 99.5.
  const arrearsPoolSilver =
    Math.max(0, Math.floor(input.arrears.gold)) * SILVER_PER_GOLD +
    Math.min(99.5, Math.max(0, Math.round(input.arrears.silver * 2) / 2));

  const citizenEnts = entitlements.filter((e) => e.citizen !== null);
  const unheldEnts = entitlements.filter((e) => e.citizen === null);
  const dueSilver =
    entitlements.reduce((a, e) => a + Math.max(0, e.grossSilver), 0) +
    0; // arrears pool is reported separately from NEW dues

  // The arrears pool is owed to the workforce collectively: it rides
  // on today's entitlements by weight (or, with no dues today, on
  // the crew's wages) and is paid — or shorted — with them.
  const weights = citizenEnts.map((e) => Math.max(0, e.weight));
  const arrearsShares =
    arrearsPoolSilver > 0
      ? splitByWeights(arrearsPoolSilver, weights)
      : citizenEnts.map(() => 0);

  interface Payable {
    ent: Entitlement;
    credit: number;
    grossCoveredBase: number; // combined gross (dues + arrears share)
    withheldSilver: number;
    bonusSilver: number;
  }
  const payables: Payable[] = citizenEnts.map((e, i) => {
    const tr = transformSilver(e.grossSilver, input.taxPolicy, e.citizen?.wealth ?? 0);
    return {
      ent: e,
      credit: tr.credit + arrearsShares[i],
      grossCoveredBase: Math.max(0, e.grossSilver) + arrearsShares[i],
      withheldSilver: tr.withheld,
      bonusSilver: tr.bonus,
    };
  });

  // Unheld slots: debt to the palace in exact silver (declared
  // policy above). Aggregate with the carried remainder, settle
  // whole gold, carry what is left — per-slot flooring would
  // erase a daily unheld wage entirely.
  const palaceSilverIn = Math.max(0, Math.floor(input.arrears.palaceSilver ?? 0));
  const unheldGrossSilver = unheldEnts.reduce(
    (a, e) => a + Math.max(0, e.grossSilver), 0);
  const palaceOwedSilver = palaceSilverIn + unheldGrossSilver;
  const unheldGoldOut = Math.floor(palaceOwedSilver / SILVER_PER_GOLD);

  const totalCredit = payables.reduce((a, p) => a + p.credit, 0);
  const totalOutflow = totalCredit + unheldGoldOut * SILVER_PER_GOLD;

  // Palace release valve: top the treasury up toward the outflow
  // BEFORE paying (ledgered, capped by what the palace truly holds).
  const valueBefore = purseValueSilver(treasury);
  let palaceCoverSilver = 0;
  if (totalOutflow > valueBefore && palaceGold > 0) {
    const needGold = Math.ceil((totalOutflow - valueBefore) / SILVER_PER_GOLD);
    const move = Math.min(needGold, palaceGold);
    if (move > 0) {
      palaceCoverSilver = move * SILVER_PER_GOLD;
      palaceGold -= move;
      treasury = purseAdd(treasury, move * SILVER_PER_GOLD);
      ledgerItems.push({
        kind: 'palace_funding',
        amount: move,
        amountSilver: move * SILVER_PER_GOLD,
        labelAr: VALVE_LABEL_AR,
      });
    }
  }

  const palaceGoldAfterValve = palaceGold;
  const available = purseValueSilver(treasury);
  const paidTotal = Math.min(available, totalOutflow);

  // Citizens are paid first (proportionally, silver-exact); the
  // palace's unheld share takes what remains.
  const paidToCitizens = Math.min(paidTotal, totalCredit);
  const paidCredits =
    totalCredit > 0
      ? splitByWeights(paidToCitizens, payables.map((p) => p.credit))
      : payables.map(() => 0);
  const paidToPalaceSilver = paidTotal - paidToCitizens;
  const paidUnheldGold = Math.min(
    unheldGoldOut,
    Math.floor(paidToPalaceSilver / SILVER_PER_GOLD)
  );

  let paidSilver = 0; // gross allocated (what the dues+pool were covered by)
  let citizenPaidSilver = 0; // crew coverage only (excl. palace unheld)
  let outflowSilver = 0; // value that actually left the treasury purse
  let coveredWithheldSilver = 0;
  let coveredBonusSilver = 0;
  for (let i = 0; i < payables.length; i++) {
    const p = payables[i];
    const paidCredit = paidCredits[i];
    if (paidCredit > 0 && p.ent.citizen) {
      const before = changed.get(p.ent.citizen.id) ?? p.ent.citizen;
      const credited = creditCitizenSilver(before.wageSilver ?? 0, paidCredit);
      changed.set(before.id, {
        ...before,
        wealth: before.wealth + credited.gold,
        wageSilver: credited.fraction,
      });
      outflowSilver += paidCredit;
    }
    // Gross coverage: a fully-paid credit covers its whole combined
    // gross; a part-paid credit covers the same fraction of it.
    // V3.1538: coverage is copper-exact (half silver), so a paid
    // half-silver arrears share actually clears the pool.
    if (p.credit > 0) {
      const covered =
        Math.floor(((p.grossCoveredBase * paidCredit) / p.credit) * 2) / 2;
      paidSilver += covered;
      citizenPaidSilver += covered;
      coveredWithheldSilver += Math.floor(
        (p.withheldSilver * paidCredit) / p.credit
      );
      coveredBonusSilver += Math.floor((p.bonusSilver * paidCredit) / p.credit);
    }
  }
  if (paidUnheldGold > 0) {
    palaceGold += paidUnheldGold;
    outflowSilver += paidUnheldGold * SILVER_PER_GOLD;
    paidSilver += paidUnheldGold * SILVER_PER_GOLD;
  }

  if (outflowSilver > 0) {
    treasury = purseAdd(treasury, -outflowSilver);
  }

  // V3.1568: labels name gold and silver, not raw silver.
  // Separated silver-exact entries (V3.244). Due and withheld tax
  // are memos (0 movement: tax never leaves the treasury); the
  // grant share of the outflow is its own line; palace funding
  // was pushed above. Entries sum to the treasury's movement.
  if (dueSilver > 0) {
    ledgerItems.push({
      kind: 'payroll_due',
      amount: 0,
      amountSilver: 0,
      memoSilver: dueSilver,
      labelAr: `${labelAr} — مستحق ${formatSilverAr(dueSilver)}`,
    });
  }
  const grantPaidSilver = Math.min(coveredBonusSilver, outflowSilver);
  const wagePaidSilver = outflowSilver - grantPaidSilver;
  if (wagePaidSilver > 0) {
    ledgerItems.push({
      kind: 'payroll',
      amount: -wagePaidSilver / SILVER_PER_GOLD,
      amountSilver: -wagePaidSilver,
      labelAr: `${labelAr} (${formatSilverAr(wagePaidSilver)})`,
    });
  }
  if (grantPaidSilver > 0) {
    ledgerItems.push({
      kind: 'payroll_grant',
      amount: -grantPaidSilver / SILVER_PER_GOLD,
      amountSilver: -grantPaidSilver,
      labelAr: formatTransferLabelAr(
        'treasury', 'citizens',
        `منح ملكية على المرتبات (${formatSilverAr(grantPaidSilver)})`),
    });
  }
  if (coveredWithheldSilver > 0) {
    ledgerItems.push({
      kind: 'payroll_tax',
      amount: 0,
      amountSilver: 0,
      memoSilver: coveredWithheldSilver,
      labelAr: formatTransferLabelAr(
        'citizens', 'treasury',
        `ضرائب مرتبات محتجزة (${formatSilverAr(coveredWithheldSilver)})`),
    });
  }

  // Crew arrears exclude the palace's unheld debt: unpaid crew
  // gross only. The palace remainder carries in palaceSilver.
  const citizenDueSilver = citizenEnts.reduce(
    (a, e) => a + Math.max(0, e.grossSilver), 0);
  const unpaidSilver = Math.max(
    0, citizenDueSilver + arrearsPoolSilver - citizenPaidSilver);
  const arrears: WageArrearsPool = {
    gold: Math.floor(unpaidSilver / SILVER_PER_GOLD),
    silver: unpaidSilver % SILVER_PER_GOLD,
    palaceSilver: palaceOwedSilver - paidUnheldGold * SILVER_PER_GOLD,
  };

  const citizens = input.citizens.map((c) => changed.get(c.id) ?? c);
  return {
    citizens,
    treasury,
    palaceGold,
    arrears,
    workers: citizenEnts.length,
    unheldSlots: unheldEnts.length,
    dueSilver,
    paidSilver,
    crewDueSilver: citizenDueSilver + arrearsPoolSilver,
    crewPaidSilver: citizenPaidSilver,
    shortfallAddedSilver: Math.max(0, unpaidSilver - arrearsPoolSilver),
    treasuryBeforeSilver: valueBefore,
    palaceCoverSilver,
    palaceExhausted:
      unpaidSilver > 0 && palaceGoldAfterValve <= 0,
    taxWithheldSilver: coveredWithheldSilver,
    grantsPaidSilver: grantPaidSilver,
    taxWithheldGold: coveredWithheldSilver / SILVER_PER_GOLD,
    grantsPaidGold: grantPaidSilver / SILVER_PER_GOLD,
    ledgerItems,
  };
}

/**
 * The monthly advance, settled at a month boundary for the month
 * that is about to begin. `boundaryDay` is the absolute day of the
 * boundary (the first day of the new month) — a citizen who arrived
 * on day 20 of the month just ended has been present 11 whole days
 * at the day-31 boundary and is advanced 11/30 of the full amount.
 */
export function settleMonthlyAdvance(
  input: WageSettlementInput & { boundaryDay: number }
): WageSettlementResult {
  const { crew, unheldSlots } = getCrownCrewAssignments(
    input.citizens,
    input.cubes,
    input.population,
    input.totalMonths
  );
  const entitlements: Entitlement[] = [];
  for (const member of crew) {
    const wage = flooredWage(
      member.wagePerWorker,
      input.minimumWageGold,
      wageFactorFor(input.wagePressure, member.themeId)
    );
    const full = monthlyAdvanceSilver(wage);
    const arrivedDay = member.citizen.arrivedDay;
    const daysPresent =
      typeof arrivedDay === 'number' && Number.isFinite(arrivedDay)
        ? Math.min(30, Math.max(1, Math.floor(input.boundaryDay - arrivedDay)))
        : 30;
    entitlements.push({
      citizen: member.citizen,
      grossSilver: Math.floor((full * daysPresent) / 30),
      weight: wage,
    });
  }
  for (const slot of unheldSlots) {
    // Board condition C2: an unheld post settles at the floored
    // TABLE wage — a market wage with no worker is a number
    // without a cause.
    const wage = flooredWage(slot.wagePerWorker, input.minimumWageGold);
    entitlements.push({
      citizen: null,
      grossSilver: monthlyAdvanceSilver(wage) * slot.crewSize,
      weight: 0,
    });
  }
  return settleEntitlements(
    input,
    entitlements,
    formatTransferLabelAr(
      'treasury',
      'citizens',
      'رواتب مقدمة (علاوة النظام الشهري ٢٥٪)'
    )
  );
}

/** One day of the daily cadence for the currently seated crew. */
export function settleDailyWageDay(
  input: WageSettlementInput & { dayOfMonth: number }
): WageSettlementResult {
  const { crew, unheldSlots } = getCrownCrewAssignments(
    input.citizens,
    input.cubes,
    input.population,
    input.totalMonths
  );
  const entitlements: Entitlement[] = [];
  for (const member of crew) {
    const wage = flooredWage(
      member.wagePerWorker,
      input.minimumWageGold,
      wageFactorFor(input.wagePressure, member.themeId)
    );
    entitlements.push({
      citizen: member.citizen,
      grossSilver: dailyWageSilver(wage, input.dayOfMonth),
      weight: wage,
    });
  }
  for (const slot of unheldSlots) {
    // Board condition C2: unheld posts settle at the table wage.
    const wage = flooredWage(slot.wagePerWorker, input.minimumWageGold);
    entitlements.push({
      citizen: null,
      grossSilver: dailyWageSilver(wage, input.dayOfMonth) * slot.crewSize,
      weight: 0,
    });
  }
  return settleEntitlements(
    input,
    entitlements,
    formatTransferLabelAr(
      'treasury',
      'citizens',
      `رواتب يومية — يوم ${input.dayOfMonth} من الشهر`
    )
  );
}

/**
 * Boundary settlement of ONLY the arrears pool (live daily mode:
 * the month's wages were already paid day by day by the day
 * rollover; what remains at the boundary is retrying the pool
 * against today's crew). Pays what the treasury can, proportionally;
 * the rest stays in the pool.
 */
export function settleArrearsPool(
  input: WageSettlementInput
): WageSettlementResult {
  // Board condition C1 (م4): this settler DELIBERATELY never reads
  // input.wagePressure — the arrears pool is a debt that accrued at
  // its own months' wages; neither its amount nor its distribution
  // weights may be re-priced by today's market factor. «أعطوا
  // الأجير أجره قبل أن يجفّ عرقه» — the wage of completed work is
  // a fixed debt.
  const { crew } = getCrownCrewAssignments(
    input.citizens,
    input.cubes,
    input.population,
    input.totalMonths
  );
  const entitlements: Entitlement[] = crew.map((member) => ({
    citizen: member.citizen,
    grossSilver: 0,
    weight: flooredWage(member.wagePerWorker, input.minimumWageGold),
  }));
  return settleEntitlements(
    input,
    entitlements,
    formatTransferLabelAr('treasury', 'citizens', 'دفع متأخرات رواتب مجمعة')
  );
}

/**
 * The mint rule for sub-gold fractions: when a citizen leaves the
 * kingdom (death, emigration, visa departure), his held silver
 * fraction settles back into the treasury purse — value is moved,
 * never destroyed. Returns the swept silver (0 when nobody left).
 */
export function sweepExitedCitizenSilver(
  before: Citizen[],
  after: Citizen[]
): number {
  const afterIds = new Set(after.map((c) => c.id));
  let swept = 0;
  for (const c of before) {
    if (!afterIds.has(c.id)) swept += Math.max(0, Math.round((c.wageSilver ?? 0) * 2) / 2);
  }
  return Math.min(99 * Math.max(1, before.length), swept);
}
