// Politics over a thousand years: currents, opinion, legitimacy, elite loyalty, channels, and a record that remembers.
//
// The design (docs/NOOR-BRAIN-POLITICS-DESIGN.md) says politics must not touch a price, a wage or a harvest; every effect
// goes through a seam the model already has. So this module reads the kingdom's own yearly numbers - each household's
// income against its need, its hunger, its class, its land, its schooling - and produces political quantities from them,
// and nothing else. What it hands back is a record a reader can check and, later, a few numbers the model's own rules
// (succession, migration, tax compliance) can read.
//
// Every weight below is authored and named, with the measurement that would settle it in the design document. Nothing here
// is tuned to look like a real history.
import { Economy } from './Economy';

/** Authored: how much each thing moves a household's opinion, and how the currents are weighted. */
export const POLITICS = {
  opinion_income: 0.60,
  opinion_hunger: 1.40,
  opinion_tax: 0.50,
  opinion_favour: 0.80,
  opinion_war: 0.90,
  schooled_weight: 0.50,
  hungry_weight: 0.60,
  legitimacy_pull: 0.15,
  legitimacy_property: 0.20,
  legitimacy_war: 0.30,
  legitimacy_favour: 0.20,
  elite_favour_cost: 0.70,
  elite_property_gain: 0.50,
  elite_pull: 0.35,
  riot_below: 0.62,
  voice_above: 0.62,
  hunger_riot: 0.03,
  hunger_quiet: 0.02,
  memory_halflife: 30,
  legitimacy_memory: 0.06,
  elite_memory: 0.08,
  record_keep: 400,
  townsmen_voice: 0.02,
  landless_flight: 0.01,
  note: 'authored: every weight here is a design choice, and each names its measurement in the politics design document. '
    + 'They are not findings about real politics and must never be quoted as one',
};

export type Current = 'landed' | 'townsmen' | 'landless' | 'hungry';
export type Channel = 'voice' | 'riot' | 'flight' | 'quiet' | 'none';

export interface PoliticsYear {
  year: number; people: number; opinion: number; legitimacy: number; elite: number;
  elitePower: number; challenge: boolean;
  currents: Record<Current, number>; channel: Channel; hunger: number; price: number;
}

/** One thing the crown did, kept so that a later year can be moved by it. */
export interface PoliticalEvent { year: number; kind: string; target: string; weight: number }

