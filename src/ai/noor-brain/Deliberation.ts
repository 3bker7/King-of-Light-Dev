/**
 * Deliberation: how decisions come out of talk instead of a lone calculation.
 *
 * NEW FILE. Imports only helpers from NoorBrain. Deterministic.
 *
 * MECHANISMS AND SOURCES
 *  1. A group of people with different views settle on positions by weighing
 *     each other by standing, while each keeps a pull to their own first view
 *     (stubbornness). Friedkin and Johnsen 1990, "Social influence and opinions",
 *     J. Math. Sociology 15, https://doi.org/10.1080/0022250x.1990.9990069, which
 *     extends DeGroot 1974 (https://doi.org/10.1080/01621459.1974.10480137).
 *     x(t+1) = s * x(0) + (1-s) * sum_j W_ij x_j(t); W_ij is j's share of the standing
 *     in the room. The fixed point is the settled opinion; it is not always
 *     consensus (a stubborn person stays apart), which is the point.
 *  2. Persuasion by two routes: a person who stops to think weighs the argument
 *     (does it serve my interest, does it fit who I am); one who does not leans
 *     on who is speaking. Elaboration Likelihood, Petty and Cacioppo 1986,
 *     https://richardepetty.com/wp-content/uploads/2019/01/1986-advances-pettycacioppo.pdf.
 *     The chance of stopping to think comes from Thinking.thinkChance.
 *  3. Haggling: the price a pair settles on is set by patience, with each side's
 *     best alternative as a floor or ceiling. Rubinstein 1982 alternating offers,
 *     https://doi.org/10.2307/1912531; the outside option principle is Binmore,
 *     Rubinstein and Wolinsky 1986, https://doi.org/10.2307/2555382. Share to the
 *     first mover = (1 - d2) / (1 - d1 d2), d being each side's per-round patience.
 *  4. Saying one thing and doing another: under watching eyes people state the
 *     room's view (conformity and compliance, Cialdini and Goldstein 2004,
 *     https://doi.org/10.1146/annurev.psych.55.090902.142015); the gap between
 *     what is said and what is believed is felt as dissonance and slowly closes
 *     toward what was said (Festinger 1957, A Theory of Cognitive Dissonance).
 *  5. Voice, exit or loyalty before a petition: Hirschman 1970 (already used
 *     in NoorBrain's leaving decision).
 *
 * AUTHORED (design choice, not a measured result): ANCHOR_SPREAD, CONCESSION_BASE,
 * PATIENCE_FLOOR, PATIENCE_SPAN, DISSONANCE_RATE, CONFORMITY_MAX, PETITION_COST,
 * the weights inside persuade(). The forms are cited, the sizes are not.
 */

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number): number => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);

// ----------------------------------------------------------- opinion dynamics

export interface Member { id: number; opinion0: number; stubbornness: number; standing: number }

/** Settled opinions (-1..1) of everyone in the room, by id, and the rounds it took. */
export function settle(members: readonly Member[], maxRounds = 200, tol = 1e-9): { final: Map<number, number>; rounds: number } {
  let x = members.map((m) => m.opinion0);
  let rounds = 0;
  for (; rounds < maxRounds; rounds++) {
    const nx = members.map((m, i) => {
      let tot = 0, acc = 0;
      for (let j = 0; j < members.length; j++) {
        if (j === i) continue;
        const w = Math.max(0, members[j].standing) + 1e-9;
        tot += w; acc += w * x[j];
      }
      const social = tot > 0 ? acc / tot : x[i];
      const s = clamp(m.stubbornness, 0.02, 0.98); // never fully deaf, never fully a weathervane
      return s * m.opinion0 + (1 - s) * social;
    });
    let d = 0;
    for (let i = 0; i < x.length; i++) d = Math.max(d, Math.abs(nx[i] - x[i]));
    x = nx;
    if (d < tol) { rounds++; break; }
  }
  const final = new Map<number, number>();
  members.forEach((m, i) => final.set(m.id, x[i]));
  return { final, rounds };
}

/** The household's call: standing-weighted mean of settled opinions. Above zero means yes. */
export function householdCall(members: readonly Member[]): { call: number; yes: boolean; settled: Map<number, number> } {
  const { final } = settle(members);
  let tot = 0, acc = 0;
  for (const m of members) { const w = Math.max(0, m.standing) + 1e-9; tot += w; acc += w * (final.get(m.id) ?? 0); }
  const call = tot > 0 ? acc / tot : 0;
  return { call, yes: call > 0, settled: final };
}

// ----------------------------------------------------------------- persuasion

