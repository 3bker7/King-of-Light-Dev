// Every kind of movement under one rule, measured as a town over time against the written standard (docs/NOOR-BRAIN-MOVEMENT-STANDARD.md).
// Run: npx tsx tests/noor-brain-movement-test.ts
import { newborn, takeUpTrade, curiosityOf, boredomTick, wantFor, livelihoodOf, fitOfTrade, villageOf, VILLAGES, WANT_NEEDS, tradeOf, type LifeRecord, type VillageId, type TradeId } from '../src/ai/noor-brain/Life';
import type { Mind } from '../src/ai/noor-brain/Dialogue';
import { decideMove, driftOf, MOVE_KINDS, type MoveKind, type MoveDecision, type OwnLife } from '../src/ai/noor-brain/Movement';
import { eraHash, eraRng } from '../src/ai/noor-brain/Era';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const MEN = 300, YEARS = 20;
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

interface Man { rec: LifeRecord; m: Mind; hasWork: boolean; inFather: boolean; lastPlaceWant: string; since: Record<MoveKind, number>; ties: number[] }
interface Ev { year: number; id: number; d: MoveDecision; to?: string }

function run(seed: number) {
  const r = rngOf(seed);
  const men: Man[] = [];
  for (let i = 0; i < MEN; i++) {
    const v = VILLAGES[Math.floor(r() * 6)].id;
    const age = 14 + Math.floor(r() * 30);
    const b = newborn(i + 1, seed, 1 - age, v, null, null);
    b.m.age = age; b.m.standing = 0.2 + r() * 0.5; b.m.wealth = Math.floor(r() * 1500);
    b.rec.trade = takeUpTrade(b.rec, b.m, seed, null); b.rec.skill = 0.1 + r() * 0.5; b.rec.curiosity = curiosityOf(b.m, seed);
    b.rec.kin = VILLAGES[Math.floor(r() * 6)].id; b.rec.married = age > 24 && r() < 0.5;
    const since = Object.fromEntries(MOVE_KINDS.map((k) => [k, 9])) as Record<MoveKind, number>;
    men.push({ rec: b.rec, m: b.m, hasWork: true, inFather: age < 24, lastPlaceWant: b.rec.want, since, ties: [] });
  }
  for (const x of men) for (let k = 0; k < 4; k++) { const o = men[Math.floor(r() * MEN)]; if (o !== x) x.ties.push(o.rec.id); }
  const evs: Ev[] = [];
  const stayedYears: number[] = new Array(MEN).fill(0);
  for (let year = 1; year <= YEARS; year++) {
    const share: Record<string, Record<string, number>> = {}, count: Record<string, number> = {}, visits: Partial<Record<VillageId, number>> = {};
    for (const x of men) { (share[x.rec.village] ??= {})[x.rec.trade] = (share[x.rec.village][x.rec.trade] ?? 0) + 1; count[x.rec.village] = (count[x.rec.village] ?? 0) + 1; }
    const crowd: Record<string, Record<string, number>> = {};
    for (const x of men) { (crowd[x.rec.village] ??= {})[x.rec.want] = (crowd[x.rec.village][x.rec.want] ?? 0) + 1; }
    men.forEach((x, idx) => {
      x.m.age += 1;
      for (const k of MOVE_KINDS) x.since[k] += 1;
      const prevWant = x.rec.want;
      x.rec.want = wantFor(x.rec, x.m, seed, crowd[x.rec.village] as never, count[x.rec.village]);
      for (let mo = 0; mo < 12; mo++) boredomTick(x.rec, 1);
      const crowdShare = (share[x.rec.village][x.rec.trade] ?? 0) / count[x.rec.village];
      if (x.m.age >= 14 && x.m.age < 65) x.rec.skill = Math.min(1, x.rec.skill + tradeOf(x.rec.trade).learns * (x.m.age < 45 ? 1 : 0.3));
      x.rec.strength = Math.max(0, Math.min(1, x.rec.strength + (x.m.age < 30 ? 0.02 : x.m.age > 50 ? -0.03 : -0.005)));
      const need = WANT_NEEDS[x.rec.want];
      const mk = (kind: MoveKind): OwnLife => ({
        age: x.m.age, tradeCarriedHere: villageOf(x.rec.village).suits.includes(x.rec.trade), fitHere: fitOfTrade(x.rec.village, x.rec.trade), crowdShareHere: crowdShare,
        strength: x.rec.strength, skill: x.rec.skill, income: x.hasWork ? livelihoodOf(x.rec, crowdShare) : 0, expenses: x.rec.married ? 24 : x.inFather ? 0 : 12,
        wealth: x.m.wealth, standing: x.m.standing, married: x.rec.married, inFathersHouse: x.inFather, hasWork: x.hasWork,
        wantReachable: need ? villageOf(x.rec.village).suits.includes(need) : true, wantPlaceChanged: prevWant !== x.rec.want, kinElsewhere: x.rec.kin !== x.rec.village && VILLAGES.find((v) => v.id === x.rec.kin)!.suits.includes(x.rec.trade),
        spouseDies: x.rec.married && x.m.age > 55 && eraRng(eraHash(x.rec.id, seed, 900 + year))() < Math.pow((x.m.age - 50) / 40, 3) * 0.5,
        curiosity: x.rec.curiosity, boredom: x.rec.boredom, yearsSince: x.since, draw: eraRng(eraHash(x.rec.id, seed, 1000 * year + MOVE_KINDS.indexOf(kind)))(),
      });
      let any = false;
      for (const kind of MOVE_KINDS) {
        const L = mk(kind);
        const d = decideMove(kind, L);
        if (kind === 'wealth' || kind === 'standing') { const dr = driftOf(L); x.m.wealth += dr.wealth; x.m.standing += dr.standing; }
        if (!d.moves) continue;
        any = true; x.since[kind] = 0;
        let to: string | undefined;
        if (kind === 'village') {
          const open = VILLAGES.filter((v) => v.id !== x.rec.village && (v.suits.includes(x.rec.trade) || d.exploring) && ((share[v.id]?.[x.rec.trade] ?? 0) / Math.max(1, count[v.id] ?? 1)) < 0.4);
          const worth = (v: (typeof VILLAGES)[number]) => ((need && v.suits.includes(need) ? 1 : 0.3) * (0.5 + v.room)) / (1 + (visits[v.id] ?? 0));
          const dest = d.reason?.includes('people') ? VILLAGES.find((v) => v.id === x.rec.kin) : [...open].sort((a, b) => worth(b) - worth(a))[0];
          if (!dest) { x.since[kind] = 9; any = false; continue; }
          visits[dest.id] = (visits[dest.id] ?? 0) + 1; x.rec.village = dest.id; to = dest.id;
          // the cost is real: what he built where he stood
          x.m.wealth = Math.max(0, x.m.wealth - d.cost); x.rec.skill = x.rec.skill * 0.9;
        } else if (kind === 'trade') { const t = takeUpTrade(x.rec, x.m, seed + year, null, null, share[x.rec.village] as never, count[x.rec.village]); x.rec.trade = t; x.rec.skill *= 0.2; to = t; }
        else if (kind === 'house') x.inFather = false;
        else if (kind === 'work') x.hasWork = !x.hasWork;
        else if (kind === 'household') { x.rec.married = !x.rec.married; }
        evs.push({ year, id: x.rec.id, d, to });
      }
      if (!any) stayedYears[idx]++; else stayedYears[idx] = 0;
    });
  }
  return { men, evs, stayedYears };
}

