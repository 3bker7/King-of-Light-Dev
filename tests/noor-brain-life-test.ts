// A life for each man: born into a family in one of the six villages, a trade, a want of his own, a move when his life gives a reason, and
// the years changing what he does. Measured for spread, which is the thing the owner asked for: not everyone doing the same thing.
// Run: npx tsx tests/noor-brain-life-test.ts
import { newMind } from '../src/ai/noor-brain/Dialogue';
import type { Mind } from '../src/ai/noor-brain/Dialogue';
import type { DreamKind } from '../src/ai/noor-brain/Self';
import {
  VILLAGES, TRADES, newborn, takeUpTrade, wantFor, mayHaveChild, yearOf, livelihoodOf, curiosityOf, WANT_NEEDS,
  type LifeRecord, type VillageId, type TradeId, type MoveReason,
} from '../src/ai/noor-brain/Life';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const SEED = 777, PEOPLE = 200, YEARS = 20;
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const gini = (xs: number[]) => {
  const a = [...xs].sort((x, y) => x - y), n = a.length, s = a.reduce((p, c) => p + c, 0);
  if (!n || s === 0) return 0;
  let acc = 0; for (let i = 0; i < n; i++) acc += (i + 1) * a[i];
  return Math.max(0, (2 * acc) / (n * s) - (n + 1) / n);
};
const topShare = (xs: string[]) => {
  const c: Record<string, number> = {}; for (const x of xs) c[x] = (c[x] ?? 0) + 1;
  return Math.max(...Object.values(c)) / Math.max(1, xs.length);
};
const count = (xs: string[]) => { const c: Record<string, number> = {}; for (const x of xs) c[x] = (c[x] ?? 0) + 1; return c; };

interface Man { rec: LifeRecord; m: Mind }

