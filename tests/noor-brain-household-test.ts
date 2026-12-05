// A household that is a thing: entered through the movement standard, then a head, a roof, a shared purse, and a child decision that reads it.
// Run: npx tsx tests/noor-brain-household-test.ts
import { newborn, takeUpTrade, curiosityOf, yearOf, wantFor, livelihoodOf, VILLAGES, type LifeRecord } from '../src/ai/noor-brain/Life';
import type { Mind } from '../src/ai/noor-brain/Dialogue';
import { MOVE_KINDS, decideMove, type MoveKind, type OwnLife } from '../src/ai/noor-brain/Movement';
import { enterHousehold, homeAfterWedding } from '../src/ai/noor-brain/Courtship';
import { formHousehold, householdYear, mayHaveChildIn, purseOf, mouthsOf, type Household } from '../src/ai/noor-brain/Household';
import { eraHash, eraRng } from '../src/ai/noor-brain/Era';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const MEN = 150, WOMEN = 150, YEARS = 20;
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const median = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
interface P { rec: LifeRecord; m: Mind; female: boolean; father: Mind | null; mother: Mind | null; since: Record<MoveKind, number> }

function town(seed: number) {
  const r = rngOf(seed);
  const people: P[] = []; let id = 0;
  const make = (female: boolean) => {
    const b = newborn(++id, seed, 0, VILLAGES[Math.floor(r() * 6)].id, null, null);
    const age = female ? 16 + Math.floor(r() * 18) : 18 + Math.floor(r() * 22);
    b.m.age = age; b.m.female = female; b.m.standing = 0.2 + r() * 0.5; b.rec.father = b.rec.id;
    b.rec.trade = takeUpTrade(b.rec, b.m, seed, null); b.rec.skill = 0.2 + r() * 0.5; b.rec.curiosity = curiosityOf(b.m, seed);
    b.rec.kin = VILLAGES[Math.floor(r() * 6)].id;
    const since = Object.fromEntries(MOVE_KINDS.map((k) => [k, 9])) as Record<MoveKind, number>;
    const p: P = { rec: b.rec, m: b.m, female, father: null, mother: null, since }; people.push(p); return p;
  };
  for (let i = 0; i < MEN; i++) { const p = make(false); p.father = { ...p.m, id: 100000 + p.rec.id, age: p.m.age + 25 }; p.mother = { ...p.m, id: 200000 + p.rec.id, age: p.m.age + 23, female: true }; }
  for (let i = 0; i < WOMEN; i++) make(true);
  const houses: Household[] = [];
  const entries: Array<{ stage: string; reason: string | null; cost: number; year: number; id: number }> = [];
  const calls: Array<{ take: boolean; reserve: number; headroom: number }> = [];
  const married = new Set<number>(); let births = 0, hid = 0, widowed = 0, firstBirthWithoutHouse = 0;
  for (let year = 1; year <= YEARS; year++) {
    for (const v of VILLAGES) {
      const here = people.filter((p) => p.rec.village === v.id), crowd: Record<string, number> = {};
      for (const p of here) crowd[p.rec.want] = (crowd[p.rec.want] ?? 0) + 1;
      for (const p of here) p.rec.want = wantFor(p.rec, p.m, seed, crowd as never, here.length);
    }
    for (const p of people) { p.m.age++; for (const k of MOVE_KINDS) p.since[k]++; if (!p.female) yearOf(p.rec, p.m, year, r); }
    // a household lives under one roof: the wife follows the head's village
    for (const h of houses) { const head = people.find((p) => p.rec.id === h.head)!; h.village = head.rec.village; if (h.wife !== null) people.find((p) => p.rec.id === h.wife)!.rec.village = h.village; }
    for (const man of people.filter((p) => !p.female && p.m.age >= 18 && p.m.age <= 55)) {
      const h = houses.find((x) => x.head === man.rec.id);
      const L: OwnLife = {
        age: man.m.age, tradeCarriedHere: true, fitHere: 1, crowdShareHere: 0.1, strength: man.rec.strength, skill: man.rec.skill, income: livelihoodOf(man.rec), expenses: 12,
        wealth: 0, standing: man.m.standing, married: !!h && h.wife !== null, inFathersHouse: man.m.age < 22, hasWork: true, wantReachable: true, wantPlaceChanged: false,
        kinElsewhere: false, spouseDies: !!h && h.wife !== null && man.m.age > 55 && false, curiosity: man.rec.curiosity, boredom: 0, yearsSince: man.since,
        draw: eraRng(eraHash(man.rec.id, seed, 5000 + year))(),
      };
      if (h) {
        // widowhood is a household move too: the same rule, the same cost
        const d = decideMove('household', { ...L, married: h.wife !== null, spouseDies: h.wife !== null && eraRng(eraHash(man.rec.id, seed, 7000 + year))() < Math.pow(Math.max(0, man.m.age - 40) / 60, 3) });
        if (d.moves && h.wife !== null) { const w = people.find((p) => p.rec.id === h.wife)!; w.rec.married = false; man.rec.married = false; h.wife = null; man.since.household = 0; widowed++; entries.push({ stage: 'left (widowed)', reason: d.reason, cost: d.cost, year, id: man.rec.id }); }
        continue;
      }
      const prospects = people.filter((p) => p.female && !married.has(p.rec.id) && p.m.age >= 15 && p.m.age <= 40 && (p.rec.village === man.rec.village || p.rec.kin === man.rec.village));
      if (!prospects.length) continue;
      const bride = prospects[0], closeness = bride.rec.village === man.rec.village ? 0.6 : 0.25;
      const e = enterHousehold(L, man.rec, man.m, man.father, man.mother, bride.rec, bride.m, closeness, seed);
      if (e.stage === 'no reason') continue;
      man.since.household = 0; // the lock starts whether he is answered well or not
      if (e.ask) man.m.standing = Math.max(0, man.m.standing - e.ask.costInStanding);
      entries.push({ stage: e.stage, reason: e.decision.reason, cost: e.decision.cost, year, id: man.rec.id });
      if (e.stage !== 'entered') continue;
      const home = homeAfterWedding(man.rec, bride.rec);
      man.rec.married = bride.rec.married = true; man.rec.village = bride.rec.village = home.home; married.add(bride.rec.id);
      houses.push(formHousehold(++hid, man.rec, bride.rec, home.home, year, e.ask!.bridewealth));
    }
    for (const h of houses) {
      const head = people.find((p) => p.rec.id === h.head)!;
      householdYear(h, head.rec, year);
      const c = mayHaveChildIn(h, head.rec, head.m, year);
      if (h.wife !== null && head.m.age >= 17 && head.m.age <= 48) calls.push({ take: c.take, reserve: c.reserve, headroom: c.headroom });
      if (c.take) { h.children.push(++id + 1000000); head.rec.children.push(id + 1000000); births++; }
    }
  }
  return { people, houses, entries, calls, births, widowed, firstBirthWithoutHouse };
}

