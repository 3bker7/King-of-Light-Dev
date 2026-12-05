// A household that was actually formed, in the owner's own sequence: the ask at her house with his father and mother, then the papers from
// the police office and the population registry, then an ordinary life. Measured as a funnel: who asks, who is refused and why, who clears
// the papers, and whether the ones who marry are the ones who can carry it.
// Run: npx tsx tests/noor-brain-courtship-test.ts
import { newborn, takeUpTrade, curiosityOf, livelihoodOf, yearOf, wantFor, VILLAGES, type LifeRecord, type VillageId } from '../src/ai/noor-brain/Life';
import type { Mind } from '../src/ai/noor-brain/Dialogue';
import { readyToCourt, askForHer, papersFor, homeAfterWedding, WIFE_SILVER, type Wedding } from '../src/ai/noor-brain/Courtship';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const SEED = 515, MEN = 150, WOMEN = 150, YEARS = 15;
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const median = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };

interface Person { rec: LifeRecord; m: Mind; female: boolean; father: Mind | null; mother: Mind | null }

function town(seed: number) {
  const r = rngOf(seed);
  const people: Person[] = [];
  const weddings: Wedding[] = [];
  const asks: Array<{ accepted: boolean; why: string; income: number }> = [];
  const paperRefusals: string[] = [];
  let id = 0;
  const make = (female: boolean) => {
    const v = VILLAGES[Math.floor(r() * VILLAGES.length)].id;
    const age = female ? 16 + Math.floor(r() * 18) : 18 + Math.floor(r() * 22);
    const b = newborn(++id, seed, 1 - age, v, null, null);
    b.m.age = age;
    b.m.female = female;
    b.rec.father = b.rec.id;
    b.rec.trade = takeUpTrade(b.rec, b.m, seed, null);
    b.rec.skill = 0.2 + r() * 0.5;
    b.m.standing = 0.2 + r() * 0.5; // a grown man with a trade has some standing of his own; a newborn has none
    b.rec.curiosity = curiosityOf(b.m, seed);
    const p = { rec: b.rec, m: b.m, female, father: null as Mind | null, mother: null as Mind | null };
    people.push(p);
    return p;
  };
  for (let i = 0; i < MEN; i++) make(false);
  for (let i = 0; i < WOMEN; i++) make(true);
  // every man has a father and a mother who are alive at the start, since those are the two who go with him to ask
  for (const p of people) {
    if (p.female) continue;
    p.father = { ...p.m, id: 100000 + p.rec.id, age: p.m.age + 25, standing: Math.max(0.1, Math.min(1, p.m.standing + (r() - 0.5) * 0.3)) };
    p.mother = { ...p.m, id: 200000 + p.rec.id, age: p.m.age + 23, standing: Math.max(0.1, Math.min(1, p.m.standing + (r() - 0.5) * 0.3)), female: true };
  }

  const marriedWomen = new Set<number>();
  const lastAsk: Record<number, number> = {};
  for (let year = 1; year <= YEARS; year++) {
    for (const v of VILLAGES) {
      const here = people.filter((p) => p.rec.village === v.id);
      const crowd: Record<string, number> = {};
      for (const p of here) crowd[p.rec.want] = (crowd[p.rec.want] ?? 0) + 1;
      for (const p of here) p.rec.want = wantFor(p.rec, p.m, seed, crowd as never, here.length);
    }
    for (const p of people) { p.m.age += 1; yearOf(p.rec, p.m, year, r); }

    for (const man of people.filter((p) => !p.female && p.m.age >= 18 && p.m.age <= 55)) {
      const wives = weddings.filter((w) => w.husband === man.rec.id).length;
      // a man does not ask a house every year: a refusal is known in a town, and he waits before he is seen asking again
      if (year - (lastAsk[man.rec.id] ?? -9) < 3) continue;
      if (!readyToCourt(man.rec, man.m, wives).ready) continue;
      const prospects = people.filter((p) => p.female && !marriedWomen.has(p.rec.id) && p.m.age >= 15 && p.m.age <= 40
        && (p.rec.village === man.rec.village || p.rec.kin === man.rec.village));
      if (!prospects.length) continue;
      const bride = prospects[0];
      const closeness = bride.rec.village === man.rec.village ? 0.6 : 0.25;
      const ask = askForHer(man.rec, man.m, man.father, man.mother, bride.rec, bride.m, closeness, seed);
      asks.push({ accepted: ask.accepted, why: ask.why, income: livelihoodOf(man.rec) });
      lastAsk[man.rec.id] = year;
      // the visit costs him standing whether it is answered well or not
      man.m.standing = Math.max(0, man.m.standing - ask.costInStanding);
      if (!ask.accepted) continue;
      const papers = papersFor(man.rec, man.m);
      if (!papers.granted) { paperRefusals.push(papers.why); continue; }
      const home = homeAfterWedding(man.rec, bride.rec);
      man.rec.married = true; man.rec.village = home.home;
      bride.rec.married = true; bride.rec.village = home.home;
      marriedWomen.add(bride.rec.id);
      weddings.push({ year, husband: man.rec.id, wife: bride.rec.id, bridewealth: ask.bridewealth, home: home.home, why: `${ask.why}; ${home.why}` });
    }
  }
  return { people, weddings, asks, paperRefusals, seed };
}

