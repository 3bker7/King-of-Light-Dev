/**
 * WHERE THE CROWN'S MONEY COMES FROM, INSTRUMENT BY INSTRUMENT.
 *
 * The kingdom has one tax: a rate on household income above a threshold, capped by the coin the household actually
 * holds. That is a revenue structure with one instrument in it, so two kingdoms with the same revenue cannot differ in
 * how they raise it, and no kingdom can be told apart by what a bad harvest does to its income.
 *
 * This module builds the rest of the instruments the outside pass named, each on its own base:
 *
 *   trade_duty        a share of the coin that changed hands in the market
 *   land_tax          a share of the value of the ground, whatever the harvest did
 *   household_tax     a fixed sum per household, whatever it earned
 *   urban_levy        a fixed sum per town household, which the countryside does not pay
 *   kind_obligation   a share of the harvest taken in grain, valued at this year's food price
 *   income_tax        the model's existing instrument, kept so a structure can be compared with the kingdom as it is
 *
 * Each is computed from its own base and nothing else: a duty cannot be paid out of a harvest that was not sold, and a
 * head tax does not fall when the harvest does. That is the whole point of the module: the base decides what a shock
 * does to the revenue, and the caller chooses the bases.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the module carries no rate of its own. Every rate is the caller's, and the
 * outlays (wages, relief, debt service, administration) are the caller's bills. `calibrate` scales a structure's rates
 * so that it raises a chosen total in a chosen year; that is arithmetic for a comparison, not a recommendation.
 */

export interface FinanceBases {
  /** coin that changed hands in the market this year: what a duty can fall on */
  trade: number;
  /** the ground, valued at this year's price */
  landValue: number;
  /** adults who could be counted for a head tax */
  adults: number;
  /** households */
  households: number;
  /** town households, which a levy can reach and the countryside cannot */
  urbanHouseholds: number;
  /** the harvest, valued at this year's food price: what can be taken in grain */
  harvestValue: number;
  /** income above the tax threshold: the base the kingdom already taxes */
  taxableIncome: number;
}

export type InstrumentKind = 'trade_duty' | 'land_tax' | 'household_tax' | 'urban_levy' | 'kind_obligation' | 'income_tax';

export const INSTRUMENTS: InstrumentKind[] = ['trade_duty', 'land_tax', 'household_tax', 'urban_levy', 'kind_obligation', 'income_tax'];

export interface Instrument {
  kind: InstrumentKind;
  /** a share of the base, or a fixed sum per household or adult, depending on the instrument */
  rate: number;
}

/** What the crown pays out in the year. Bills, not shares: they do not fall when revenue does. */
export interface FinanceOutlays {
  wages: number;
  relief: number;
  debtService: number;
  administration: number;
}

export interface FinanceStructure {
  name: string;
  instruments: Instrument[];
  outlays: FinanceOutlays;
}

export interface InstrumentReading { kind: InstrumentKind; rate: number; base: number; revenue: number }

export interface FinanceYear {
  byInstrument: InstrumentReading[];
  total: number;
  outlays: FinanceOutlays;
  outlayTotal: number;
  /** revenue less outlays: positive is a surplus, negative means the crown borrows or does without */
  balance: number;
  /** the share of revenue each instrument carries */
  shares: Record<string, number>;
}

/** The base an instrument falls on, and nothing else. */
export function instrumentBase(kind: InstrumentKind, b: FinanceBases): number {
  switch (kind) {
    case 'trade_duty': return b.trade;
    case 'land_tax': return b.landValue;
    case 'household_tax': return b.households;
    case 'urban_levy': return b.urbanHouseholds;
    case 'kind_obligation': return b.harvestValue;
    case 'income_tax': return b.taxableIncome;
  }
}

/** What one instrument raises this year. A rate is a share of the base, or a sum per household or adult. */
export function instrumentRevenue(kind: InstrumentKind, rate: number, b: FinanceBases): number {
  if (kind === 'household_tax') return rate * b.households;
  if (kind === 'urban_levy') return rate * b.urbanHouseholds;
  return rate * instrumentBase(kind, b);
}