export interface Listener {
  /** chance this person actually stops to think now (Thinking.thinkChance) */
  thinks: number;
  stubbornness: number;
  /** power-distance dimension of the listener's culture, 0..1 (deference to standing) */
  powerDistance: number;
  opinion: number;
}
export interface Appeal {
  /** the position pushed, -1..1 */
  position: number;
  /** how good the argument is on its merits, 0..1 */
  quality: number;
  /** does it serve the listener's own interest, -1..1 */
  interestFit: number;
  /** does it fit who the listener is (faith, kin, craft), -1..1 */
  identityFit: number;
  /** speaker's standing, 0..1 */
  speakerStanding: number;
  /** listener's trust in the speaker, -1..1 */
  trust: number;
}

export function persuade(l: Listener, a: Appeal): { opinion: number; central: number; peripheral: number; reactance: boolean } {
  const e = clamp01(l.thinks);
  // central route: merit, scaled by interest and identity fit. A bad fit on identity causes reactance.
  const interest = (a.interestFit + 1) / 2;
  const identity = a.identityFit;
  const central = clamp01(a.quality) * interest * (identity < 0 ? 1 + identity : 1);
  // peripheral route: who is speaking, how far the listener defers, how far they trust
  const defer = clamp01(a.speakerStanding) * (0.5 + 0.5 * clamp01(l.powerDistance)) * clamp01((a.trust + 1) / 2);
  const pull = e * central + (1 - e) * defer;
  const gap = a.position - l.opinion;
  const reactance = identity < -0.5 && e > 0.5;
  const move = (1 - clamp(l.stubbornness, 0, 1)) * pull * gap * (reactance ? -0.5 : 1);
  return { opinion: clamp(l.opinion + move, -1, 1), central: e * central, peripheral: (1 - e) * defer, reactance };
}

// -------------------------------------------------------------------- haggling

export const ANCHOR_SPREAD = 0.35;   // authored: how far past the fair price each side opens
export const CONCESSION_BASE = 0.25; // authored: share of the gap given up per round at neutral patience
export const PATIENCE_FLOOR = 0.6;
export const PATIENCE_SPAN = 0.39;

/** Per-round patience d in (0.6, 0.99): the more urgent the need, the lower d. Authored map. */
export const patienceOf = (urgency: number): number => PATIENCE_FLOOR + PATIENCE_SPAN * (1 - clamp01(urgency));

export interface Side { reserve: number; patience: number; alternative: number }
export interface HaggleResult {
  deal: boolean;
  price: number;
  rounds: number;
  offers: { by: 'seller' | 'buyer'; price: number }[];
  /** the cited benchmark price (Rubinstein + outside options) the path converges toward */
  benchmark: number;
  why: string;
}

/**
 * Seller reserve = lowest price the seller accepts; buyer reserve = highest the
 * buyer pays. alternative = the best price each could get elsewhere (seller:
 * highest alternative buyer's price; buyer: lowest alternative price).
 */
export function haggle(seller: Side, buyer: Side, maxRounds = 30): HaggleResult {
  const lo = Math.max(seller.reserve, 0), hi = buyer.reserve;
  if (hi < lo) return { deal: false, price: 0, rounds: 0, offers: [], benchmark: NaN, why: 'no overlap: buyer will not pay what seller must have' };
  const ds = clamp(seller.patience, 0.01, 0.999), db = clamp(buyer.patience, 0.01, 0.999);
  const share = (1 - db) / (1 - ds * db); // seller moves first
  let bench = lo + share * (hi - lo);
  // outside option principle: an alternative binds only if it beats the split
  bench = clamp(bench, Math.max(lo, seller.alternative), Math.min(hi, buyer.alternative));
  if (Math.max(lo, seller.alternative) > Math.min(hi, buyer.alternative)) {
    return { deal: false, price: 0, rounds: 0, offers: [], benchmark: bench, why: 'an alternative on one side beats anything the other will give' };
  }
  const span = hi - lo;
  let sellerAsk = hi + ANCHOR_SPREAD * span;
  let buyerBid = lo - ANCHOR_SPREAD * span;
  const offers: HaggleResult['offers'] = [];
  const rateS = CONCESSION_BASE * (1.5 - ds), rateB = CONCESSION_BASE * (1.5 - db); // the impatient give faster
  for (let r = 1; r <= maxRounds; r++) {
    offers.push({ by: 'seller', price: sellerAsk });
    if (sellerAsk <= buyerBid + 1e-9 || sellerAsk <= hi && sellerAsk - buyerBid < 0.02 * Math.max(span, 1e-9)) {
      return { deal: true, price: clamp((sellerAsk + buyerBid) / 2, lo, hi), rounds: r, offers, benchmark: bench, why: 'offers met' };
    }
    offers.push({ by: 'buyer', price: buyerBid });
    // each concedes toward the benchmark, never past the other side's reserve
    sellerAsk = Math.max(bench, sellerAsk - rateS * (sellerAsk - bench) * 2);
    buyerBid = Math.min(bench, buyerBid + rateB * (bench - buyerBid) * 2);
    if (Math.abs(sellerAsk - buyerBid) < 0.02 * Math.max(span, 1e-9)) {
      offers.push({ by: 'seller', price: sellerAsk });
      return { deal: true, price: clamp((sellerAsk + buyerBid) / 2, lo, hi), rounds: r + 1, offers, benchmark: bench, why: 'offers met' };
    }
  }
  return { deal: false, price: 0, rounds: maxRounds, offers, benchmark: bench, why: 'ran out of patience before they met' };
}