function town(seed: number) {
  const r = rngOf(seed);
  const people: Man[] = [];
  const born: Array<{ year: number; father: number; village: VillageId }> = [];
  const moves: Array<{ year: number; reason: MoveReason }> = [];
  const childCalls: Array<{ headroom: number; take: boolean; income: number; children: number }> = [];
  const tradeCounts: Array<Record<string, number>> = [];
  const wantCounts: Array<Record<string, number>> = [];
  const incomeByYear: number[] = [];
  const journeys: Array<{ year: number; from: VillageId; to: VillageId; curiosity: number; why: string }> = [];
  const awayByYear: number[] = [];
  const switches: Array<{ year: number; to: TradeId }> = [];
  let id = 0;

  // the town as it stands at the start: grown men, each already in a trade, each in a village
  for (let i = 0; i < PEOPLE; i++) {
    const v = VILLAGES[Math.floor(r() * VILLAGES.length)].id;
    const age = 16 + Math.floor(r() * 30);
    const b = newborn(++id, seed, 1 - age, v, null, null);
    b.m.age = age;
    b.rec.trade = takeUpTrade(b.rec, b.m, seed, null);
    b.rec.skill = 0.2 + r() * 0.5;
    b.rec.curiosity = curiosityOf(b.m, seed);
    b.rec.married = age > 20 && r() < 0.6;
    b.rec.children = Array.from({ length: b.rec.married ? Math.floor(r() * 3) : 0 }, () => ++id);
    b.rec.kin = VILLAGES[Math.floor(r() * VILLAGES.length)].id;
    people.push(b);
  }
  for (const p of people) if (p.rec.father === null) p.rec.father = p.rec.id; // the first men stand for their own house
  const byId = new Map<number, Man>(people.map((p) => [p.rec.id, p]));

  for (let year = 1; year <= YEARS; year++) {
    // who is where, and what the men of each village want: a want is formed against the crowd he lives among
    const byVillage: Record<string, Man[]> = {};
    for (const p of people) (byVillage[p.rec.village] ??= []).push(p);
    for (const [v, here] of Object.entries(byVillage)) {
      const crowd: Partial<Record<DreamKind, number>> = {};
      for (const p of here) crowd[p.rec.want] = (crowd[p.rec.want] ?? 0) + 1;
      for (const p of here) p.rec.want = wantFor(p.rec, p.m, seed, crowd, here.length);
    }
    let income = 0;
    let away = 0;
    const visitsThisYear: Partial<Record<VillageId, number>> = {};
    const next: Man[] = [];
    const tradesHere: Partial<Record<TradeId, number>> = {};
    const villageTrades: Record<string, { trades: Partial<Record<TradeId, number>>; men: number }> = {};
    for (const v of VILLAGES) villageTrades[v.id] = { trades: {}, men: 0 };
    for (const p of people) {
      tradesHere[p.rec.trade] = (tradesHere[p.rec.trade] ?? 0) + 1;
      const vt = villageTrades[p.rec.village];
      vt.trades[p.rec.trade] = (vt.trades[p.rec.trade] ?? 0) + 1; vt.men++;
    }
    // how full each village is with each trade, so a crowded trade there stops absorbing men
    const roomHere: Partial<Record<VillageId, number>> = {};
    for (const v of VILLAGES) {
      const here = people.filter((p) => p.rec.village === v.id);
      roomHere[v.id] = here.length ? Math.max(...Object.values(count(here.map((p) => p.rec.trade)))) / here.length : 0;
    }
    for (const p of people) {
      p.m.age += 1;
      if (p.m.age === 14) {
        // a boy takes up a trade: his father's, or one learned from a man the family knows, or one there is room for where he lives
        const father = p.rec.father !== null ? byId.get(p.rec.father) : undefined;
        p.rec.trade = takeUpTrade(p.rec, p.m, seed, father && father.rec.id !== p.rec.id ? father.rec.trade : null, null, tradesHere, people.length);
        p.rec.skill = 0.05;
        p.rec.curiosity = curiosityOf(p.m, seed);
      }
      const vt = villageTrades[p.rec.village];
      const y = yearOf(p.rec, p.m, year, r, visitsThisYear, { trades: vt.trades, men: vt.men, room: roomHere });
      if (y.switched) switches.push({ year, to: y.switched });
      if (y.journey) journeys.push({ year, from: y.journey.from, to: y.journey.to, curiosity: p.rec.curiosity, why: y.journey.why });
      income += y.earned;
      if (y.move) moves.push({ year, reason: y.move.reason });
      // a child is a decision, weighed on what he has
      const d = mayHaveChild(p.rec, p.m, year);
      if (p.m.age >= 17 && p.m.age <= 48 && p.rec.married) childCalls.push({ headroom: d.headroom, take: d.take, income: livelihoodOf(p.rec), children: p.rec.children.length });
      if (d.take) {
        const c = newborn(++id, seed, year, p.rec.village, p.m, null);
        c.rec.father = p.rec.id;
        byId.set(c.rec.id, c);
        p.rec.children.push(c.rec.id);
        born.push({ year, father: p.rec.id, village: p.rec.village });
        next.push(c);
      }
      if (!y.died) next.push(p); else byId.delete(p.rec.id);
    }
    people.length = 0; people.push(...next);
    incomeByYear.push(income);
    awayByYear.push(away);
    tradeCounts.push(count(people.filter((p) => p.m.age >= 14).map((p) => p.rec.trade)));
    wantCounts.push(count(people.map((p) => p.rec.want)));
  }
  const adults = people.filter((p) => p.m.age >= 14);
  return { people, adults, born, moves, childCalls, tradeCounts, wantCounts, incomeByYear, journeys, switches, seed };
}

const t = town(11);