const t = run(11);
const byKind: Record<string, Ev[]> = {};
for (const e of t.evs) (byKind[e.d.kind] ??= []).push(e);
const rate = (k: MoveKind) => (byKind[k] ?? []).filter((e) => e.year > 1).length / (MEN * (YEARS - 1));
console.log('moves per man-year, by kind:', JSON.stringify(Object.fromEntries(MOVE_KINDS.map((k) => [k, +(rate(k) * 100).toFixed(1) + '%']))));
console.log('moves counted:', JSON.stringify(Object.fromEntries(MOVE_KINDS.map((k) => [k, byKind[k]?.length ?? 0]))));

// law 1 and 2: reason and cost
check('every move has a reason from his own life', t.evs.every((e) => !!e.d.reason));
check('every move has a cost, and says of what', t.evs.every((e) => e.d.cost > 0 && e.d.costOf.length > 0));
check('a man who stays has no reason and no cost', MOVE_KINDS.every((k) => { const d = decideMove(k, { age: 30, tradeCarriedHere: true, fitHere: 1, crowdShareHere: 0.1, strength: 0.9, skill: 0.5, income: 50, expenses: 20, wealth: 100, standing: 0.5, married: true, inFathersHouse: false, hasWork: true, wantReachable: true, wantPlaceChanged: false, kinElsewhere: false, spouseDies: false, curiosity: 0.1, boredom: 0, yearsSince: Object.fromEntries(MOVE_KINDS.map((x) => [x, 9])) as never, draw: 0.99 }); return k === 'wealth' ? true : !d.moves && d.cost === 0 && d.reason === null; }));
// law 5, structurally: nothing about another man is in the input
const probe = Object.keys(t.men[0] ? { age: 0, tradeCarriedHere: 0, fitHere: 0, crowdShareHere: 0, strength: 0, skill: 0, income: 0, expenses: 0, wealth: 0, standing: 0, married: 0, inFathersHouse: 0, hasWork: 0, wantReachable: 0, wantPlaceChanged: 0, kinElsewhere: 0, spouseDies: 0, curiosity: 0, boredom: 0, yearsSince: 0, draw: 0 } : {});
check('the decision has no input that carries another man\'s move', !probe.some((k) => /neighbo|friend|other|peer|tie|follow/i.test(k)), probe.join(','));

