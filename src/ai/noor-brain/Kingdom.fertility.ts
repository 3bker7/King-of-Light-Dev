/**
 * Kingdom.ts - the whole model run as one town that grows, and six small experiments that ask what breaks as it grows. NEW FILE.
 *
 * The kingdom research (docs/research/KINGDOM-GROWTH-*.txt) says a society grows by replacing the coordination that stopped scaling, not by
 * adding people. Its size bands are ChatGPT's own approximations, so here they are tested, not assumed: for each band one thing that should
 * break without the right coordination is run with and without it, over many seeds, and the result is whatever it is.
 *
 * What the experiments use is only what Ahmed's world already has. No councils, courts, schools or inspectors. The mechanisms are:
 *   A. kin who help a household that goes under       (band 5)     a household's own people, by transfer, money conserved
 *   B. a man's own memory of who cheated him           (band 30)    Failure.ts, private, his own, fading
 *   C. a complaint to the police office, kept against a man's papers at the population registry (band 150). Both are named by Ahmed.
 *      Partial: only some victims complain and only some men ask.
 *   D. the price a crowded trade pays                  (band 500)   Smith 1776, already in Life.ts
 *   E. kin in ANOTHER village                          (band 2000)  Life's `kin`, the village his people live in
 *   F. a boy may learn a trade other than his father's (band 10,000) Life's mentor and fit, against inheritance alone
 * All authored figures are marked CHOICE. The king is the player and appears nowhere here.
 */
import { eraHash, eraRng } from './Era';
import { VILLAGES, TRADES, tradeOf, villageOf, fitOfTrade, livelihoodOf, newborn, takeUpTrade, curiosityOf, wantFor, boredomTick, lookElsewhere, type LifeRecord, type VillageId, type TradeId } from './Life';
import type { Mind } from './Dialogue';
import { newMemory, rememberFailure, avoids, type FailureMemory } from './Failure';
import { craftYear, type CraftState } from './Craft';
import { hardshipOf, seasonOf } from './Hardship';
import { decideMove, SUBSISTENCE, MOVE_KINDS, type MoveKind, type OwnLife } from './Movement';
import { enterHousehold, homeAfterWedding } from './Courtship';
import { formHousehold, householdYear, mayHaveChildIn, purseOf, mouthsOf, monthlyCost, type Household } from './Household';
import { householdWantsChild } from './economy/EconomyKingdomGrowth';