/** The crown's year: what each instrument raised, what the bills were, and what is left. */
export function financeYear(structure: FinanceStructure, b: FinanceBases): FinanceYear {
  const byInstrument: InstrumentReading[] = structure.instruments.map((i) => {
    const base = instrumentBase(i.kind, b);
    return { kind: i.kind, rate: i.rate, base, revenue: instrumentRevenue(i.kind, i.rate, b) };
  });
  const total = byInstrument.reduce((s, r) => s + r.revenue, 0);
  const o = structure.outlays;
  const outlayTotal = o.wages + o.relief + o.debtService + o.administration;
  const shares: Record<string, number> = {};
  for (const r of byInstrument) shares[r.kind] = total > 0 ? r.revenue / total : 0;
  return { byInstrument, total, outlays: { ...o }, outlayTotal, balance: total - outlayTotal, shares };
}

/**
 * Scale a structure's rates so it raises `target` in this year. Arithmetic for a comparison: it lets two structures be
 * compared at the same revenue, which is the only way to ask whether the structure itself matters.
 */
export function calibrate(structure: FinanceStructure, b: FinanceBases, target: number): FinanceStructure {
  const now = structure.instruments.map((i) => instrumentRevenue(i.kind, i.rate, b));
  const nowTotal = now.reduce((s, x) => s + x, 0);
  if (!(nowTotal > 0)) return { ...structure, instruments: structure.instruments.map((i) => ({ ...i })) };
  const k = target / nowTotal;
  return { ...structure, instruments: structure.instruments.map((i) => ({ ...i, rate: i.rate * k })) };
}

/** A shock, as the share of each base that survives it. 1 means untouched, 0.7 means a third is gone. */
export interface Shock { name: string; trade?: number; landValue?: number; households?: number; adults?: number; harvestValue?: number; taxableIncome?: number; reliefExtra?: number }

/** The same year after a shock. A base the shock does not name is untouched. */
export function shocked(b: FinanceBases, s: Shock): FinanceBases {
  return {
    trade: b.trade * (s.trade ?? 1),
    landValue: b.landValue * (s.landValue ?? 1),
    adults: b.adults * (s.adults ?? 1),
    households: b.households * (s.households ?? 1),
    urbanHouseholds: b.urbanHouseholds * (s.households ?? 1),
    harvestValue: b.harvestValue * (s.harvestValue ?? 1),
    taxableIncome: b.taxableIncome * (s.taxableIncome ?? 1),
  };
}

export interface StructureStress {
  name: string;
  /** revenue in the year the rates were set, where every structure raises the same total */
  baseRevenue: number;
  /** revenue under each shock */
  byShock: { shock: string; revenue: number; change: number; changeShare: number; balance: number }[];
}

/** One structure's revenue through a set of shocks, with the rates left exactly where the base year set them. */
export function stressStructure(structure: FinanceStructure, b: FinanceBases, shocks: Shock[]): StructureStress {
  const base = financeYear(structure, b);
  const byShock = shocks.map((s) => {
    const after = financeYear(structure, shocked(b, s));
    const reliefExtra = s.reliefExtra ?? 0;
    return {
      shock: s.name,
      revenue: after.total,
      change: after.total - base.total,
      changeShare: base.total > 0 ? (after.total - base.total) / base.total : 0,
      balance: after.total - (after.outlayTotal + reliefExtra),
    };
  });
  return { name: structure.name, baseRevenue: base.total, byShock };
}

/** A structure in plain lines. */
export function describeFinance(f: FinanceYear, label = ''): string[] {
  const lines: string[] = [];
  const head = label ? `${label}: ` : '';
  lines.push(`${head}raised ${f.total.toFixed(2)}, spent ${f.outlayTotal.toFixed(2)}, balance ${f.balance >= 0 ? '+' : ''}${f.balance.toFixed(2)}`);
  for (const r of f.byInstrument) {
    lines.push(`  ${r.kind}: rate ${r.rate.toFixed(4)} on a base of ${r.base.toFixed(2)} raises ${r.revenue.toFixed(2)} (${(100 * (f.shares[r.kind] ?? 0)).toFixed(1)}% of revenue)`);
  }
  return lines;
}