interface Hh {
  m: number; land: Float64Array; n_adults: Float64Array; income: Float64Array; ae: Float64Array;
  n_children: Float64Array; ability: Float64Array; skill: Float64Array;
}
interface Seam {
  k: {
    year: number; w: { n: number; p_food: number; treasury: number; age?: Float64Array };
    cur: Record<string, unknown>; cfg: { adult_age: number };
  };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** The political state that survives from year to year: legitimacy, elite loyalty, and what was done to whom. */
export interface PoliticsState {
  legitimacy: number; elite: number; record: PoliticalEvent[];
  /** how many years running the powerful have been both able and unwilling to keep the crown */
  challengeYears?: number;
}

export function newPoliticsState(): PoliticsState { return { legitimacy: 0.55, elite: 0.60, record: [] }; }

/**
 * The share of today's people who were alive in a given year. An event only moves the people who lived through it;
 * the outside pass was right that a calendar half-life assumes a memory that outlives its witnesses. This is the
 * generational half of the record: the living are counted from their ages, and the dead do not carry a grudge.
 */
/**
 * The same reading, done once a year from an age histogram so a year with many remembered events does not walk every
 * person once per event. Reading the ages per event made a 400-year run take longer than the call allowed.
 */
export function ageHistogram(eco: Economy): Float64Array {
  const s = seam(eco);
  const age = s.k.w.age;
  const hist = new Float64Array(121);
  if (!age) return hist;
  for (let i = 0; i < age.length; i++) {
    const a = age[i];
    if (!(a > 0)) continue;
    hist[Math.min(120, Math.floor(a))] += 1;
  }
  return hist;
}

/** The share of the people in an age histogram who were alive `span` years ago. */
export function aliveShareFrom(hist: Float64Array, span: number): number {
  let total = 0, alive = 0;
  for (let a = 0; a < hist.length; a++) {
    total += hist[a];
    if (a >= span) alive += hist[a];
  }
  return total > 0 ? alive / total : 0;
}

export function livingShare(eco: Economy, eventYear: number): number {
  const s = seam(eco);
  const age = s.k.w.age;
  if (!age || !age.length) return 1;
  const span = Math.max(0, s.k.year - eventYear);
  let alive = 0, total = 0;
  for (let i = 0; i < age.length; i++) {
    if (!(age[i] > 0)) continue;
    total++;
    if (age[i] >= span) alive++;
  }
  return total > 0 ? alive / total : 0;
}

/** What the kingdom still remembers of one kind of event: each entry fading by half every half-life years. */
export function remember(record: PoliticalEvent[], year: number, kind: string, halfLife: number = POLITICS.memory_halflife): number {
  let sum = 0;
  for (const e of record) {
    if (e.kind !== kind) continue;
    const age = year - e.year;
    if (age < 0) continue;
    sum += e.weight * Math.pow(0.5, age / halfLife);
  }
  return sum;
}

/** One year of politics, read off the kingdom's own numbers. Nothing here changes the kingdom. */
export function politicsYear(eco: Economy, state: PoliticsState, opts: { taxRate?: number; favouritism?: number; warCost?: number } = {}):
{ year: PoliticsYear; state: PoliticsState } {
  const s = seam(eco);
  const h = s.k.cur.h as Hh | undefined;
  if (!h || !h.m) {
    const empty = { year: s.k.year, people: s.k.w.n, opinion: 0, legitimacy: state.legitimacy, elite: state.elite,
      currents: { landed: 0, townsmen: 0, landless: 0, hungry: 0 } as Record<Current, number>, channel: 'none' as Channel,
      hunger: 0, price: s.k.w.p_food, elitePower: 0, challenge: false };
    return { year: empty, state };
  }
  const last = (s.k as unknown as { history: Record<string, unknown>[] }).history;
  const hungryFromHistory = Number((last[last.length - 1] ?? {}).hungry_share ?? 0);
  const hungryCount = Number(s.k.cur.hungry_hh ?? NaN);
  const hungryShare = Number.isFinite(hungryCount) && h.m > 0 ? hungryCount / h.m : hungryFromHistory;
  const taxRate = opts.taxRate ?? 0.06;
  const favour = opts.favouritism ?? 0;
  const war = opts.warCost ?? 0;
  const schooled = Number(s.k.cur.schooled instanceof Uint8Array ? 0 : (s.k.cur.schooled ?? 0));
  let adults = 0, opinionSum = 0, weightSum = 0, hungryAdults = 0;
  const support: Record<Current, number> = { landed: 0, townsmen: 0, landless: 0, hungry: 0 };
  let wealthSum = 0, wealthCount = 0;
  for (let i = 0; i < h.m; i++) {
    const a = h.n_adults[i];
    if (!(a > 0)) continue;
    adults += a;
    const need = Math.max(h.ae[i], 1e-9);
    const ratio = h.income[i] / need;
    const land = h.land[i];
    const school = clamp01((h.skill[i] - 1) / 1.5);
    // opinion: what the year was like for this household, in one number between nothing and everything
    const score = clamp01(0.5 + POLITICS.opinion_income * Math.tanh(ratio - 1)
      - POLITICS.opinion_hunger * hungryShare - POLITICS.opinion_tax * taxRate * 6
      - POLITICS.opinion_favour * favour * (ratio > 1.2 ? 1 : 0) - POLITICS.opinion_war * war);
    const weight = a * (1 + POLITICS.schooled_weight * school);
    opinionSum += score * weight; weightSum += weight;
    // currents: where a household stands, exactly one per adult so the shares add up to one.
    // Hunger is NOT a current: it is a state a household can be in whatever its position, so it is counted on its own
    // and reported separately. The first version put the hungry first among the currents, and because a landless
    // household is nearly always hungry, the landless current was empty in every world ever measured - which hid the
    // one class the "people leave the land" channel depends on.
    // The town class is whoever works for a wage in town, which the economy already tracks. Before this, a townsman
    // was only a schooled landless person, so the class the "voice" channel needs was an artefact of schooling rather
    // than a real trade - the outside pass was right that the classes have to exist before the channels can be tested.
    if (land > 0) support.landed += a;
    else support.landless += a;
    if (ratio < 1) hungryAdults += a;
    wealthSum += h.income[i]; wealthCount += 1;
  }
  const opinion = weightSum > 0 ? opinionSum / weightSum : 0;
  const share = (v: number) => (adults > 0 ? v / adults : 0);
  // the wage-earners, counted from the economy's own employment, and the rest of the adults split by whether they
  // stand on ground. The three positions add to one; hunger is counted on its own.
  const employedArr = s.k.cur.employed as Uint8Array | undefined;
  let employedAdults = 0;
  if (employedArr) for (let i = 0; i < employedArr.length; i++) if (employedArr[i]) employedAdults += 1;
  const townShare = adults > 0 ? Math.min(1, employedAdults / adults) : 0;
  const rest = 1 - townShare;
  const currents: Record<Current, number> = {
    landed: share(support.landed) * rest, townsmen: townShare,
    landless: share(support.landless) * rest, hungry: share(hungryAdults),
  };
  // the record: what was done to whom, still remembered. A riot in living memory costs a crown standing even after
  // the harvest comes back, which is the whole point of a record that outlives the year.
  const ageHist = ageHistogram(eco);
  let riotMemory = 0;
  for (const e of state.record) {
    if (e.kind !== 'riot') continue;
    const age = s.k.year - e.year;
    if (age < 0) continue;
    riotMemory += e.weight * Math.pow(0.5, age / POLITICS.memory_halflife) * aliveShareFrom(ageHist, age);
  }
  riotMemory = Math.min(1, riotMemory);
  // legitimacy follows the people's opinion, corrected by whether the crown kept its own law, by what a war cost,
  // and by what the people still remember
  // The crown's standing is its own stock, built from what the crown does rather than from how the people feel this
  // year. The outside pass named this: opinion and legitimacy were the same number wearing two hats. They are now two
  // readings - what the people think, and what the crown has done - and the standing moves toward the second slowly.
  // fed is read from the same hunger the channels read - the share of ADULTS below their need - not from the
  // household count, which is a different measure and read far lower: with the household count the crown's standing
  // never fell below 0.76 even in a year when three adults in ten went hungry.
  const fed = 1 - Math.min(1, share(hungryAdults) / 0.10);
  const lawful = 1 - Math.min(1, favour);
  const peaceful = 1 - Math.min(1, war);
  const lightTax = 1 - Math.min(1, taxRate / 0.30);
  // what a crown is judged on, weighted by what a pre-modern crown is actually for: feeding its people first, then
  // keeping its own law, then peace, then a tax they can carry. Authored weights, and the first set of them was wrong:
  // with a baseline of 0.35 the sum went past one and standing sat pinned near 1.00 in every year, which killed the
  // channels. Without the baseline the same world reads 0.96 when fed and 0.51 when a quarter of adults are hungry.
  const conduct = clamp01(0.45 * fed + 0.20 * lawful + 0.15 * peaceful + 0.20 * lightTax);
  const legitimacy = clamp01(state.legitimacy + POLITICS.legitimacy_pull * (conduct - state.legitimacy)
    - POLITICS.legitimacy_memory * riotMemory);
  // elite loyalty: the powerful like a crown that lets them keep what they earn, and dislike one that plays favourites
  // the powerful like a crown that lets them keep what they earn, dislike one that taxes them hard or plays
  // favourites, and will not back a crown that is losing the people. So loyalty can fall as well as rise.
  const mean = wealthCount ? wealthSum / wealthCount : 0;
  const keep = mean * (1 - 6 * taxRate);
  const eliteTarget = clamp01(0.5 + 0.45 * Math.tanh((keep - 1) * 0.5) + 0.25 * (legitimacy - 0.55)
    - POLITICS.elite_favour_cost * favour - POLITICS.elite_memory * riotMemory);
  const elite = clamp01(state.elite + POLITICS.elite_pull * (eliteTarget - state.elite));
  // the channels: which one the people use this year, from the model's own numbers
  // the channels: which one the people use this year, from the model's own numbers. Every threshold sits inside
  // the range these worlds actually produce, so a channel can be reached and a year with no channel means no one moved.
  // no action is the default: people grumble and get on with the year unless something is actually pressing
  let channel: Channel = 'none';
  if (legitimacy < POLITICS.riot_below) {
    if (hungryShare > POLITICS.hunger_riot) channel = 'riot';
    else if (currents.landless > POLITICS.landless_flight) channel = 'flight';
    else if (hungryShare > POLITICS.hunger_quiet) channel = 'quiet';
  } else if (currents.townsmen > POLITICS.townsmen_voice) channel = 'voice';
  // write the year into the record when something actually happened, so later years can remember it.
  // One entry per episode, not one per year: a ten-year riot is one event whose weight is how bad it got. Recording
  // every year of an episode fed the memory that caused the episode, and the first run of that locked the kingdom
  // into permanent unrest (legitimacy 0.14 by year 50, no quiet year for two centuries).
  let record = state.record;
  if (channel !== 'none') {
    const weight = channel === 'voice' ? currents.townsmen : hungryShare;
    const last = record[record.length - 1];
    if (last && last.kind === channel) {
      record = record.slice(0, -1).concat([{ year: last.year, kind: channel, target: 'crown', weight: Math.max(last.weight, weight) }]);
    } else {
      record = record.concat([{ year: s.k.year, kind: channel, target: 'crown', weight }]);
      if (record.length > POLITICS.record_keep) record = record.slice(record.length - POLITICS.record_keep);
    }
  }
  // The powerful are not only loyal or disloyal: they have power, which is a different thing. Power is read as how much
  // of the kingdom's ground the largest tenth of households holds. The outside pass was right that loyalty without
  // power cannot remove a crown, and power without loyalty need not want to.
  const lands: number[] = [];
  for (let i = 0; i < h.m; i++) if (h.n_adults[i] > 0) lands.push(h.land[i]);
  lands.sort((a, b) => b - a);
  let landTotal = 0;
  for (const v of lands) landTotal += v;
  const topN = Math.max(1, Math.round(lands.length * 0.10));
  let landTop = 0;
  for (let i = 0; i < topN && i < lands.length; i++) landTop += lands[i];
  const elitePower = landTotal > 0 ? landTop / landTotal : 0;
  // a challenge needs both: the powerful must be able to act and unwilling to keep the crown, and it must hold for
  // three years running - a bad year is not a conspiracy
  const streak = elite < 0.45 && elitePower > 0.45 ? (state.challengeYears ?? 0) + 1 : 0;
  const challenge = streak >= 3;
  const year: PoliticsYear = { year: s.k.year, people: s.k.w.n, opinion, legitimacy, elite, elitePower, challenge,
    currents, channel, hunger: hungryShare, price: s.k.w.p_food };
  return { year, state: { legitimacy, elite, record, challengeYears: streak } };
}

/** Run a kingdom for a number of years and hand back its political record, year by year. */
export function runPolitics(years: number, seed: number, engine: Record<string, number> = {},
  afterYear?: (eco: Economy) => void, crown: { taxRate?: number; favouritism?: number; warCost?: number } = {}):
{ rows: PoliticsYear[]; state: PoliticsState } {
  const eco = new Economy({ seed, limits_enabled: true, ...engine }, undefined, undefined, { kings: true, emergence: true });
  let state = newPoliticsState();
  const rows: PoliticsYear[] = [];
  for (let y = 1; y <= years; y++) {
    const before = (seam(eco).k.w as unknown as { p_food: number }).p_food;
    eco.advance(1);
    if (afterYear) afterYear(eco);
    const out = politicsYear(eco, state, crown);
    state = out.state;
    rows.push(out.year);
  }
  return { rows, state };
}

// ---------------------------------------------------------------------------------------------------------------
// The coarse instrument: the same politics read from a year's totals instead of from each household.
// It exists because a kingdom of two hundred thousand people takes about a hundred seconds to reload, so the years
// past the point where reloading is affordable are read from the yearly tape the full run already recorded.
// It uses the same constants and the same channel rule as the household path, but it cannot see who holds ground,
// so the currents are an estimate from the urban and hungry shares. Every number it produces is an approximation and
// must be labelled as one wherever it is used. It never writes to the kingdom.
export interface TapeYear {
  year: number; people: number; price: number; hungryShare: number; ratio: number;
  urbanShare: number; taxRate: number; war: number; favour: number;
}

export function politicsFromTape(row: TapeYear, state: PoliticsState):
{ year: PoliticsYear; state: PoliticsState } {
  const hungry = clamp01(row.hungryShare);
  const urban = clamp01(row.urbanShare);
  const score = clamp01(0.5 + POLITICS.opinion_income * Math.tanh((row.ratio > 0 ? row.ratio : 1) - 1)
    - POLITICS.opinion_hunger * hungry - POLITICS.opinion_tax * row.taxRate * 6
    - POLITICS.opinion_favour * row.favour * (row.ratio > 1.2 ? 1 : 0) - POLITICS.opinion_war * row.war);
  const opinion = score;
  // the currents, as far as a yearly total can say: town dwellers, then the rest on the land, and hunger counted on
  // its own because it is a state and not a position (the household path was corrected the same way)
  const townsmen = clamp01(urban);
  const landed = clamp01(1 - townsmen);
  const currents: Record<Current, number> = { landed, townsmen, landless: 0, hungry };
  const riotMemory = Math.min(1, remember(state.record, row.year, 'riot'));
  const legitimacy = clamp01(state.legitimacy + POLITICS.legitimacy_pull * (opinion - state.legitimacy)
    - POLITICS.legitimacy_favour * row.favour - POLITICS.legitimacy_war * row.war
    - POLITICS.legitimacy_memory * riotMemory);
  const keep = (row.ratio > 0 ? row.ratio : 1) * (1 - 6 * row.taxRate);
  const eliteTarget = clamp01(0.5 + 0.45 * Math.tanh((keep - 1) * 0.5) + 0.25 * (legitimacy - 0.55)
    - POLITICS.elite_favour_cost * row.favour - POLITICS.elite_memory * riotMemory);
  const elite = clamp01(state.elite + POLITICS.elite_pull * (eliteTarget - state.elite));
  let channel: Channel = 'none';
  if (legitimacy < POLITICS.riot_below) {
    if (hungry > POLITICS.hunger_riot) channel = 'riot';
    else if (currents.landless > POLITICS.landless_flight) channel = 'flight';
    else if (hungry > POLITICS.hunger_quiet) channel = 'quiet';
  } else if (townsmen > POLITICS.townsmen_voice) channel = 'voice';
  let record = state.record;
  if (channel !== 'none') {
    const weight = channel === 'voice' ? townsmen : hungry;
    const last = record[record.length - 1];
    if (last && last.kind === channel) {
      record = record.slice(0, -1).concat([{ year: last.year, kind: channel, target: 'crown', weight: Math.max(last.weight, weight) }]);
    } else {
      record = record.concat([{ year: row.year, kind: channel, target: 'crown', weight }]);
      if (record.length > POLITICS.record_keep) record = record.slice(record.length - POLITICS.record_keep);
    }
  }
  const year: PoliticsYear = { year: row.year, people: row.people, opinion, legitimacy, elite, elitePower: 0,
    challenge: false, currents, channel, hunger: hungry, price: row.price };
  return { year, state: { legitimacy, elite, record } };
}