export const rngOf = (seed: number): (() => number) => { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

// ===================================================================== A and E: a household that goes under, and who helps it
export type Aid = 'none' | 'local' | 'remote';
export interface RuinResult { households: number; ruined: number; ruinShare: number; aided: number; moved: number; conservedGap: number }
/**
 * N households of four mouths, each with a head in a trade. Each year his livelihood (less sickness, less a bad season) is credited, the keep
 * is debited, and a household whose purse falls below minus six months of its keep is ruined and goes. Kin groups of five households: 'local'
 * aid comes from group members in the SAME village, 'remote' from any member. A donor gives half of what he holds above two years' keep.
 * `seasons` false leaves only sickness. Money: every aid is a pair of ledger lines that sum to zero, and the gap is reported.
 */
export function householdRuin(seed: number, n: number, aid: Aid, seasons: boolean, years = 20): RuinResult {
  const r = rngOf(seed ^ 0x51ed); const hs: Array<{ rec: LifeRecord; h: Household; group: number; alive: boolean; ruined: boolean }> = [];
  const groups = Math.max(1, Math.ceil(n / 5));
  for (let i = 0; i < n; i++) {
    const group = Math.floor(i / 5);
    // a kin group lives in at most two villages: his own and his people's
    const v = VILLAGES[(group * 2 + (i % 2)) % 6].id; const vv = n <= 5 ? VILLAGES[group % 6].id : v;
    const b = newborn(i + 1, seed, 0, vv, null, null);
    b.rec.trade = takeUpTrade(b.rec, b.m, seed, null); b.rec.skill = 0.3 + r() * 0.5; b.rec.strength = 0.6 + r() * 0.4; b.m.age = 25 + Math.floor(r() * 20);
    // MEASURED FLAW, KEPT: the first version gave every household four mouths whatever its head earned, which contradicts the household's own
    // child gate and ruined 87% of households with or without kin (docs/NOOR-BRAIN-KINGDOM-GATE.md, first run). A household now has the
    // children its own head's livelihood carries with the 1.3 headroom the child gate demands, at most three, and six months' keep in the purse.
    const h: Household = { id: i + 1, head: b.rec.id, wife: -1, children: [], village: vv, formed: 0, ledger: [], owes: 0, transfers: [] };
    while (h.children.length < 3 && livelihoodOf(b.rec) * 12 >= 1.3 * (monthlyCost({ ...h, children: [...h.children, -9] }) * 12)) h.children.push(-1 - h.children.length);
    h.ledger.push({ year: 0, amount: monthlyCost(h) * 6, why: 'savings brought' });
    hs.push({ rec: b.rec, h, group, alive: true, ruined: false });
    (hs[i] as any).m = b.m;
  }
  let aided = 0, ruined = 0, moved = 0, gap = 0;
  for (let y = 1; y <= years; y++) {
    for (const x of hs) {
      if (!x.alive) continue; const m = (x as any).m as Mind; m.age++;
      const hd = hardshipOf(x.rec.trade, x.rec.village, x.rec.strength, m.age, seasons ? y : -1, seed, x.rec.id);
      const f = seasons ? hd.incomeFactor : (12 - hd.sickMonths) / 12;
      const income = Math.round(livelihoodOf(x.rec) * 12 * f), cost = monthlyCost(x.h) * 12;
      x.h.ledger.push({ year: y, amount: income, why: 'trade, less sickness and season' }, { year: y, amount: -cost, why: 'keep' });
      x.rec.strength = clamp01(x.rec.strength + (m.age < 30 ? 0.02 : m.age > 50 ? -0.03 : -0.005));
    }
    if (aid !== 'none') for (const x of hs) {
      if (!x.alive) continue; let deficit = -purseOf(x.h);
      if (deficit <= 0) continue;
      for (const d of hs) {
        if (deficit <= 0) break;
        if (!d.alive || d === x || d.group !== x.group || (aid === 'local' && d.rec.village !== x.rec.village)) continue;
        const spare = purseOf(d.h) - monthlyCost(d.h) * 24; if (spare <= 0) continue;
        const give = Math.min(deficit, Math.round(spare / 2)); if (give <= 0) continue;
        d.h.ledger.push({ year: y, amount: -give, why: 'gave to kin' }); x.h.ledger.push({ year: y, amount: give, why: 'helped by kin' });
        deficit -= give; aided++; if (d.rec.village !== x.rec.village) moved += give;
      }
    }
    for (const x of hs) if (x.alive && purseOf(x.h) < -monthlyCost(x.h) * 6) { x.alive = false; x.ruined = true; ruined++; }
  }
  for (const x of hs) { const g = x.h.ledger.filter((l) => l.why === 'gave to kin').reduce((s, l) => s + l.amount, 0) + x.h.ledger.filter((l) => l.why === 'helped by kin').reduce((s, l) => s + l.amount, 0); gap += g; }
  return { households: n, ruined, ruinShare: ruined / n, aided, moved, conservedGap: Math.abs(gap) };
}

// ===================================================================== B and C: cheating, memory and the registry
export type Dealing = 'none' | 'memory' | 'memory+registry';
export interface DealResult { n: number; cheaterEdge: number; honestLossRate: number; knownShare: number; dealsPerMan: number; refusedShare: number; complaints: number; queries: number }
export const CHEATERS = 0.15; // share of men who cheat a stranger (CHOICE)
export const MEETINGS = 4; // dealings a man is offered a year (CHOICE)
export const REPORT_RATE = 0.6, QUERY_RATE = 0.5; // a victim goes to the police office 6 times in 10; a man asks the registry 5 times in 10 (CHOICES)
const BETRAYAL = 1.0; // being cheated weighs enough to avoid the man at once (CHOICE)
/**
 * N men, each offered MEETINGS dealings a year with men drawn from the whole town, for twenty years. An honest dealing pays both +1. A
 * cheater who deals with an honest man takes +2 and the honest man loses 1; two cheaters pay nothing. A man may refuse a dealing: from his
 * own memory (B), and from the registry's count of complaints against the other man (C, partial). A cheater never refuses. A man's
 * information is his own memory and, at most, a complaint count: he is never given the other man's type.
 */
export function dealing(seed: number, n: number, mode: Dealing, years = 20, betrayal = BETRAYAL): DealResult {
  const r = rngOf(seed ^ 0xd3a1);
  const cheat = Array.from({ length: n }, () => r() < CHEATERS); const cur = Array.from({ length: n }, () => r());
  const mem: FailureMemory[] = Array.from({ length: n }, () => newMemory()); const pay = new Array(n).fill(0); const deals = new Array(n).fill(0);
  const complaints = new Array(n).fill(0); let offered = 0, refused = 0, honestDeals = 0, honestCheated = 0, nComplaints = 0, nQueries = 0;
  for (let y = 1; y <= years; y++) {
    const day = y * 365;
    for (let a = 0; a < n; a++) for (let k = 0; k < MEETINGS; k++) {
      let b = Math.floor(r() * n); if (b === a) b = (b + 1) % n; offered++;
      const aRefuses = !cheat[a] && mode !== 'none' && (avoids(mem[a], 'person', String(b), day, cur[a]) || (mode === 'memory+registry' && r() < QUERY_RATE && (nQueries++, complaints[b] >= 1)));
      const bRefuses = !cheat[b] && mode !== 'none' && (avoids(mem[b], 'person', String(a), day, cur[b]) || (mode === 'memory+registry' && r() < QUERY_RATE && (nQueries++, complaints[a] >= 1)));
      if (aRefuses || bRefuses) { refused++; continue; }
      deals[a]++; deals[b]++;
      const victim = cheat[a] && !cheat[b] ? b : cheat[b] && !cheat[a] ? a : -1; const crook = victim === -1 ? -1 : victim === a ? b : a;
      if (victim >= 0) {
        pay[victim] -= 1; pay[crook] += 2; honestDeals++; honestCheated++;
        rememberFailure(mem[victim], 'person', String(crook), day, betrayal);
        if (mode === 'memory+registry' && r() < REPORT_RATE) { complaints[crook]++; nComplaints++; }
      } else if (!cheat[a] && !cheat[b]) { pay[a] += 1; pay[b] += 1; honestDeals++; }
    }
  }
  const mean = (idx: number[]) => idx.reduce((s, i) => s + pay[i], 0) / Math.max(1, idx.length);
  const ch = [...cheat.keys()].filter((i) => cheat[i]), ho = [...cheat.keys()].filter((i) => !cheat[i]);
  const crooks = ch.length || 1;
  const known = ho.reduce((s, i) => s + new Set(mem[i].items.filter((f) => f.kind === 'person').map((f) => f.key)).size, 0) / ho.length / crooks;
  return { n, cheaterEdge: mean(ch) / Math.max(0.01, mean(ho)), honestLossRate: honestCheated / Math.max(1, honestDeals), knownShare: known, dealsPerMan: deals.reduce((s, x) => s + x, 0) / n, refusedShare: refused / offered, complaints: nComplaints, queries: nQueries };
}

// ===================================================================== D: a trade fills up
export interface CrowdResult { n: number; topShare: number; entropy: number }
/** N boys choose a trade one after another, each seeing only his own village's mix (partial). `price` false hides it: nobody sees a crowd. */
export function tradeCrowding(seed: number, n: number, price: boolean): CrowdResult {
  const r = rngOf(seed ^ 0xc0de); const mix = new Map<VillageId, Partial<Record<TradeId, number>>>(); const men = new Map<VillageId, number>();
  for (const v of VILLAGES) { mix.set(v.id, {}); men.set(v.id, 0); }
  for (let i = 0; i < n; i++) {
    const v = VILLAGES[Math.floor(r() * 6)].id; const b = newborn(i + 1, seed, 0, v, null, null);
    const t = takeUpTrade(b.rec, b.m, seed, null, null, price ? { ...mix.get(v) } : {}, price ? men.get(v)! : 0);
    mix.get(v)![t] = (mix.get(v)![t] ?? 0) + 1; men.set(v, men.get(v)! + 1);
  }
  let top = 0, ent = 0; for (const v of VILLAGES) { const m = mix.get(v.id)!, c = Object.values(m) as number[]; const tot = c.reduce((a, b) => a + b, 0) || 1; top += Math.max(0, ...c) / tot; }
  const all = TRADES.map((t) => [...mix.values()].reduce((s, m) => s + (m[t.id] ?? 0), 0)); const tot = all.reduce((a, b) => a + b, 0) || 1;
  for (const c of all) if (c > 0) ent -= (c / tot) * Math.log(c / tot);
  return { n, topShare: top / 6, entropy: ent / Math.log(TRADES.length) };
}

// ===================================================================== F: who a boy may become
export interface LockResult { n: number; fatherSon: number; top20Stay: number }
/** Sons take their trade by `open` (his own fit and wants, a mentor's) or by inheritance alone. Reported: the correlation of father's and son's livelihood, and how many sons of the richest fifth stay in it. */
export function classLock(seed: number, n: number, open: boolean): LockResult {
  const r = rngOf(seed ^ 0xf00d); const fathers: LifeRecord[] = [], sons: LifeRecord[] = [];
  for (let i = 0; i < n; i++) {
    const v = VILLAGES[Math.floor(r() * 6)].id; const f = newborn(i + 1, seed, 0, v, null, null); f.rec.trade = takeUpTrade(f.rec, f.m, seed, null); f.rec.skill = 0.2 + r() * 0.7; f.rec.strength = 0.8;
    const s = newborn(n + i + 1, seed, 1, v, f.m, null); s.rec.father = f.rec.id;
    s.rec.trade = open ? takeUpTrade(s.rec, s.m, seed, f.rec.trade, null) : f.rec.trade;
    // a son starts where his father's skill and trade can teach him: half of the father's skill, plus what he learns
    s.rec.skill = clamp01(f.rec.skill * 0.5 + r() * 0.4); s.rec.strength = 0.8; fathers.push(f.rec); sons.push(s.rec);
  }
  const fi = fathers.map((x) => livelihoodOf(x)), si = sons.map((x) => livelihoodOf(x));
  const rank = (xs: number[]) => { const o = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const out = new Array(xs.length); o.forEach(([, i], k) => (out[i] = k / xs.length)); return out as number[]; };
  const a = rank(fi), b = rank(si); const ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n;
  let cov = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { cov += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; }
  const top = a.map((x, i) => (x >= 0.8 ? i : -1)).filter((i) => i >= 0); const stay = top.filter((i) => b[i] >= 0.8).length / Math.max(1, top.length);
  return { n, fatherSon: cov / Math.sqrt(va * vb || 1), top20Stay: stay };
}

// ===================================================================== the whole town
export interface Opts { seed: number; n: number; years: number; hardship: boolean; memory: boolean; kinAid: boolean; /** a man's own repeated failures may give him a reason to leave (default on) */ steer?: boolean; /** 'household' is the old purse rule; 'fertility' is the two-stage rule (EconomyFertility then EconomyBirthAuthorisation) */ growth?: 'household' | 'fertility' }
interface P { rec: LifeRecord; m: Mind; female: boolean; mem: FailureMemory; craft: CraftState; hid: number | null; dad: Mind | null; mum: Mind | null; since: Record<MoveKind, number>; wealth: number; living: number; alive: boolean }
export interface Year { year: number; pop: number; births: number; deaths: number; moves: number; entries: number; faded: number; journeys: number; vetoes: number; returnsAfterDecay: number; badFailures: number }
/** The exposure audit: chances, then actions, then outcomes. A zero in 'chances' means the case went UNTESTED in this run, not that the mechanism failed. */
export interface Audit {
  moveDecisions: number; steerMoves: number; /* moves whose reason was his own repeated failure here */ /* men whose own rule said move */ chancesRevisit: number; /* of those, a candidate place he remembers failing in (any weight) */ chancesRevisitLive: number; /* the memory still above the avoid line */ blocked: number; wentAnyway: number;
  householdYears: number; belowEssentials: number; /* household-years with the purse under zero */ withKinWhoCould: number; /* of those, a kin household with spare above two years' keep */ aidGiven: number; ruinedAfter: number;
}
export interface Kingdom {
  audit: Audit;
  years: Year[]; people: P[]; houses: Household[]; ages: number[]; wants: Record<string, number>; wealthGini: number; movedQuintile: number;
  entriesByVillageYear: number[][]; livingMenSilver: number[]; ruined: number; deficitHouseholds: number; startPop: number; endPop: number; births: number; deaths: number; knownOthers: number[];
}
export const giniOf = (xs: number[]): number => { const a = [...xs].sort((x, y) => x - y), n = a.length, s = a.reduce((p, q) => p + q, 0); if (!n || s <= 0) return 0; let c = 0; a.forEach((x, i) => (c += (i + 1) * x)); return (2 * c) / (n * s) - (n + 1) / n; };

export function runKingdom(o: Opts): Kingdom {
  const r = rngOf(o.seed ^ 0xabc); let nextId = 0; const people: P[] = []; const byId = new Map<number, P>();
  const none = () => Object.fromEntries(MOVE_KINDS.map((k) => [k, 9])) as Record<MoveKind, number>;
  const add = (female: boolean, village: VillageId, age: number, father: Mind | null, mother: Mind | null, year: number): P => {
    const b = newborn(++nextId, o.seed, year, village, father, mother); b.m.age = age; b.m.female = female; b.m.standing = clamp01(0.1 + r() * 0.5);
    const p: P = { rec: b.rec, m: b.m, female, mem: newMemory(), craft: { skill: 0, peak: 0 }, hid: null, dad: father, mum: mother, since: none(), wealth: 0, living: 0, alive: true };
    people.push(p); byId.set(p.rec.id, p); return p;
  };
  const started = (p: P) => { p.rec.trade = takeUpTrade(p.rec, p.m, o.seed, null); p.rec.skill = 0.2 + r() * 0.5; p.craft = { skill: p.rec.skill, peak: p.rec.skill }; p.rec.curiosity = curiosityOf(p.m, o.seed); p.rec.kin = VILLAGES[Math.floor(r() * 6)].id; };
  const half = Math.max(2, Math.floor(o.n / 2));
  for (let i = 0; i < half; i++) { const p = add(false, VILLAGES[Math.floor(r() * 6)].id, 18 + Math.floor(r() * 22), null, null, 0); started(p); p.dad = { ...p.m, id: 9e6 + i, age: p.m.age + 25 }; p.mum = { ...p.m, id: 9.5e6 + i, age: p.m.age + 23, female: true }; }
  for (let i = 0; i < half; i++) { const p = add(true, VILLAGES[Math.floor(r() * 6)].id, 16 + Math.floor(r() * 18), null, null, 0); p.rec.kin = p.rec.village; }
  const startPop = people.length; const houses: Household[] = []; const hOf = new Map<number, Household>(); let hid = 0;
  const audit: Audit = { moveDecisions: 0, steerMoves: 0, chancesRevisit: 0, chancesRevisitLive: 0, blocked: 0, wentAnyway: 0, householdYears: 0, belowEssentials: 0, withKinWhoCould: 0, aidGiven: 0, ruinedAfter: 0 }; const years: Year[] = []; const entriesByVillageYear: number[][] = []; let totalBirths = 0, totalDeaths = 0, ruined = 0; const quint0 = new Map<number, number>();
  const visits: Partial<Record<VillageId, number>> = {};
  for (let y = 1; y <= o.years; y++) {
    const day = y * 365; let births = 0, deaths = 0, moves = 0, entries = 0, faded = 0, journeys = 0, vetoes = 0, returns = 0, badFail = 0; for (const k of Object.keys(visits)) delete visits[k as VillageId];
    const live = people.filter((p) => p.alive);
    const mixByV = new Map<VillageId, Partial<Record<TradeId, number>>>(); const menByV = new Map<VillageId, number>(); const girlsByV = new Map<VillageId, P[]>();
    for (const v of VILLAGES) { mixByV.set(v.id, {}); menByV.set(v.id, 0); girlsByV.set(v.id, []); }
    for (const p of live) { p.m.age++; if (!p.female && p.m.age >= 14) { const m = mixByV.get(p.rec.village)!; m[p.rec.trade] = (m[p.rec.trade] ?? 0) + 1; menByV.set(p.rec.village, menByV.get(p.rec.village)! + 1); } if (p.female && !p.hid && p.m.age >= 15 && p.m.age <= 40) girlsByV.get(p.rec.village)!.push(p); }
    for (const v of VILLAGES) { const here = live.filter((p) => p.rec.village === v.id && p.m.age >= 14), crowd: Record<string, number> = {}; for (const p of here) crowd[p.rec.want] = (crowd[p.rec.want] ?? 0) + 1; for (const p of here) p.rec.want = wantFor(p.rec, p.m, o.seed, crowd as never, here.length); }
    for (const p of live) { // deaths
      const a = p.m.age, q = eraRng(eraHash(p.rec.id, o.seed, 6000 + y))();
      const die = a < 5 ? q < 0.03 : a < 50 ? q < 0.004 : a > 55 ? q < Math.pow((a - 50) / 40, 3) * 0.5 : q < 0.01;
      if (die) { p.alive = false; deaths++; const h = p.hid !== null ? hOf.get(p.hid) : undefined; if (h) { if (h.head === p.rec.id) { houses.splice(houses.indexOf(h), 1); hOf.delete(h.id); if (h.wife !== null) { const w = byId.get(h.wife); if (w) { w.hid = null; w.rec.married = false; } } } else if (h.wife === p.rec.id) { h.wife = null; const hd = byId.get(h.head); if (hd) { hd.rec.married = false; hd.since.household = 0; } } } }
    }
    const men = live.filter((p) => p.alive && !p.female);
    for (const p of people) for (const k of MOVE_KINDS) p.since[k]++;
    const vc = new Array(6).fill(0);
    for (const p of men) {
      if (p.m.age < 14) continue;
      if (p.m.age === 14 && p.craft.peak === 0) { const dad = p.dad ? { id: 0 } : null; void dad; p.rec.trade = takeUpTrade(p.rec, p.m, o.seed, null, null, mixByV.get(p.rec.village)!, menByV.get(p.rec.village)!); p.craft = { skill: 0.05, peak: 0.05 }; }
      const here = menByV.get(p.rec.village)! || 1; const share = (mixByV.get(p.rec.village)![p.rec.trade] ?? 0) / here;
      const hd = o.hardship ? hardshipOf(p.rec.trade, p.rec.village, p.rec.strength, p.m.age, y, o.seed, p.rec.id) : { sickMonths: 0, season: seasonOf(p.rec.village, -1, o.seed), incomeFactor: 1 };
      const monthly = Math.round(livelihoodOf(p.rec, share) * hd.incomeFactor); p.living = monthly;
      const before = p.craft.skill; if (p.m.age < 65) { p.craft = craftYear(p.craft, tradeOf(p.rec.trade).learns, p.m.age, 12 - hd.sickMonths, p.m.age < 19); p.rec.skill = p.craft.skill; if (p.craft.skill < before - 1e-9) faded++; }
      p.rec.strength = clamp01(p.rec.strength + (p.m.age < 30 ? 0.02 : p.m.age > 50 ? -0.03 * (tradeOf(p.rec.trade).pay < 50 ? 1.3 : 1) : -0.005));
      for (let mo = 0; mo < 12; mo++) { boredomTick(p.rec, 1); }
      const j = lookElsewhere(p.rec, visits); if (j) { visits[j.to] = (visits[j.to] ?? 0) + 1; journeys++; }
      if (o.memory && monthly < SUBSISTENCE) { rememberFailure(p.mem, 'place', p.rec.village, day); rememberFailure(p.mem, 'trade', p.rec.trade, day); badFail++; }
      const h = p.hid !== null ? hOf.get(p.hid) : undefined; const need = ({ learning: 'scribe', trade: 'porter', standing: 'jewel' } as Record<string, TradeId>)[p.rec.want];
      const L: OwnLife = { age: p.m.age, tradeCarriedHere: villageOf(p.rec.village).suits.includes(p.rec.trade), fitHere: fitOfTrade(p.rec.village, p.rec.trade), crowdShareHere: share, strength: p.rec.strength, skill: p.rec.skill, income: monthly, expenses: h ? monthlyCost(h) : 8, wealth: h ? purseOf(h) : p.wealth, standing: p.m.standing, married: !!h && h.wife !== null, inFathersHouse: p.m.age < 22 && !h, hasWork: true, wantReachable: need ? villageOf(p.rec.village).suits.includes(need) : true, wantPlaceChanged: false, kinElsewhere: p.rec.kin !== p.rec.village, spouseDies: false, curiosity: p.rec.curiosity, boredom: p.rec.boredom, yearsSince: p.since, draw: eraRng(eraHash(p.rec.id, o.seed, 5000 + y))(), failedHereAgain: o.memory && o.steer !== false && avoids(p.mem, 'place', p.rec.village, day, p.rec.curiosity) };
      const d = decideMove('village', L);
      if (d.moves) {
        const options = VILLAGES.filter((v) => v.id !== p.rec.village && v.suits.includes(p.rec.trade)).sort((a, b) => (menByV.get(a.id)! - menByV.get(b.id)!) || b.room - a.room);
        audit.moveDecisions++; if (L.failedHereAgain && d.reason?.startsWith('he has failed here')) audit.steerMoves++;
        const remembered = options.filter((v) => p.mem.items.some((f) => f.kind === 'place' && f.key === v.id));
        if (remembered.length) { audit.chancesRevisit++; if (remembered.some((v) => avoids(p.mem, 'place', v.id, day, p.rec.curiosity))) audit.chancesRevisitLive++; }
        const open = options.filter((v) => !(o.memory && avoids(p.mem, 'place', v.id, day, p.rec.curiosity)));
        if (open.length < options.length) audit.blocked++; else if (remembered.length) audit.wentAnyway++;
        if (options.length && open.length < options.length) vetoes++;
        const to = open[0];
        if (to) { const from = p.rec.village; if (p.mem.items.some((f) => f.kind === 'place' && f.key === to.id)) returns++; p.rec.village = to.id; p.since.village = 0; moves++; if (o.memory) rememberFailure(p.mem, 'place', from, day); if (h) { h.village = to.id; const w = h.wife !== null ? byId.get(h.wife) : null; if (w) w.rec.village = to.id; for (const c of h.children) { const cc = byId.get(c); if (cc) cc.rec.village = to.id; } } }
      }
      if (!h) p.wealth = Math.max(0, p.wealth + monthly * 12 - 96);
    }
    // marriage: the household rule, then the courtship
    for (const p of men) {
      if (p.hid !== null || p.m.age < 18 || p.m.age > 55 || p.living <= 0) continue;
      const girls = girlsByV.get(p.rec.village)!; if (!girls.length) continue;
      const bride = girls[girls.length - 1];
      const L: OwnLife = { age: p.m.age, tradeCarriedHere: true, fitHere: 1, crowdShareHere: 0.1, strength: p.rec.strength, skill: p.rec.skill, income: p.living, expenses: 8, wealth: p.wealth, standing: p.m.standing, married: false, inFathersHouse: p.m.age < 22, hasWork: true, wantReachable: true, wantPlaceChanged: false, kinElsewhere: false, spouseDies: false, curiosity: p.rec.curiosity, boredom: 0, yearsSince: p.since, draw: eraRng(eraHash(p.rec.id, o.seed, 8000 + y))() };
      const e = enterHousehold(L, p.rec, p.m, p.dad, p.mum, bride.rec, bride.m, 0.6, o.seed);
      if (e.stage === 'no reason') continue; p.since.household = 0; if (e.ask) p.m.standing = Math.max(0, p.m.standing - e.ask.costInStanding);
      if (e.stage !== 'entered') continue; girls.pop();
      const home = homeAfterWedding(p.rec, bride.rec); p.rec.married = bride.rec.married = true; p.rec.village = bride.rec.village = home.home;
      const h = formHousehold(++hid, p.rec, bride.rec, home.home, y, e.ask!.bridewealth); houses.push(h); hOf.set(h.id, h); p.hid = bride.hid = h.id; entries++; vc[VILLAGES.findIndex((v) => v.id === home.home)]++;
    }
    for (const h of [...houses]) {
      const hd = byId.get(h.head)!; if (!hd.alive) continue; const hardship = o.hardship ? hardshipOf(hd.rec.trade, hd.rec.village, hd.rec.strength, hd.m.age, y, o.seed, hd.rec.id) : null;
      const inc = livelihoodOf(hd.rec) * 12; householdYear(h, hd.rec, y);
      if (hardship) h.ledger.push({ year: y, amount: -Math.round(inc * (1 - hardship.incomeFactor)), why: 'sickness and the season' });
      audit.householdYears++;
      if (purseOf(h) < 0) { audit.belowEssentials++; if (houses.some((d) => d !== h && purseOf(d) - monthlyCost(d) * 24 > 0 && (byId.get(d.head)!.rec.kin === hd.rec.kin || byId.get(d.head)!.rec.village === hd.rec.village))) audit.withKinWhoCould++; }
      const purseBeforeAid = purseOf(h);
      if (o.kinAid && purseOf(h) < 0) for (const d of houses) {
        if (purseOf(h) >= 0) break; if (d === h) continue; const dh = byId.get(d.head)!; if (dh.rec.kin !== hd.rec.kin && dh.rec.village !== hd.rec.village) continue;
        const spare = purseOf(d) - monthlyCost(d) * 24; if (spare <= 0) continue; const give = Math.min(-purseOf(h), Math.round(spare / 2)); if (give <= 0) continue;
        d.ledger.push({ year: y, amount: -give, why: 'gave to kin' }); h.ledger.push({ year: y, amount: give, why: 'helped by kin' });
      }
      if (purseOf(h) > purseBeforeAid) audit.aidGiven++;
      if (purseOf(h) < -monthlyCost(h) * 6) { audit.ruinedAfter++; houses.splice(houses.indexOf(h), 1); hOf.delete(h.id); hd.hid = null; hd.rec.married = false; if (h.wife !== null) { const w = byId.get(h.wife); if (w) { w.hid = null; w.rec.married = false; } } ruined++; continue; }
      const growthRule = o.growth ?? 'household';
      let takeChild: boolean;
      if (growthRule === 'fertility') {
        const wife = h.wife !== null ? byId.get(h.wife) : null;
        const ages = new Array(91).fill(0);
        for (const p2 of people) if (p2.alive && p2.m.age <= 90) ages[p2.m.age]++;
        const aliveNow = people.filter((p2) => p2.alive).length;
        const d = householdWantsChild('K', y, {
          householdId: h.id,
          wife: wife && wife.alive ? { personId: wife.rec.id, ageYears: wife.m.age } : null,
          purse: purseOf(h),
          monthlyCost: monthlyCost(h),
          annualIncome: livelihoodOf(hd.rec) * 12,
          mouths: mouthsOf(h),
          workers: (h.wife !== null ? 1 : 0) + (hd.m.age >= 16 && hd.m.age <= 64 ? 1 : 0),
          freeDwellings: null,
          openJobs: aliveNow,
          ageHistogram: ages,
          population: aliveNow,
        });
        takeChild = d.take;
        audit.fertilityDraws = (audit.fertilityDraws ?? 0) + 1;
        if (!d.take) audit.fertilityRefused = (audit.fertilityRefused ?? 0) + 1;
      } else {
        takeChild = mayHaveChildIn(h, hd.rec, hd.m, y).take;
      }
      if (takeChild) { const w = h.wife !== null ? byId.get(h.wife) : null; const kid = add(eraRng(eraHash(nextId + 1, o.seed, y))() < 0.5, h.village, 0, hd.m, w ? w.m : null, y); kid.rec.village = h.village; kid.rec.kin = hd.rec.kin; kid.rec.father = hd.rec.id; kid.rec.curiosity = curiosityOf(kid.m, o.seed); h.children.push(kid.rec.id); hd.rec.children.push(kid.rec.id); births++; }
    }
    totalBirths += births; totalDeaths += deaths; entriesByVillageYear.push(vc);
    years.push({ year: y, pop: people.filter((p) => p.alive).length, births, deaths, moves, entries, faded, journeys, vetoes, returnsAfterDecay: returns, badFailures: badFail });
    if (y === Math.floor(o.years / 2)) { const ws = people.filter((p) => p.alive && !p.female && p.m.age >= 20).map((p) => p.hid !== null ? purseOf(hOf.get(p.hid)!) : p.wealth); const s = [...ws].sort((a, b) => a - b); people.filter((p) => p.alive && !p.female && p.m.age >= 20).forEach((p) => quint0.set(p.rec.id, Math.min(4, Math.floor((s.indexOf(p.hid !== null ? purseOf(hOf.get(p.hid)!) : p.wealth) / Math.max(1, s.length)) * 5)))); }
  }
  const alive = people.filter((p) => p.alive); const adults = alive.filter((p) => !p.female && p.m.age >= 20);
  const wealthOf = (p: P) => (p.hid !== null && hOf.get(p.hid) ? purseOf(hOf.get(p.hid)!) : p.wealth); const ws = adults.map(wealthOf); const sorted = [...ws].sort((a, b) => a - b);
  let changed = 0, seen = 0; for (const p of adults) { if (!quint0.has(p.rec.id)) continue; seen++; const q = Math.min(4, Math.floor((sorted.indexOf(wealthOf(p)) / Math.max(1, sorted.length)) * 5)); if (q !== quint0.get(p.rec.id)) changed++; }
  const wants: Record<string, number> = {}; for (const p of alive.filter((x) => x.m.age >= 14)) wants[p.rec.want] = (wants[p.rec.want] ?? 0) + 1;
  const knownOthers = adults.map((p) => new Set(p.mem.items.map((f) => f.key)).size);
  return { audit, years, people, houses, ages: alive.map((p) => p.m.age), wants, wealthGini: giniOf(ws.map((x) => Math.max(0, x))), movedQuintile: seen ? changed / seen : 0, entriesByVillageYear, livingMenSilver: adults.map((p) => p.living), ruined, deficitHouseholds: houses.filter((h) => purseOf(h) < 0).length, startPop, endPop: alive.length, births: totalBirths, deaths: totalDeaths, knownOthers };
}

// ===================================================================== guaranteed-chance scenarios (the eligible chance is built in)
export interface RevisitScenario { men: number; wouldGoOff: number; blockedDay0: number; blockedAfter1y: number; blockedAfter3y: number; neverBlockedOtherPlaces: number; falseBlocks: number }
/**
 * Every man has just failed three times in the one village his own rule now sends him to (no work for his trade where he stands, and that
 * village is the only one that carries it). With memory on he should be blocked while the memory is live and free to go once it has faded;
 * with memory off he goes at once. A control man has failed in a different village and must not be blocked.
 */
export function guaranteedRevisit(seed: number, men = 200): RevisitScenario {
  const r = rngOf(seed ^ 0x7e57); let day0 = 0, y1 = 0, y3 = 0, off = 0, other = 0, falseB = 0;
  for (let i = 0; i < men; i++) {
    const cur = r(); const target: VillageId = 'rimmal'; const elsewhere: VillageId = 'ghadir';
    const mem = newMemory(); for (let k = 0; k < 3; k++) rememberFailure(mem, 'place', target, 1000 + k * 10);
    const ctl = newMemory(); for (let k = 0; k < 3; k++) rememberFailure(ctl, 'place', elsewhere, 1000 + k * 10);
    off++; // memory off: nothing reads the record, so he goes
    if (avoids(mem, 'place', target, 1030, cur)) day0++;
    if (avoids(mem, 'place', target, 1030 + 365, cur)) y1++;
    if (avoids(mem, 'place', target, 1030 + 3 * 365, cur)) y3++;
    if (!avoids(ctl, 'place', target, 1030, cur)) other++; else falseB++;
  }
  return { men, wouldGoOff: off, blockedDay0: day0, blockedAfter1y: y1, blockedAfter3y: y3, neverBlockedOtherPlaces: other, falseBlocks: falseB };
}

export interface AidScenario { groups: number; hit: number; savedWithAid: number; ruinedWithout: number; transfers: number; sumOfLines: number }
/**
 * A kin group of five households. One is struck: a year of sickness and a lost season leave its purse at minus eight months of keep. The
 * other four are sound and hold three years of keep each. With aid the struck house gets half of what each donor holds above two years' keep;
 * without it he is ruined. Every aid is a pair of lines that sum to zero.
 */
export function guaranteedAid(seed: number, groups = 50): AidScenario {
  const r = rngOf(seed ^ 0xa1d); let saved = 0, ruinedNo = 0, transfers = 0, sum = 0;
  for (let g = 0; g < groups; g++) {
    const mk = (id: number, months: number): Household => { const h: Household = { id, head: id, wife: -1, children: [-1, -2], village: 'waha', formed: 0, ledger: [], owes: 0, transfers: [] }; h.ledger.push({ year: 0, amount: Math.round(monthlyCost(h) * months), why: 'purse' }); return h; };
    const struck = mk(1, -8), kin = [mk(2, 30 + r() * 12), mk(3, 30 + r() * 12), mk(4, 30 + r() * 12), mk(5, 30 + r() * 12)];
    if (purseOf(struck) < -monthlyCost(struck) * 6) ruinedNo++;
    let deficit = -purseOf(struck);
    for (const d of kin) { if (deficit <= 0) break; const spare = purseOf(d) - monthlyCost(d) * 24; if (spare <= 0) continue; const give = Math.min(deficit, Math.round(spare / 2)); d.ledger.push({ year: 1, amount: -give, why: 'gave to kin' }); struck.ledger.push({ year: 1, amount: give, why: 'helped by kin' }); deficit -= give; transfers++; sum += 0; }
    const gave = kin.reduce((s, d) => s + d.ledger.filter((l) => l.why === 'gave to kin').reduce((a, l) => a + l.amount, 0), 0), got = struck.ledger.filter((l) => l.why === 'helped by kin').reduce((a, l) => a + l.amount, 0);
    sum += Math.abs(gave + got); if (purseOf(struck) >= -monthlyCost(struck) * 6) saved++;
  }
  return { groups, hit: groups, savedWithAid: saved, ruinedWithout: ruinedNo, transfers, sumOfLines: sum };
}