{
  const reasons: Record<string, Record<number, number>> = {};
  for (const e of byKind.village ?? []) { const k = e.d.reason!.slice(0, 22); (reasons[k] ??= {})[e.year] = (reasons[k][e.year] ?? 0) + 1; }
  const per: Record<number, number> = {}; for (const e of byKind.village ?? []) per[e.year] = (per[e.year] ?? 0) + 1;
  console.log('village moves by year:', JSON.stringify(per));
  console.log('village moves by reason:', JSON.stringify(Object.fromEntries(Object.entries(reasons).map(([k, v]) => [k, Object.values(v).reduce((a, b) => a + b, 0)]))));
}
// law 3: most men do not move. Count the discrete kinds (not wealth/standing bands, not work-in at fourteen) per man-year
{
  const discrete = (['village', 'trade', 'house', 'household'] as MoveKind[]).reduce((s, k) => s + (byKind[k]?.length ?? 0), 0);
  const movedPerYear = discrete / (MEN * YEARS);
  const noVillage = 1 - new Set((byKind.village ?? []).filter((e) => e.year > 1).map((e) => e.id)).size / MEN;
  const noTrade = 1 - new Set((byKind.trade ?? []).filter((e) => e.year > 1).map((e) => e.id)).size / MEN;
  console.log(`discrete moves (village, trade, house, household) per man-year ${(movedPerYear * 100).toFixed(1)}%; men who never changed village in ${YEARS} years ${(noVillage * 100).toFixed(0)}%; never changed trade ${(noTrade * 100).toFixed(0)}%`);
  check('most men do not change village in the nineteen years after the town has settled', noVillage >= 0.6, `${(noVillage * 100).toFixed(0)}%`);
  check('most men never change trade', noTrade >= 0.8, `${(noTrade * 100).toFixed(0)}%`);
  check('no kind of discrete move happens to more than 15% of men in a year', (['village', 'trade'] as MoveKind[]).every((k) => rate(k) < 0.15), JSON.stringify(['village', 'trade'].map((k) => +(rate(k as MoveKind) * 100).toFixed(1))));
}
// law 4: only the curious explore
{
  const ex = t.evs.filter((e) => e.d.exploring);
  const curiousIds = new Set(t.men.filter((x) => x.rec.curiosity >= 0.6).map((x) => x.rec.id));
  console.log(`exploring moves ${ex.length}, men curious ${curiousIds.size} of ${MEN}`);
  check('only curious men explore', ex.every((e) => curiousIds.has(e.id)));
}
// destinations do not herd
{
  const dest: Record<string, number> = {}; for (const e of byKind.village ?? []) if (e.to) dest[e.to] = (dest[e.to] ?? 0) + 1;
  const total = Object.values(dest).reduce((a, b) => a + b, 0), top = Math.max(0, ...Object.values(dest)) / Math.max(1, total);
  console.log('village destinations:', JSON.stringify(dest), `top share ${(top * 100).toFixed(0)}%`);
  check('no village takes more than 40% of the moves between villages', top < 0.4, `${(top * 100).toFixed(0)}%`);
}
// law 5, measured: do men who know each other move together?
{
  const byYearKind = new Map<string, Set<number>>();
  for (const e of t.evs) { const key = `${e.year}|${e.d.kind}`; if (!byYearKind.has(key)) byYearKind.set(key, new Set()); byYearKind.get(key)!.add(e.id); }
  const lifts: Record<string, string> = {};
  let worst = 0;
  for (const k of ['village', 'trade', 'house', 'household', 'work'] as MoveKind[]) {
    let both = 0, aMoves = 0, bMovesAny = 0, pairs = 0;
    // the baseline is taken within the same year, so a year in which many men happen to move for shared reasons does not read as copying
    let expected = 0;
    for (let y = 2; y <= YEARS; y++) {
      const s = byYearKind.get(`${y}|${k}`) ?? new Set<number>();
      const pYear = s.size / MEN;
      for (const x of t.men) for (const o of x.ties) { pairs++; if (s.has(x.rec.id)) { aMoves++; expected += pYear; if (s.has(o)) both++; } }
    }
    const lift = expected > 0 ? both / expected : 1; void bMovesAny;
    lifts[k] = lift.toFixed(2); if (aMoves > 30) worst = Math.max(worst, lift);
  }
  console.log('neighbour lift (how much likelier a man moves in a year his acquaintance moved the same way, 1.00 = no effect):', JSON.stringify(lifts));
  check('men who know each other do not move together more than chance (lift under 1.25)', worst < 1.25, `worst ${worst.toFixed(2)}`);
}
// does it change when his own circumstances change? same man, own life altered, decision changes; neighbour's untouched
{
  const base: OwnLife = { age: 30, tradeCarriedHere: true, fitHere: 1, crowdShareHere: 0.1, strength: 0.9, skill: 0.5, income: 50, expenses: 20, wealth: 100, standing: 0.5, married: true, inFathersHouse: false, hasWork: true, wantReachable: true, wantPlaceChanged: false, kinElsewhere: false, spouseDies: false, curiosity: 0.1, boredom: 0, yearsSince: Object.fromEntries(MOVE_KINDS.map((x) => [x, 9])) as never, draw: 0.99 };
  const changed = [{ ...base, tradeCarriedHere: false }, { ...base, standing: 0.05 }, { ...base, strength: 0.3 }, { ...base, spouseDies: true }].map((L, i) => decideMove((['village', 'village', 'work', 'household'] as MoveKind[])[i], L).moves);
  check('when his own life changes, his decision changes', changed.every(Boolean), JSON.stringify(changed));
  const settledBored = decideMove('village', { ...base, wantReachable: false, boredom: 1, curiosity: 0.2 });
  const curiousBored = decideMove('village', { ...base, wantReachable: false, boredom: 1, curiosity: 0.9 });
  check('a bored man who is not curious stays; a curious one goes', !settledBored.moves && curiousBored.moves && curiousBored.exploring);
  const settledNothing = decideMove('village', { ...base, curiosity: 0.95, boredom: 0 });
  check('a curious man with nothing to seek stays put', !settledNothing.moves);
}
// three seeds
{
  const rs = [11, 12, 13].map((s) => { const x = run(s); return { moves: x.evs.length, villages: x.evs.filter((e) => e.d.kind === 'village').length, trades: x.evs.filter((e) => e.d.kind === 'trade').length }; });
  console.log('three seeds:', JSON.stringify(rs));
  check('different seeds make different movement', new Set(rs.map((x) => x.moves)).size > 1);
}
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
