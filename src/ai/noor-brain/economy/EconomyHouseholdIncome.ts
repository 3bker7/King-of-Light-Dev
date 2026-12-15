/**
 * WHAT A HOUSEHOLD EARNS AGAINST WHAT IT MUST SPEND - THE REASON A KINGDOM DOES OR DOES NOT GROW.
 *
 * The birth rule was measured on the model's own kingdom and refused about ninety-seven births in a hundred. The rule was
 * not the cause: the households were. Their purse sat at or below zero for most of the year, so a rule that asks for food
 * and a reserve before a child is born refuses nearly everything, and the old purse rule only let births through because
 * it looked at a single moment instead of the year around it.
 *
 * This module makes that visible and countable. For one household it answers: what came in, what had to go out, what is
 * left, how many months of its own keep it holds, and what it would need to carry one more dependent. Across a kingdom it
 * answers the question that matters for growth: how many households could carry a child today, and what is stopping the
 * rest.
 *
 * IT DOES NOT PAY ANYBODY. It is a reading, not a policy: it never moves coin, never creates relief and never changes a
 * wage. The relief ladder and the work supply read it; nothing here decides for them.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the bands that separate one position from another are authored, and a household
 * sitting exactly on its keep is treated as at keep, not as thriving.
 */

export type IncomePosition = 'below keep' | 'at keep' | 'thriving';

export interface IncomeSource {
  name: 'wage' | 'own business' | 'land' | 'relief' | 'kin' | 'other';
  amount: number;
}

export interface HouseholdIncome {
  householdId: number;
  /** People in the household, and how many of them work. */
  mouths: number;
  workers: number;
  /** What it takes in over a year, by source. */
  sources: IncomeSource[];
  /** What it must spend over a year to keep everyone: food, roof and the essentials that go with them. */
  annualKeep: number;
  /** Coin held now. */
  purse: number;
  /** What it owes. */
  debt: number;
}

export interface IncomeReading {
  income: number;
  surplus: number;
  /** Months of its own keep the household holds in coin, net of debt. */
  reserveMonths: number;
  position: IncomePosition;
  /** What one more dependent would cost a year, and the income the household would need to carry it. */
  costOfOneMore: number;
  incomeNeededForOneMore: number;
  /** The yearly gap between what it earns and what one more dependent needs, zero when it already has it. */
  gapForOneMore: number;
  /** The largest single source, so a household kept alive by relief is not mistaken for one that earns. */
  mainSource: string;
  /** True when relief is more than half of what comes in. */
  keptByRelief: boolean;
  because: string;
}

export interface IncomeOptions {
  /** A household is 'thriving' when its surplus is at least this share of its keep. */
  thrivingSurplusShare: number;
  /** What one more dependent adds to the yearly keep, as a share of one mouth's cost. */
  costOfDependentShare: number;
}

export const INCOME: IncomeOptions = { thrivingSurplusShare: 0.25, costOfDependentShare: 1 };

export function readIncome(h: HouseholdIncome, o: IncomeOptions = INCOME): IncomeReading {
  const income = h.sources.reduce((s, x) => s + x.amount, 0);
  const surplus = income - h.annualKeep;
  const netCoin = h.purse - h.debt;
  const monthlyKeep = h.annualKeep / 12;
  const reserveMonths = monthlyKeep > 0 ? netCoin / monthlyKeep : 0;

  const costOfOneMore = (h.annualKeep / Math.max(1, h.mouths)) * o.costOfDependentShare;
  const incomeNeededForOneMore = h.annualKeep + costOfOneMore;
  const gapForOneMore = Math.max(0, incomeNeededForOneMore - income);

  const position: IncomePosition =
    surplus < 0 ? 'below keep' : surplus >= h.annualKeep * o.thrivingSurplusShare ? 'thriving' : 'at keep';

  const largest = h.sources.reduce((a, b) => (b.amount > a.amount ? b : a), { name: 'other', amount: 0 });
  const relief = h.sources.filter((s) => s.name === 'relief').reduce((s, x) => s + x.amount, 0);

  return {
    income,
    surplus,
    reserveMonths,
    position,
    costOfOneMore,
    incomeNeededForOneMore,
    gapForOneMore,
    mainSource: largest.amount > 0 ? largest.name : 'nothing',
    keptByRelief: income > 0 && relief / income > 0.5,
    because:
      `earns ${income} against a keep of ${h.annualKeep}: ${position}` +
      (gapForOneMore > 0 ? `, and is ${gapForOneMore} short of what one more dependent needs` : ', and can carry one more'),
  };
}

export interface KingdomIncomeReading {
  households: number;
  belowKeep: number;
  atKeep: number;
  thriving: number;
  keptByRelief: number;
  /** How many could carry one more dependent today, by this reading. */
  canCarryOneMore: number;
  medianReserveMonths: number;
  because: string;
}

/** The kingdom's answer: how many households could carry a child, and what is stopping the rest. */
export function readKingdomIncome(households: HouseholdIncome[], o: IncomeOptions = INCOME): KingdomIncomeReading {
  if (!households.length) {
    return {
      households: 0,
      belowKeep: 0,
      atKeep: 0,
      thriving: 0,
      keptByRelief: 0,
      canCarryOneMore: 0,
      medianReserveMonths: 0,
      because: 'no households to read',
    };
  }
  const readings = households.map((h) => readIncome(h, o));
  const count = (p: IncomePosition) => readings.filter((r) => r.position === p).length;
  const canCarry = readings.filter((r) => r.gapForOneMore === 0 && r.reserveMonths >= 6).length;
  const months = readings.map((r) => r.reserveMonths).sort((a, b) => a - b);
  const median = months[Math.floor(months.length / 2)];

  return {
    households: households.length,
    belowKeep: count('below keep'),
    atKeep: count('at keep'),
    thriving: count('thriving'),
    keptByRelief: readings.filter((r) => r.keptByRelief).length,
    canCarryOneMore: canCarry,
    medianReserveMonths: median,
    because:
      `${count('below keep')} of ${households.length} earn less than their keep, ${readings.filter((r) => r.keptByRelief).length} ` +
      `are kept alive by relief, the median household holds ${median.toFixed(1)} months of its keep, and ` +
      `${canCarry} could carry one more dependent today`,
  };
}