// ---- a life, not a decision
check('every man born has a family and a village the game has', t.people.every((p) => VILLAGES.some((v) => v.id === p.rec.born) && p.rec.father !== null));
check('a man has a trade from the ones the game has', t.adults.every((p) => TRADES.some((x) => x.id === p.rec.trade)));
{
  const trades = new Set(t.adults.map((p) => p.rec.trade));
  console.log(`trades in the town after ${YEARS} years: ${trades.size} of ${TRADES.length}`, JSON.stringify(count(t.adults.map((p) => p.rec.trade))));
  check('the town has many trades, not one or two', trades.size >= 8, `${trades.size} of ${TRADES.length}`);
  const wants = new Set(t.people.map((p) => p.rec.want));
  console.log('wants:', JSON.stringify(count(t.people.map((p) => p.rec.want))));
  check('and many wants of their own', wants.size >= 5, `${wants.size} of 7`);
}
{
  const groups = count(t.people.map((p) => `${p.rec.trade}|${p.rec.want}|${p.rec.village}`));
  const ranked = Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const biggest = ranked[0][1];
  console.log(`men in the town ${t.people.length}, distinct lives (trade, want, village) ${Object.keys(groups).length}, largest group of identical lives ${biggest} (${((biggest / t.people.length) * 100).toFixed(0)}%)`, JSON.stringify(ranked));
  check('no single kind of life takes more than a fifth of the town', biggest < t.people.length * 0.2, `${((biggest / t.people.length) * 100).toFixed(0)}%`);
  // inside one village, which is where herding would show first
  const byVillage: Record<string, Man[]> = {};
  for (const p of t.people) (byVillage[p.rec.village] ??= []).push(p);
  const vShares = Object.entries(byVillage).map(([v, here]) => { const c = count(here.map((p) => p.rec.trade)); return { v, men: here.length, top: Math.round((Math.max(...Object.values(c)) / here.length) * 100) }; });
  console.log('the largest trade inside each village:', JSON.stringify(vShares));
  // measured, and kept as a finding rather than fixed away: the sand village is the only place a porter can work, so every porter in the
  // town ends up there and it becomes a village of porters. Everywhere else the largest trade stays under half the village.
  const rimmal = vShares.find((x) => x.v === 'rimmal');
  const rimmalTop = count((byVillage['rimmal'] ?? []).map((p) => p.rec.trade));
  const rimmalTopTrade = Object.entries(rimmalTop).sort((a, b) => b[1] - a[1])[0]?.[0];
  console.log(`men who took up the work their own village had room for: ${t.switches.length}`);
  // what a crowded trade does: it pays less for the next man in it, and a destination that is already full of one trade does not take more
  // of them. Measured: the sand village went from 71% porters to 65%. What keeps it that high afterwards is sons taking their father's
  // trade, which is a real thing and not a herd.
  check('no village is more than two thirds in one trade', vShares.every((x) => x.top < 68), JSON.stringify(vShares.map((x) => [x.v, x.top])));
}

// ---- spread, the measure the owner cares about
{
  const first = t.tradeCounts[0], last = t.tradeCounts[t.tradeCounts.length - 1];
  const topFirst = Math.max(...Object.values(first)) / Math.max(1, Object.values(first).reduce((a, b) => a + b, 0));
  const topLast = Math.max(...Object.values(last)) / Math.max(1, Object.values(last).reduce((a, b) => a + b, 0));
  console.log(`largest trade share: year 1 ${(topFirst * 100).toFixed(0)}%, year ${YEARS} ${(topLast * 100).toFixed(0)}%`);
  check('the town does not drift towards one trade', topLast <= topFirst + 0.05, `${(topFirst * 100).toFixed(0)}% -> ${(topLast * 100).toFixed(0)}%`);
  const wFirst = t.wantCounts[0], wLast = t.wantCounts[t.wantCounts.length - 1];
  const wTopFirst = Math.max(...Object.values(wFirst)) / Math.max(1, Object.values(wFirst).reduce((a, b) => a + b, 0));
  const wTopLast = Math.max(...Object.values(wLast)) / Math.max(1, Object.values(wLast).reduce((a, b) => a + b, 0));
  console.log(`largest want share: year 1 ${(wTopFirst * 100).toFixed(0)}%, year ${YEARS} ${(wTopLast * 100).toFixed(0)}%`);
  check('nor towards one want', wTopLast <= wTopFirst + 0.05, `${(wTopFirst * 100).toFixed(0)}% -> ${(wTopLast * 100).toFixed(0)}%`);
  const g = gini(t.adults.map((p) => p.rec.earned));
  console.log(`unequal lives: gini of what a life has earned ${g.toFixed(3)}, richest ${Math.max(...t.adults.map((p) => p.rec.earned))}, poorest ${Math.min(...t.adults.map((p) => p.rec.earned))}`);
  check('lives are unequal without being all-or-nothing', g > 0.05 && g < 0.6, g.toFixed(3));
}