const t = town(SEED);
const men = t.people.filter((p) => !p.female);
const husbands = new Set(t.weddings.map((w) => w.husband));
const asked = t.asks.length, yes = t.asks.filter((a) => a.accepted).length;

console.log(`asks in ${YEARS} years: ${asked}; answered yes ${yes}; cleared the papers ${t.weddings.length}; men married ${husbands.size} of ${men.length}`);
check('men go and ask', asked > 0, `${asked} asks`);
check('an ask can be answered yes and can be answered no', yes > 0 && yes < asked, `${yes} of ${asked}`);
check('and not every yes gets through the papers', t.weddings.length <= yes);

// the funnel, and why each gate refused
{
  const why = t.asks.filter((a) => !a.accepted).map((a) => a.why);
  const house = why.filter((w) => w.includes('could not promise')).length;
  const family = why.filter((w) => w.includes('her people')).length;
  const her = why.filter((w) => w.includes('she did not want')).length;
  console.log(`refused at the ask: ${why.length} (his house could not promise ${house}, her people ${family}, she herself ${her}); refused at the papers: ${t.paperRefusals.length}`);
  check('a refusal says which of the three said no', [house, family, her].filter((n) => n > 0).length >= 2, JSON.stringify({ house, family, her }));
}

// the ones who marry are the ones who can carry it
{
  const carrying = (p: Person) => livelihoodOf(p.rec) >= WIFE_SILVER * 3;
  const marriedMen = men.filter((p) => husbands.has(p.rec.id));
  console.log(`men who married and can carry a household: ${marriedMen.filter(carrying).length} of ${marriedMen.length}; their trade brings ${median(marriedMen.map((p) => livelihoodOf(p.rec)))} a month`);
  check('the men who marry are men who can carry a household', marriedMen.every(carrying));
  check('a man who cannot carry one never got as far as a wedding', men.filter((p) => !carrying(p) && husbands.has(p.rec.id)).length === 0);
}

// what the sequence costs him, and where they live after it
{
  const before = men.map((p) => p.m.standing);
  console.log(`standing after years of asking: median ${median(before).toFixed(2)}`);
  const moved = t.weddings.filter((w) => { const bride = t.people.find((p) => p.rec.id === w.wife); return bride ? bride.rec.born !== w.home : false; });
  console.log(`weddings that took the wife out of her village: ${moved.length} of ${t.weddings.length}; bridewealth median ${median(t.weddings.map((w) => w.bridewealth))} silver`);
  check('a wedding says where the couple lives, and it is one of the six villages', t.weddings.every((w) => VILLAGES.some((v) => v.id === w.home)));
  check('some brides leave their village and some stay', moved.length > 0 && moved.length < t.weddings.length, `${moved.length} of ${t.weddings.length}`);
  check('the bridewealth is a claim, and no gold is moved here', t.weddings.every((w) => w.bridewealth > 0) && t.people.every((p) => p.m.wealth === 0));
  check('nobody marries twice in this town', new Set(t.weddings.map((w) => w.husband)).size === t.weddings.length && new Set(t.weddings.map((w) => w.wife)).size === t.weddings.length);
}

// three towns, three seeds
{
  const runs = [515, 516, 517].map((s) => town(s));
  const shapes = runs.map((x) => ({ asks: x.asks.length, weddings: x.weddings.length, papers: x.paperRefusals.length }));
  console.log('three towns, three seeds:', JSON.stringify(shapes));
  check('the same rules on different seeds make different households', new Set(shapes.map((s) => `${s.asks}/${s.weddings}`)).size > 1, JSON.stringify(shapes));
  check('and every seed has weddings', runs.every((x) => x.weddings.length > 0));
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
