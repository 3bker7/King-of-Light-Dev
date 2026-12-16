/**
 * WHAT A MAN'S TRADE ACTUALLY PAYS HIM, AND WHAT WOULD LIFT HIM OVER THE LINE A HOUSEHOLD NEEDS.
 *
 * The marriage measurement ended on a number: a man needs a month's livelihood of at least twenty-four silver before he has
 * a reason to take a wife, and that was the largest single block to a household forming. This module takes the next step
 * and asks what that livelihood is made of - his trade's pay, his skill, whether the trade suits his ground, his body, and
 * how crowded the trade is where he stands - and which of those would have to change for him to clear the line.
 *
 * THE ARITHMETIC IS THE MODEL'S OWN. `Life.livelihoodOf` pays `pay x (0.35 + 0.65 skill) x fit x (0.55 + 0.45 strength) x
 * 1/(1 + 2 crowd)`, where crowd is the share of his village in his own trade. That function needs a life record; this one
 * takes the four terms directly so a reading can be taken from any state, and it restates the formula rather than
 * approximating it. A test pins the two together on known values.
 *
 * WHAT IT ANSWERS. For one man: his month's pay, the four terms that made it, and whether clearing the line is a matter of
 * skill, of crowding, of both, or of neither. Across a kingdom: how many men of marrying age stand under the line and
 * which term is holding most of them there.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the line itself (twenty-four silver) is the model's own subsistence figure, and
 * "crowding removed" is read as crowd = 0, which is a comparison, not a policy anybody can enact.
 */

export interface LivelihoodTerms {
  /** The trade's pay at full skill, from the model's trade table. */
  pay: number;
  /** 0..1. */
  skill: number;
  /** How well the trade suits his ground, 0..1.5 in the model's own table. */
  fit: number;
  /** 0..1. */
  strength: number;
  /** The share of his village in his own trade, 0..1. */
  crowdShare: number;
}

export interface LivelihoodReading {
  monthly: number;
  skillTerm: number;
  fitTerm: number;
  strengthTerm: number;
  crowdTerm: number;
  underLine: boolean;
  /** The single term that costs him the most pay, named. */
  biggestLoss: 'crowding' | 'skill' | 'fit' | 'strength' | 'none';
  /** Would he clear the line with full skill, with no crowding, or with both? */
  clearsWithFullSkill: boolean;
  clearsWithNoCrowding: boolean;
  clearsWithBoth: boolean;
  because: string;
}

const clamp01 = (x: number): number => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

export function skillTermOf(skill: number): number {
  return 0.35 + 0.65 * clamp01(skill);
}
export function strengthTermOf(strength: number): number {
  return 0.55 + 0.45 * clamp01(strength);
}
export function crowdTermOf(crowdShare: number): number {
  return 1 / (1 + 2 * clamp01(crowdShare));
}

export function monthlyLivelihood(t: LivelihoodTerms): number {
  return Math.round(t.pay * skillTermOf(t.skill) * Math.max(0, t.fit) * strengthTermOf(t.strength) * crowdTermOf(t.crowdShare));
}

export function readLivelihood(t: LivelihoodTerms, line: number): LivelihoodReading {
  const monthly = monthlyLivelihood(t);
  const skillTerm = skillTermOf(t.skill);
  const strengthTerm = strengthTermOf(t.strength);
  const crowdTerm = crowdTermOf(t.crowdShare);
  const fitTerm = Math.max(0, t.fit);

  const losses: { name: LivelihoodReading['biggestLoss']; value: number }[] = [
    { name: 'skill', value: 1 - skillTerm },
    { name: 'fit', value: 1 - Math.min(1, fitTerm) },
    { name: 'strength', value: 1 - strengthTerm },
    { name: 'crowding', value: 1 - crowdTerm },
  ];
  const biggest = losses.reduce((a, b) => (b.value > a.value ? b : a));

  const withFullSkill = Math.round(t.pay * 1 * fitTerm * strengthTerm * crowdTerm);
  const withNoCrowding = Math.round(t.pay * skillTerm * fitTerm * strengthTerm * 1);
  const withBoth = Math.round(t.pay * 1 * fitTerm * strengthTerm * 1);

  return {
    monthly,
    skillTerm,
    fitTerm,
    strengthTerm,
    crowdTerm,
    underLine: monthly < line,
    biggestLoss: monthly < line ? biggest.name : 'none',
    clearsWithFullSkill: withFullSkill >= line,
    clearsWithNoCrowding: withNoCrowding >= line,
    clearsWithBoth: withBoth >= line,
    because:
      `${monthly} silver a month (trade ${t.pay} x skill ${skillTerm.toFixed(2)} x fit ${fitTerm.toFixed(2)} ` +
      `x strength ${strengthTerm.toFixed(2)} x crowding ${crowdTerm.toFixed(2)}); ` +
      (monthly >= line
        ? `clears the line of ${line}`
        : `under the line of ${line}, held most by ${biggest.name}`),
  };
}

export interface KingdomLivelihoodReading {
  men: number;
  underLine: number;
  medianMonthly: number;
  /** Of the men under the line, how many would clear it by one change alone. */
  clearsWithFullSkill: number;
  clearsWithNoCrowding: number;
  clearsWithBoth: number;
  clearsWithNeither: number;
  because: string;
}

export function readKingdomLivelihood(readings: LivelihoodReading[]): KingdomLivelihoodReading {
  if (!readings.length) {
    return {
      men: 0,
      underLine: 0,
      medianMonthly: 0,
      clearsWithFullSkill: 0,
      clearsWithNoCrowding: 0,
      clearsWithBoth: 0,
      clearsWithNeither: 0,
      because: 'no men of marrying age to read',
    };
  }
  const months = readings.map((r) => r.monthly).sort((a, b) => a - b);
  const under = readings.filter((r) => r.underLine);
  return {
    men: readings.length,
    underLine: under.length,
    medianMonthly: months[Math.floor(months.length / 2)],
    clearsWithFullSkill: under.filter((r) => r.clearsWithFullSkill).length,
    clearsWithNoCrowding: under.filter((r) => r.clearsWithNoCrowding).length,
    clearsWithBoth: under.filter((r) => r.clearsWithBoth).length,
    clearsWithNeither: under.filter((r) => !r.clearsWithBoth).length,
    because:
      `${readings.length} men of marrying age, median ${months[Math.floor(months.length / 2)]} silver a month, ` +
      `${under.length} under the line; of those, ${under.filter((r) => r.clearsWithFullSkill).length} would clear it on skill ` +
      `alone, ${under.filter((r) => r.clearsWithNoCrowding).length} on crowding alone, ` +
      `${under.filter((r) => r.clearsWithBoth).length} with both, and ${under.filter((r) => !r.clearsWithBoth).length} with neither`,
  };
}