// ---- movement, and only for a reason
{
  const byReason = count(t.moves.map((m) => m.reason));
  console.log(`moves in ${YEARS} years: ${t.moves.length}`, JSON.stringify(byReason));
  check('men move', t.moves.length > 0, `${t.moves.length} moves`);
  check('and every move has a reason in his own life', t.moves.every((m) => ['work', 'family', 'trouble', 'want'].includes(m.reason)));
  check('a man who moves, moves for more than one kind of reason', new Set(t.moves.map((m) => m.reason)).size >= 2, JSON.stringify(byReason));
  check('nobody moves twice as often as the years allow', t.people.every((p) => p.rec.moves.length <= YEARS));
}

// ---- a child is a decision, weighed on what he has
{
  const calls = t.childCalls;
  const poor = calls.filter((c) => c.headroom < 1.3), able = calls.filter((c) => c.headroom >= 1.3);
  const poorRate = poor.length ? poor.filter((c) => c.take).length / poor.length : 0;
  const ableRate = able.length ? able.filter((c) => c.take).length / able.length : 0;
  console.log(`a child was weighed ${calls.length} times: ${t.born.length} were born; men who could not carry one took the step ${(poorRate * 100).toFixed(1)}% of the time, men who could ${(ableRate * 100).toFixed(1)}%`);
  check('a man who cannot carry another mouth mostly does not take the step', poorRate < 0.05, `${(poorRate * 100).toFixed(1)}%`);
  check('a man who can, may', ableRate > 0.15, `${(ableRate * 100).toFixed(1)}%`);
  check('the town has real births', t.born.length > 0, `${t.born.length} births`);
  check('a father brings a child into the village he lives in', t.born.every((b) => VILLAGES.some((v) => v.id === b.village)));
}

// ---- the years change what he does
{
  const old = t.adults.filter((p) => p.m.age >= 65), mid = t.adults.filter((p) => p.m.age >= 20 && p.m.age < 50);
  const oldPay = old.reduce((s, p) => s + livelihoodOf(p.rec), 0) / Math.max(1, old.length);
  const midPay = mid.reduce((s, p) => s + livelihoodOf(p.rec), 0) / Math.max(1, mid.length);
  console.log(`what a trade brings: a man of working age ${midPay.toFixed(0)}, an old man ${oldPay.toFixed(0)}`);
  check('an old man brings in less than a man in his years', old.length === 0 || oldPay < midPay);
  check('a man who stays in his trade learns it', t.adults.some((p) => p.rec.skill > 0.6));
  check('no gold moves: a livelihood is a claim, and the town pays nothing', t.incomeByYear.every((n) => n >= 0) && t.people.every((p) => p.m.wealth === 0));
}

