/**
 * WHAT THE POVERTY NUMBER HIDES.
 *
 * The kingdom has one welfare figure: the share of households whose income this year falls below one essentials basket.
 * It is kept here exactly as it was, because it is the comparable headline. What it cannot say is what kind of poverty
 * it is counting, and it cannot see the household that is not poor this year but owns nothing and holds no buffer.
 *
 * This module reads a household's own record, year by year, and puts each household in one of six categories:
 *
 *   subsistence_insecure      it ended a year short of the food it needed. Nothing else about it matters that year.
 *   chronically_poor          it was below one basket in at least half the years on record, this year included or not.
 *   income_poor_asset_secure  it is below one basket this year and holds several baskets of net worth.
 *   temporarily_poor          it is below one basket this year, not chronically, and holds no cushion.
 *   asset_poor                it is NOT below one basket this year, and owns no land, no capital and no liquid coin.
 *                             The headline never counts this household, and it is one bad year from the first category.
 *   secure                    everything else.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS (each is a threshold this module carries, and none of them is tuned):
 *   - "at least half the years" for chronic, and never from a short record: a household needs three observed years
 *     before its record can say "chronic" at all. A household poor three years of six is chronic even if it is not poor
 *     in the sixth; chronic is a property of the record, not of the day, and one bad year is not a record.
 *   - "several baskets of net worth" is three essentials baskets by default. A household with three years of essentials
 *     in hand is not in danger of the first category this year whatever its income does.
 *   - "no liquid coin" is net cash (cash less debt) below one essentials basket.
 *   - food insecurity reuses the engine's own hunger rule: a gap above five percent of a basket. It is passed in so a
 *     caller can change it, and it is the model's threshold, not one invented here.
 *
 * The category order below is the precedence. A household in two of them at once is counted in the earlier one: hunger
 * first, then a record of poverty, then poverty with a cushion, then poverty without one, then ownership.
 */

export type WelfareCategory =
  | 'subsistence_insecure'
  | 'chronically_poor'
  | 'income_poor_asset_secure'
  | 'temporarily_poor'
  | 'asset_poor'
  | 'secure';

export const WELFARE_CATEGORIES: WelfareCategory[] = [
  'subsistence_insecure',
  'chronically_poor',
  'income_poor_asset_secure',
  'temporarily_poor',
  'asset_poor',
  'secure',
];

/** One household's year, as the engine already stores it. */
export interface HouseholdYear {
  /** what the household earned this year */
  income: number;
  /** what one essentials basket costs that household this year: its adult equivalents times the basket */
  essentials: number;
  /** coins in the purse at the end of the year */
  cash: number;
  /** land held, in the engine's units */
  land: number;
  /** productive capital held */
  cap: number;
  /** what the household owes */
  debt: number;
  /** the share of essentials the household ended the year short of, as the engine stores it */
  shortfall: number;
}

export interface HouseholdPanel {
  /** the engine's household id */
  id: number;
  /** one entry per observed year, oldest first. An empty record means the household was not observed. */
  years: HouseholdYear[];
}

export interface WelfareOptions {
  /** what land is worth this year, so a household's net worth can be read in coin */
  landPrice: number;
  /** poor in at least this share of the observed years is chronic. Default 0.5. */
  chronicShare?: number;
  /** years that must be on record before the record can say chronic. Default 3. */
  chronicMinYears?: number;
  /** net worth worth at least this many essentials baskets is a cushion. Default 3. */
  assetSecureBaskets?: number;
  /** a shortfall at or above this share of essentials is food insecurity. Default 0.05, the engine's own rule. */
  subsistenceShortfall?: number;
}

export interface HouseholdWelfare {
  id: number;
  category: WelfareCategory;
  /** years on record */
  years: number;
  /** of those, the years below one basket */
  poorYears: number;
  /** income over essentials in the last year observed, or NaN with no years */
  lastRatio: number;
  /** net worth in essentials baskets in the last year observed */
  lastWealthBaskets: number;
  /** the worst shortfall on record, as a share of essentials */
  worstShortfall: number;
}

export interface WelfareReading {
  /** households with at least one year on record */
  m: number;
  /** households with no year on record */
  absent: number;
  /** the headline, kept exactly as the kingdom reports it: below one basket in the last year observed */
  headline: { poor: number; share: number };
  counts: Record<WelfareCategory, number>;
  shares: Record<WelfareCategory, number>;
  /** median over households of net worth in baskets, in the last year observed */
  medianWealthBaskets: number;
  /** households counted in the headline that are also food insecure this year */
  poorAndHungry: number;
  /** households the headline never counts because their income is above one basket, and own nothing */
  invisibleAssetPoor: number;
}

const DEFAULTS = { chronicShare: 0.5, chronicMinYears: 3, assetSecureBaskets: 3, subsistenceShortfall: 0.05 };