// ------------------------------------------------------------------ say vs do

export const CONFORMITY_MAX = 0.8;  // authored: most a watched person bends what they say
export const DISSONANCE_RATE = 0.15; // authored: share of the say/believe gap that closes per month

/** What the person says in company, given what they believe and what the room believes. */
export function stated(privateOpinion: number, roomOpinion: number, watched: number, conformity: number): number {
  const c = CONFORMITY_MAX * clamp01(watched) * clamp01(conformity);
  return clamp((1 - c) * privateOpinion + c * roomOpinion, -1, 1);
}

/** Month step: belief drifts toward what the person kept saying. */
export function reduceDissonance(privateOpinion: number, saidOpinion: number): { opinion: number; dissonance: number } {
  const d = saidOpinion - privateOpinion;
  return { opinion: clamp(privateOpinion + DISSONANCE_RATE * d, -1, 1), dissonance: Math.abs(d) };
}

// ------------------------------------------------------------- voice, exit, loyalty

export type Recourse = 'voice' | 'exit' | 'loyalty';
export const PETITION_COST = 0.15; // authored: the standing a petitioner risks by asking in public

/**
 * Hirschman: voice when the person thinks speaking can work and cost is
 * bearable; exit when it cannot and there is somewhere to go; loyalty when
 * attached. Returns scores so the log can say why.
 */
export function chooseRecourse(p: { grievance: number; efficacy: number; standing: number; alternative: number; attachment: number }): { pick: Recourse; scores: Record<Recourse, number> } {
  const g = clamp01(p.grievance);
  const voice = g * clamp01(p.efficacy) * (1 - PETITION_COST * (1 - clamp01(p.standing)));
  const exit = g * (1 - clamp01(p.efficacy)) * clamp01(p.alternative);
  const loyalty = (1 - g) + g * clamp01(p.attachment) * 0.5;
  const scores = { voice, exit, loyalty };
  const pick = (Object.keys(scores) as Recourse[]).reduce((a, b) => (scores[b] > scores[a] ? b : a), 'loyalty' as Recourse);
  return { pick, scores };
}

// -------------------------------------------------------------------- petition

export interface Petition {
  id: number;
  petitioner: number;
  topic: string;
  /** size of what is asked, 0..1 */
  ask: number;
  grievance: number;
  backers: number[];
  /** 0..1 how weighty the case is */
  strength: number;
}

/**
 * Weight of a case: grievance, the petitioner's own standing, and the standing
 * of those who stand behind. Backers' weight is bounded so a crowd of nobodies
 * does not outweigh a respected few (standing, not headcount, carries).
 */
export function buildPetition(id: number, petitioner: Member, topic: string, ask: number, grievance: number, backers: readonly Member[]): Petition {
  const back = backers.reduce((a, b) => a + clamp01(b.standing), 0);
  const strength = clamp01(0.4 * clamp01(grievance) + 0.3 * clamp01(petitioner.standing) + 0.3 * (1 - Math.exp(-back)));
  return { id, petitioner: petitioner.id, topic, ask: clamp01(ask), grievance: clamp01(grievance), backers: backers.map((b) => b.id), strength };
}

/**
 * The ruler's answer. Only for an NPC ruler, where the model decides. For a
 * player king the model never decides: it returns advice with reasons and the
 * player chooses. `listens` is how far this ruler hears petitions (0..1).
 */
export function hearPetition(p: Petition, ruler: { listens: number; costOfGranting: number }, roll: number): { grant: boolean; reasons: string[] } {
  const score = p.strength * clamp01(ruler.listens) - clamp01(ruler.costOfGranting) * p.ask;
  const prob = clamp01(0.5 + score);
  return { grant: roll < prob, reasons: [`case weight ${p.strength.toFixed(2)}`, `ruler hears ${ruler.listens.toFixed(2)}`, `cost of granting ${ruler.costOfGranting.toFixed(2)} x ask ${p.ask.toFixed(2)}`, `chance ${prob.toFixed(2)}`] };
}
export function advisePetition(p: Petition, costOfGranting: number): { lean: 'grant' | 'partly' | 'refuse'; reasons: string[] } {
  const net = p.strength - clamp01(costOfGranting) * p.ask;
  const lean = net > 0.2 ? 'grant' : net > -0.1 ? 'partly' : 'refuse';
  return { lean, reasons: [`weight ${p.strength.toFixed(2)} against cost ${(costOfGranting * p.ask).toFixed(2)}`, p.backers.length + ' stand behind it', `refusing a strong case teaches people that voice is useless (Hirschman: they will leave instead)`] };
}