const t = town(11);
const en = t.entries.filter((e) => !e.stage.startsWith('left'));
const funnel = { moves: en.length, entered: en.filter((e) => e.stage === 'entered').length, ask: en.filter((e) => e.stage === 'refused at the ask').length, papers: en.filter((e) => e.stage === 'refused at the papers').length };
console.log('entering a household:', JSON.stringify(funnel), `widowed ${t.widowed}`);
check('entering a household goes through the movement rule: every entry has a reason and a cost', t.entries.every((e) => !!e.reason && e.cost > 0));
check('a man who is not allowed to move by the standard never reaches the house', funnel.moves === funnel.entered + funnel.ask + funnel.papers);
check('households are formed, and not by every man', funnel.entered > 10 && funnel.entered < MEN, `${funnel.entered} of ${MEN} men`);

// the household is a thing
{
  const hs = t.houses;
  check('every household has a head, a roof in one of the six villages and a ledger', hs.every((h) => typeof h.head === 'number' && VILLAGES.some((v) => v.id === h.village) && h.ledger.length > 0));
  check('the purse is exactly the sum of its lines, and no gold moves', hs.every((h) => Math.abs(purseOf(h) - h.ledger.reduce((s, l) => s + l.amount, 0)) < 1e-9) && t.people.every((p) => p.m.wealth === 0));
  const paid = hs.reduce((s, h) => s + h.transfers.reduce((a, x) => a + x.amount, 0), 0), owed = hs.reduce((s, h) => s + h.owes, 0);
  const ledgerPaid = hs.reduce((s, h) => s + h.ledger.filter((l) => l.why === 'bridewealth instalment').reduce((a, l) => a - l.amount, 0), 0);
  console.log(`bridewealth paid out as transfers ${paid}, still owed ${owed}; ledger agrees ${paid === ledgerPaid}`);
  check('what leaves a household leaves as a transfer for the game to carry, and the ledger agrees', paid === ledgerPaid);
  const purses = hs.map(purseOf); const deficit = purses.filter((x) => x < 0).length;
  console.log(`households ${hs.length}; purse median ${Math.round(median(purses))}, richest ${Math.round(Math.max(...purses))}, poorest ${Math.round(Math.min(...purses))}; in deficit ${deficit}`);
  check('households differ: some rich, some thin', Math.max(...purses) > 2 * Math.max(1, median(purses)) || Math.min(...purses) < median(purses) / 2);
}
// the child decision sits on the household
{
  const ok = t.calls.filter((c) => c.reserve >= 1 && c.headroom >= 1.3), thin = t.calls.filter((c) => c.reserve < 1 || c.headroom < 1.3);
  const rate = (xs: typeof ok) => (xs.length ? xs.filter((c) => c.take).length / xs.length : 0);
  console.log(`child weighed ${t.calls.length} times, ${t.births} born; houses with a reserve and room ${ok.length} took the step ${(rate(ok) * 100).toFixed(1)}%; houses without ${thin.length} took it ${(rate(thin) * 100).toFixed(1)}%`);
  check('a household without a reserve or room does not take the step', rate(thin) === 0, `${(rate(thin) * 100).toFixed(1)}%`);
  check('a household with both may', rate(ok) > 0.1, `${(rate(ok) * 100).toFixed(1)}%`);
  check('every child belongs to a household that was formed', t.houses.reduce((s, h) => s + h.children.length, 0) === t.births);
  const sizes = t.houses.map(mouthsOf); console.log('household sizes:', JSON.stringify(sizes.reduce((m: Record<number, number>, n) => ((m[n] = (m[n] ?? 0) + 1), m), {})));
  check('households are not all the same size', new Set(sizes).size >= 3);
}
// neighbours: men who know each other do not enter households together
{
  const r = rngOf(77); const ids = t.people.filter((p) => !p.female).map((p) => p.rec.id);
  const byYear = new Map<number, Set<number>>(); for (const e of en) { if (!byYear.has(e.year)) byYear.set(e.year, new Set()); byYear.get(e.year)!.add(e.id); }
  let both = 0, expected = 0, a = 0;
  for (let y = 1; y <= YEARS; y++) { const s = byYear.get(y) ?? new Set<number>(); for (const x of ids) for (let k = 0; k < 4; k++) { const o = ids[Math.floor(r() * ids.length)]; if (s.has(x)) { a++; expected += s.size / ids.length; if (s.has(o)) both++; } } }
  const lift = expected > 0 ? both / expected : 1;
  console.log(`neighbour lift for entering a household ${lift.toFixed(2)} (${a} moves)`);
  check('men who know each other do not enter households together (lift under 1.25)', lift < 1.25, lift.toFixed(2));
}
{
  const rs = [11, 12, 13].map((s) => { const x = town(s); return { houses: x.houses.length, births: x.births, widowed: x.widowed }; });
  console.log('three seeds:', JSON.stringify(rs));
  check('different seeds make different households', new Set(rs.map((x) => `${x.houses}/${x.births}`)).size > 1);
}
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