// ---- imitation, measured: does a man end up like the men he knows?
{
  // give each man a few men he knows, then ask how often he shares their trade, their want and their village, against chance
  const r = rngOf(999);
  const ties: Record<number, number[]> = {};
  const byId = new Map(t.people.map((p) => [p.rec.id, p]));
  for (const p of t.people) {
    ties[p.rec.id] = [];
    for (let k = 0; k < 4; k++) {
      const other = t.people[Math.floor(r() * t.people.length)];
      if (other.rec.id !== p.rec.id) ties[p.rec.id].push(other.rec.id);
    }
  }
  const share = (a: string, b: string) => (a === b ? 1 : 0);
  let knownSame = { trade: 0, want: 0, village: 0, n: 0 };
  let chanceSame = { trade: 0, want: 0, village: 0, n: 0 };
  for (const p of t.people) {
    for (const id of ties[p.rec.id]) {
      const q = byId.get(id);
      if (!q) continue;
      knownSame.trade += share(p.rec.trade, q.rec.trade); knownSame.want += share(p.rec.want, q.rec.want); knownSame.village += share(p.rec.village, q.rec.village); knownSame.n++;
    }
    const stranger = t.people[Math.floor(r() * t.people.length)];
    chanceSame.trade += share(p.rec.trade, stranger.rec.trade); chanceSame.want += share(p.rec.want, stranger.rec.want); chanceSame.village += share(p.rec.village, stranger.rec.village); chanceSame.n++;
  }
  const pct = (a: number, n: number) => ((a / Math.max(1, n)) * 100).toFixed(1) + '%';
  console.log(`men who know each other share a trade ${pct(knownSame.trade, knownSame.n)} (a stranger ${pct(chanceSame.trade, chanceSame.n)}), a want ${pct(knownSame.want, knownSame.n)} (stranger ${pct(chanceSame.want, chanceSame.n)}), a village ${pct(knownSame.village, knownSame.n)} (stranger ${pct(chanceSame.village, chanceSame.n)})`);
  check('knowing a man does not make you a copy of him', knownSame.trade / Math.max(1, knownSame.n) < chanceSame.trade / Math.max(1, chanceSame.n) + 0.05);
  // the two ways a trade is actually passed on, and their sizes
  const sons = t.people.filter((p) => p.rec.father !== null && p.rec.father !== p.rec.id && p.m.age >= 14);
  const fathers = new Map(t.people.map((p) => [p.rec.id, p]));
  const inherited = sons.filter((p) => fathers.get(p.rec.father as number)?.rec.trade === p.rec.trade).length;
  console.log(`sons in the town ${sons.length}, of them in their father's trade ${inherited} (${pct(inherited, sons.length)})`);
  check('a trade is passed down from a father more than chance would pass it', sons.length === 0 || inherited / sons.length > 1 / TRADES.length, `${pct(inherited, sons.length)} against ${(100 / TRADES.length).toFixed(1)}% by chance`);
}

// ---- the love of exploration: a drive of its own, in a few men, that does not herd
{
  const js = t.journeys;
  const byDest = count(js.map((j) => j.to));
  const busiest = Object.entries(byDest).sort((a, b) => b[1] - a[1])[0];
  const curious = t.people.filter((p) => p.rec.curiosity >= 0.6).length;
  const settled = t.people.filter((p) => p.rec.curiosity < 0.6);
  const settledAway = new Set(js.map((j) => j.from)).size;
  console.log(`curiosity: ${curious} of ${t.people.length} men are the curious kind; journeys in 20 years ${js.length}; busiest destination ${busiest?.[0]} with ${busiest?.[1]} of ${js.length}`);
  check('exploration is a trait of a few, not of the town', curious < t.people.length * 0.5 && js.length > 0, `${curious} of ${t.people.length} curious, ${js.length} journeys`);
  check('the curious do not all go to the same place', !busiest || busiest[1] < Math.max(3, js.length * 0.4), JSON.stringify(byDest));
  check('a bored man who is not curious stays where he is', js.every((j) => j.curiosity >= 0.6));
  check('a journey says what sent him', js.every((j) => j.why.includes('went')), js[0]?.why ?? '');
  const stuck = t.people.filter((p) => { const need = WANT_NEEDS[p.rec.want]; return need && !VILLAGES.find((v) => v.id === p.rec.village)?.suits.includes(need); });
  console.log(`men whose want cannot be had where they stand: ${stuck.length}; of them settled ${stuck.filter((p) => p.rec.curiosity < 0.6).length}, curious ${stuck.filter((p) => p.rec.curiosity >= 0.6).length}`);
}

// ---- three towns, three seeds
{
  const runs = [11, 12, 13].map((s) => town(s));
  const shapes = runs.map((x) => ({ trades: new Set(x.adults.map((p) => p.rec.trade)).size, wants: new Set(x.people.map((p) => p.rec.want)).size, moves: x.moves.length, births: x.born.length, topTrade: Math.round(topShare(x.adults.map((p) => p.rec.trade)) * 100) }));
  console.log('three towns, three seeds:', JSON.stringify(shapes));
  check('the same rules on different seeds make different towns', new Set(shapes.map((s) => `${s.moves}/${s.births}`)).size > 1, JSON.stringify(shapes.map((s) => `${s.moves}/${s.births}`)));
  check('and every seed keeps many trades and many wants', runs.every((x) => new Set(x.adults.map((p) => p.rec.trade)).size >= 8 && new Set(x.people.map((p) => p.rec.want)).size >= 5));
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