/** One household, read against its own record. */
export function householdWelfare(panel: HouseholdPanel, opts: WelfareOptions): HouseholdWelfare {
  const chronicShare = opts.chronicShare ?? DEFAULTS.chronicShare;
  const chronicMinYears = opts.chronicMinYears ?? DEFAULTS.chronicMinYears;
  const assetSecureBaskets = opts.assetSecureBaskets ?? DEFAULTS.assetSecureBaskets;
  const subsistenceShortfall = opts.subsistenceShortfall ?? DEFAULTS.subsistenceShortfall;
  const years = panel.years;
  if (years.length === 0) {
    return { id: panel.id, category: 'secure', years: 0, poorYears: 0, lastRatio: NaN, lastWealthBaskets: NaN, worstShortfall: 0 };
  }
  let poorYears = 0;
  let worstShortfall = 0;
  for (const y of years) {
    if (y.income < y.essentials) poorYears++;
    if (y.shortfall > worstShortfall) worstShortfall = y.shortfall;
  }
  const last = years[years.length - 1];
  const essentials = Math.max(last.essentials, 1e-9);
  const lastRatio = last.income / essentials;
  const netWorth = last.cash + last.land * opts.landPrice + last.cap - last.debt;
  const lastWealthBaskets = netWorth / essentials;
  const netCash = last.cash - last.debt;
  const poorNow = last.income < last.essentials;
  const chronic = years.length >= chronicMinYears && poorYears / years.length >= chronicShare;
  const cushioned = lastWealthBaskets >= assetSecureBaskets;
  const ownsNothing = last.land <= 0 && last.cap <= 0 && netCash < essentials;
  const hungryNow = last.shortfall >= subsistenceShortfall;

  let category: WelfareCategory;
  if (hungryNow) category = 'subsistence_insecure';
  else if (chronic) category = 'chronically_poor';
  else if (poorNow && cushioned) category = 'income_poor_asset_secure';
  else if (poorNow) category = 'temporarily_poor';
  else if (ownsNothing) category = 'asset_poor';
  else category = 'secure';

  return { id: panel.id, category, years: years.length, poorYears, lastRatio, lastWealthBaskets, worstShortfall };
}

function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const s = values.slice().sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Every household in the kingdom, read together. The headline is kept, the categories are added beside it. */
export function welfareOf(panels: HouseholdPanel[], opts: WelfareOptions): WelfareReading {
  const counts = {} as Record<WelfareCategory, number>;
  for (const c of WELFARE_CATEGORIES) counts[c] = 0;
  let m = 0;
  let absent = 0;
  let poor = 0;
  let poorAndHungry = 0;
  let invisibleAssetPoor = 0;
  const wealth: number[] = [];
  const lastRatio: number[] = [];
  for (const p of panels) {
    if (p.years.length === 0) { absent++; continue; }
    const r = householdWelfare(p, opts);
    m++;
    counts[r.category]++;
    if (r.category === 'asset_poor') invisibleAssetPoor++;
    const last = p.years[p.years.length - 1];
    if (last.income < last.essentials) {
      poor++;
      if (last.shortfall >= (opts.subsistenceShortfall ?? DEFAULTS.subsistenceShortfall)) poorAndHungry++;
    }
    wealth.push(r.lastWealthBaskets);
    lastRatio.push(r.lastRatio);
  }
  const shares = {} as Record<WelfareCategory, number>;
  for (const c of WELFARE_CATEGORIES) shares[c] = m > 0 ? counts[c] / m : 0;
  void lastRatio;
  return {
    m,
    absent,
    headline: { poor, share: m > 0 ? poor / m : 0 },
    counts,
    shares,
    medianWealthBaskets: median(wealth),
    poorAndHungry,
    invisibleAssetPoor,
  };
}

/** The reading as plain lines, one per category that has anybody in it, then the headline. */
export function describeWelfare(r: WelfareReading, label = ''): string[] {
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  const lines: string[] = [];
  const head = label ? `${label}: ` : '';
  lines.push(`${head}${r.m} households, ${pct(r.headline.share)} below one basket this year (${r.headline.poor})`);
  for (const c of WELFARE_CATEGORIES) {
    if (r.counts[c] === 0) continue;
    lines.push(`  ${c}: ${r.counts[c]} (${pct(r.shares[c])})`);
  }
  lines.push(`  poor and hungry this year: ${r.poorAndHungry}; not poor but owning nothing: ${r.invisibleAssetPoor}`);
  if (Number.isFinite(r.medianWealthBaskets)) {
    lines.push(`  median net worth: ${r.medianWealthBaskets.toFixed(2)} baskets`);
  }
  if (r.absent > 0) lines.push(`  not observed: ${r.absent}`);
  return lines;
}
