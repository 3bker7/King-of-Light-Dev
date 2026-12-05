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
  townsmen_voice: 0.02,
  landless_flight: 0.01,
  note: 'authored: every weight here is a design choice, and each names its measurement in the politics design document. '
    + 'They are not findings about real politics and must never be quoted as one',
};

export type Current = 'landed' | 'townsmen' | 'landless' | 'hungry';
export type Channel = 'voice' | 'riot' | 'flight' | 'quiet' | 'none';

export interface PoliticsYear {
  year: number; people: number; opinion: number; legitimacy: number; elite: number;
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
    year: number; w: { n: number; p_food: number; treasury: number };
    cur: Record<string, unknown>; cfg: { adult_age: number };
  };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** The political state that survives from year to year: legitimacy, elite loyalty, and what was done to whom. */
export interface PoliticsState { legitimacy: number; elite: number; record: PoliticalEvent[] }

export function newPoliticsState(): PoliticsState { return { legitimacy: 0.55, elite: 0.60, record: [] }; }

/** One year of politics, read off the kingdom's own numbers. Nothing here changes the kingdom. */
export function politicsYear(eco: Economy, state: PoliticsState, opts: { taxRate?: number; favouritism?: number; warCost?: number } = {}):
{ year: PoliticsYear; state: PoliticsState } {
  const s = seam(eco);
  const h = s.k.cur.h as Hh | undefined;
  if (!h || !h.m) {
    const empty = { year: s.k.year, people: s.k.w.n, opinion: 0, legitimacy: state.legitimacy, elite: state.elite,
      currents: { landed: 0, townsmen: 0, landless: 0, hungry: 0 } as Record<Current, number>, channel: 'none' as Channel,
      hunger: 0, price: s.k.w.p_food };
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
  let adults = 0, opinionSum = 0, weightSum = 0;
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
    // currents: a household leans where its own position points
    // exactly one current per adult, so the shares add up to one: the hungry first, then those with ground,
    // then the schooled landless (the townsmen), then the rest of the landless
    if (ratio < 1) support.hungry += a;
    else if (land > 0) support.landed += a;
    else if (school > 0.2) support.townsmen += a;
    else support.landless += a;
    wealthSum += h.income[i]; wealthCount += 1;
  }
  const opinion = weightSum > 0 ? opinionSum / weightSum : 0;
  const share = (v: number) => (adults > 0 ? v / adults : 0);
  const currents: Record<Current, number> = {
    landed: share(support.landed), townsmen: share(support.townsmen),
    landless: share(support.landless), hungry: share(support.hungry),
  };
  // legitimacy follows the people's opinion, corrected by whether the crown kept its own law and by what a war cost
  const legitimacy = clamp01(state.legitimacy + POLITICS.legitimacy_pull * (opinion - state.legitimacy)
    - POLITICS.legitimacy_favour * favour - POLITICS.legitimacy_war * war);
  // elite loyalty: the powerful like a crown that lets them keep what they earn, and dislike one that plays favourites
  // the powerful like a crown that lets them keep what they earn, dislike one that taxes them hard or plays
  // favourites, and will not back a crown that is losing the people. So loyalty can fall as well as rise.
  const mean = wealthCount ? wealthSum / wealthCount : 0;
  const keep = mean * (1 - 6 * taxRate);
  const eliteTarget = clamp01(0.5 + 0.45 * Math.tanh((keep - 1) * 0.5) + 0.25 * (legitimacy - 0.55)
    - POLITICS.elite_favour_cost * favour);
  const elite = clamp01(state.elite + POLITICS.elite_pull * (eliteTarget - state.elite));
  // the channels: which one the people use this year, from the model's own numbers
  // the channels: which one the people use this year, from the model's own numbers. Every threshold sits inside
  // the range these worlds actually produce, so a channel can be reached and a year with no channel means no one moved.
  let channel: Channel = 'none';
  if (legitimacy < POLITICS.riot_below) {
    if (hungryShare > POLITICS.hunger_riot) channel = 'riot';
    else if (currents.landless > POLITICS.landless_flight) channel = 'flight';
    else channel = 'quiet';
  } else if (currents.townsmen > POLITICS.townsmen_voice) channel = 'voice';
  const year: PoliticsYear = { year: s.k.year, people: s.k.w.n, opinion, legitimacy, elite, currents, channel,
    hunger: hungryShare, price: s.k.w.p_food };
  return { year, state: { legitimacy, elite, record: state.record } };
}

/** Run a kingdom for a number of years and hand back its political record, year by year. */
export function runPolitics(years: number, seed: number, engine: Record<string, number> = {},
  afterYear?: (eco: Economy) => void):
{ rows: PoliticsYear[]; state: PoliticsState } {
  const eco = new Economy({ seed, limits_enabled: true, ...engine }, undefined, undefined, { kings: true, emergence: true });
  let state = newPoliticsState();
  const rows: PoliticsYear[] = [];
  for (let y = 1; y <= years; y++) {
    const before = (seam(eco).k.w as unknown as { p_food: number }).p_food;
    eco.advance(1);
    if (afterYear) afterYear(eco);
    const out = politicsYear(eco, state, { warCost: 0 });
    state = out.state;
    rows.push(out.year);
  }
  return { rows, state };
}
