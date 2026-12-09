import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { B3_SOIL } from '../src/ai/noor-brain/economy/EconomyWorldTape';
import { answerPrice } from '../src/ai/noor-brain/economy/EconomyLandTenancy';
import { workTheFallow, newRest } from '../src/ai/noor-brain/economy/EconomySoilPractice';
import { limitGround } from '../src/ai/noor-brain/economy/EconomyGroundLimit';
import { politicsYear, newPoliticsState, type PoliticsState } from '../src/ai/noor-brain/economy/EconomyPolitics';
import { neighbourYear, newNeighbourMemory, type NeighbourMemory } from '../src/ai/noor-brain/economy/EconomyNeighbours';
import { answerChallenge, type Answer } from '../src/ai/noor-brain/economy/EconomyPoliticsAnswer';
import { readAristocracy } from '../src/ai/noor-brain/economy/EconomyPoliticsAristocracy';
import { readTownsmen } from '../src/ai/noor-brain/economy/EconomyPoliticsTownsmen';
import { crisisRoute, newRouteStreaks, type RouteStreaks } from '../src/ai/noor-brain/economy/EconomyPoliticsRoutes';
import { townsmenRoute, newTownsmenStreaks, type TownsmenStreaks } from '../src/ai/noor-brain/economy/EconomyPoliticsTownsmenRoute';
import { newConcession, concede, applyConcession, type ConcessionState } from '../src/ai/noor-brain/economy/EconomyPoliticsConcession';

const seed = Number(process.argv[2] ?? 7);
const to = Number(process.argv[3] ?? 1000);
const townChoice = (process.argv[4] || 'lowertax') as Answer;
// The cheap test the outside pass asked for, on the mechanics the game already has: the same kingdom, the same total
// cash, split three ways at the start. 'base' leaves the opening purse as the game deals it, 'equal' gives every
// person the same, 'conc' gives the richest tenth eight tenths of it. If the three behave the same, then a household
// balance sheet that tells cash from assets would have nothing in the present model to act on.
const arm = (process.argv[5] || 'base') as 'base' | 'equal' | 'conc' | 'tiny';
const rec = 0.015;
let splitDone = false;
const statePath = `/tmp/splitr-state-${arm}${seed}.json`;
const out = `/tmp/splitr-${arm}${seed}.txt`;

let eco: Economy; let rest: Float64Array; let pol: PoliticsState; let mem: NeighbourMemory;
let streaks: TownsmenStreaks = newTownsmenStreaks();
let concession: ConcessionState = newConcession();
let hstreaks: RouteStreaks = newRouteStreaks();
let crises: Record<string, number> = {};
let counts: Record<string, number> = {}; let raidYears = 0, tributeYears = 0, tradeYears = 0, demandYears = 0, paidYears = 0, leviedYears = 0;
const yearOf = (s: { state: string }): number => Number((JSON.parse(s.state) as { year: number }).year);

if (existsSync(statePath)) {
  const saved = JSON.parse(readFileSync(statePath, 'utf8')) as { state: string; rest: number[]; pol: PoliticsState; mem: NeighbourMemory; counts: Record<string, number>; raidYears: number; tributeYears: number; tradeYears: number };
  eco = Economy.fromState(JSON.parse(saved.state) as Record<string, unknown>);
  rest = Float64Array.from(saved.rest);
  pol = { legitimacy: saved.pol.legitimacy, elite: saved.pol.elite, record: saved.pol.record ?? [], challengeYears: saved.pol.challengeYears ?? 0 };
  mem = saved.mem ?? newNeighbourMemory();
  streaks = (saved as unknown as { streaks?: TownsmenStreaks }).streaks ?? newTownsmenStreaks();
  concession = (saved as unknown as { concession?: ConcessionState }).concession ?? newConcession();
  hstreaks = (saved as unknown as { hstreaks?: RouteStreaks }).hstreaks ?? newRouteStreaks();
  crises = (saved as unknown as { crises?: Record<string, number> }).crises ?? {};
  counts = saved.counts ?? {}; raidYears = saved.raidYears ?? 0; tributeYears = saved.tributeYears ?? 0; tradeYears = saved.tradeYears ?? 0;
  const sv = saved as unknown as { demandYears?: number; paidYears?: number; leviedYears?: number };
  demandYears = sv.demandYears ?? 0; paidYears = sv.paidYears ?? 0; leviedYears = sv.leviedYears ?? 0; splitDone = (saved as unknown as { splitDone?: boolean }).splitDone ?? false;
  if (existsSync(out)) {
    const keepYear = yearOf(saved);
    const keep = readFileSync(out, 'utf8').split('\n').filter((l) => l && Number(l.split(' ')[0]) <= keepYear);
    writeFileSync(out, keep.map((l) => l + '\n').join(''));
  }
} else {
  eco = new Economy({ seed, limits_enabled: true, ...B3_SOIL }, undefined, undefined, { kings: true, emergence: true });
  rest = newRest((eco as unknown as { k: { w: { n: number; land: Float64Array; soil: number } } }).k.w);
  pol = newPoliticsState(); mem = newNeighbourMemory();
  writeFileSync(out, '');
}
// INSTRUMENT (my own file, no game code touched): every money movement the
// world records is passed through w.pay with a cause and a party. Wrapping it
// gives a per-year account of what reaches the crown and what leaves it, which
// the log's purse alone cannot show.
let flows: Record<string, number> = {};
let treasuryAtYearStart = 0;
function wrapPay(eco: any): void {
  const w = eco.k.w;
  if (w.__wrapped) return;
  const orig = w.pay.bind(w);
  w.pay = (i: number, delta: number, cause: string, party: string, to?: number, sink?: string) => {
    if (party === 'crown' || to === -1) {
      const key = `${cause}|${party}|${delta >= 0 ? 'in' : 'out'}`;
      flows[key] = (flows[key] ?? 0) + Math.abs(delta);
    }
    return orig(i, delta, cause, party, to, sink);
  };
  w.__wrapped = true;
}
wrapPay(eco as any);
const k = (eco as unknown as { k: { year: number; w: { n: number; p_food: number; treasury: number; land: Float64Array; soil: number }; cur: Record<string, unknown> } }).k;
const t0 = Date.now(); let savedSince = 0;
treasuryAtYearStart = (eco as unknown as { k: { w: { treasury: number } } }).k.w.treasury;
while (k.year < to) {
  const before = k.w.p_food;
  eco.advance(1);
  {
    const w0 = (eco as unknown as { k: { year: number; w: { n: number; cash: Float64Array } } }).k.w;
    const n0 = w0.n;
    if (arm === 'tiny' && !splitDone && k.year >= 100) {
      // a perturbation far below any real rule: one hundredth of a coin in one purse, and nothing else
      w0.cash[0] += 0.01;
      splitDone = true;
      appendFileSync(out, `${k.year} TINY one hundredth of a coin added to one purse of ${n0}, total now ${(w0.cash[0]).toFixed(2)}\n`);
    }
    if (arm !== 'base' && arm !== 'tiny' && !splitDone && k.year >= 100) {
      // DESIGN CHOICE (not a measured result): the split moves only the cash people hold. A person who owes keeps the
      // debt exactly; the first version overwrote every purse, which erased all debts at year 100 along with
      // changing who held the cash. The positive pool is what is redistributed; the total of it is kept.
      let total = 0; let debts = 0;
      const holders: number[] = [];
      for (let i2 = 0; i2 < n0; i2++) { const c = w0.cash[i2]; if (c >= 0) { total += c; holders.push(i2); } else debts += c; }
      if (arm === 'equal') {
        const per = total / Math.max(holders.length, 1);
        for (const h2 of holders) w0.cash[h2] = per;
      } else {
        // the richest tenth is ranked by the cash people actually hold, not by their place in the list: the first
        // version gave the share to the first tenth of the slots, who are not the richest.
        const kk2 = Math.max(1, Math.floor(holders.length * 0.1));
        const order = holders.slice().sort((p2, q2) => w0.cash[q2] - w0.cash[p2] || p2 - q2);
        const rich = 0.8 * total / kk2;
        const rest = 0.2 * total / Math.max(holders.length - kk2, 1);
        for (let r2 = 0; r2 < order.length; r2++) w0.cash[order[r2]] = r2 < kk2 ? rich : rest;
      }
      appendFileSync(out, `${k.year} SPLITDEBTS kept ${debts.toFixed(2)} among ${n0 - holders.length} people; positive pool ${total.toFixed(2)} among ${holders.length}\n`);
      splitDone = true;
      let after = 0;
      for (let i2 = 0; i2 < n0; i2++) after += w0.cash[i2];
      appendFileSync(out, `${k.year} SPLIT arm ${arm} before ${total.toFixed(2)} after ${after.toFixed(2)} people ${n0} richest ${Math.max(...Array.from(w0.cash.slice(0, n0))).toFixed(2)} poorest ${Math.min(...Array.from(w0.cash.slice(0, n0))).toFixed(2)}\n`);
    }
  }

  answerPrice(eco, before);
  const r = workTheFallow(eco, rest, rec); rest = r.rest;
  const g = limitGround(eco, rec);
  const auth = (eco as unknown as { k: { society?: { authority?: { tax_rate?: number; favouritism?: number } } } }).k.society?.authority;
  { const wf: any = k.w; if (wf.age) wf.age.fill(0, wf.n); } // fix: only living slots count (see patches/age-living-only)
  const o = politicsYear(eco, pol, { taxRate: auth?.tax_rate ?? k.cfg.tax_rate, favouritism: auth?.favouritism ?? 0 }); pol = o.state;
  const y = o.year;
  const hh2 = (k.cur as unknown as { h?: { m: number; n_adults: Int16Array } }).h;
  let adults2 = 0;
  if (hh2) for (let i = 0; i < hh2.m; i++) adults2 += hh2.n_adults[i];
  let riotMem = 0;
  for (const e of pol.record) { if (e.kind !== 'riot') continue; const age = k.year - e.year; if (age < 0) continue; riotMem += e.weight * Math.pow(0.5, age / 30); }
  const granary = Number((k.cur as { food_stock?: number }).food_stock ?? k.cur.food_supply ?? 0);
  const n = neighbourYear({ year: k.year, price: k.w.p_food, people: k.w.n, standing: y.legitimacy, treasury: k.w.treasury, granary }, mem);
  for (const m of n.moves) counts[m.act] = (counts[m.act] ?? 0) + 1;
  const raided = n.moves.some((m) => m.act === 'raid');
  if (raided) raidYears++;
  if (n.tributeDemanded > 0) tributeYears++;
  if (n.moves.some((m) => m.act === 'trade')) tradeYears++;
  // the crown's own decision, authored for the measurement because in the game the player makes it: pay a demand from
  // the treasury when the treasury can, otherwise lay it on the towns; a raid has to be met by mustering.
  const demanded = n.tributeDemanded > 0;
  if (demanded) demandYears++;
  let levied = raided;
  if (demanded) {
    if (!raided && k.w.treasury >= n.tributeDemanded) { k.w.treasury -= n.tributeDemanded; paidYears++; }
    else levied = true;
  }
  if (levied) leviedYears++;
  const warCost = levied ? (raided ? 1 : 0.5) : 0;
  mem = { boldness: n.boldnessAfter, lastPaid: n.lastPaidAfter, lastRaided: n.lastRaidedAfter, grievances: mem.grievances };

  const charge = auth?.tax_rate ?? k.cfg.tax_rate;
  const baseTax = k.cfg.tax_rate;
  const fav = auth?.favouritism ?? 0;
  const ar = readAristocracy({
    taxRate: charge, baseTax, favouritism: fav, warCost, treasury: k.w.treasury, adults: adults2,
    schooledShare: 0, riotsRemembered: Math.min(1, riotMem), confiscations: 0,
  });
  const tw = readTownsmen({ charge, baseTax, favouritism: fav, warCost, treasury: k.w.treasury, adults: adults2, riotsRemembered: Math.min(1, riotMem) });
  // both routes live, as they are in the old-route runs: only the townsmen's route is the new one
  const h = crisisRoute(y, hstreaks, { favouritism: fav, political: ar.political }); hstreaks = h.streaks;
  const routeKind = h.route;
  if (routeKind === 'magnates') {
    const a = answerChallenge(eco, pol, 'buy'); pol = a.state;
    crises.magnates = (crises.magnates ?? 0) + 1;
    appendFileSync(out, `${y.year} CRISIS magnates cause ${ar.cause} pol ${ar.political.toFixed(3)} answered ${a.result.choice} loyalty ${a.result.loyaltyBefore.toFixed(3)} -> ${a.result.loyaltyAfter.toFixed(3)} standing ${a.result.standingBefore.toFixed(3)} -> ${a.result.standingAfter.toFixed(3)} ground ${a.result.groundTaken.toFixed(0)} treasury ${k.w.treasury.toFixed(2)}\n`);
  } else if (routeKind === 'townsmen') {
    const chargeBefore = charge;
    const loyaltyBefore = tw.political;
    const a = answerChallenge(eco, pol, townChoice); pol = a.state;
    const auth2 = (eco as unknown as { k: { society?: { authority?: { tax_rate?: number } } } }).k.society?.authority;
    const chargeAfter = auth2?.tax_rate ?? k.cfg.tax_rate;
    const twAfter = readTownsmen({ charge: chargeAfter, baseTax: k.cfg.tax_rate, favouritism: fav, warCost, treasury: k.w.treasury, adults: adults2, riotsRemembered: Math.min(1, riotMem) });
    crises.townsmen = (crises.townsmen ?? 0) + 1;
    appendFileSync(out, `${y.year} CRISIS townsmen cause ${tw.cause} warCost ${warCost.toFixed(2)} levied ${levied} concession ${concession.share.toFixed(2)} charge ${chargeBefore.toFixed(3)}->${chargeAfter.toFixed(3)} townspol ${loyaltyBefore.toFixed(3)}->${twAfter.political.toFixed(3)} standing ${a.result.standingBefore.toFixed(3)}->${a.result.standingAfter.toFixed(3)} answer ${a.result.choice}\n`);
  }
  let purseNow = 0; let cashPoor = 0;
  const cashes: number[] = [];
  {
    const w3 = (eco as unknown as { k: { w: { n: number; cash: Float64Array } } }).k.w;
    for (let i = 0; i < w3.n; i++) { const c = w3.cash[i]; cashes.push(c); purseNow += c; if (c < 1) cashPoor++; }
    cashes.sort((a, b) => b - a);
  }
  const k10 = Math.max(1, Math.floor(cashes.length * 0.1));
  let topSum = 0;
  for (let i = 0; i < k10; i++) topSum += cashes[i];
  // the share is of the cash people hold (positive balances); a net purse with debts in it made the first version read above 1.
  let posSum = 0, negSum = 0;
  for (const c of cashes) { if (c > 0) posSum += c; else negSum += c; }
  const topShare = posSum > 0 ? topSum / posSum : 0;
  appendFileSync(out, `${y.year} people ${y.people} opinion ${y.opinion.toFixed(3)} legit ${y.legitimacy.toFixed(3)} elite ${y.elite.toFixed(3)}`
    + ` landed ${y.currents.landed.toFixed(3)} towns ${y.currents.townsmen.toFixed(3)} landless ${y.currents.landless.toFixed(3)} hungry ${y.currents.hungry.toFixed(3)}`
    + ` hunger ${(y.hunger * 100).toFixed(1)} price ${y.price.toFixed(2)} soil ${r.year.soil_after.toFixed(3)} croppedShare ${(g.cropped / 140000).toFixed(2)} channel ${y.channel}`
    + ` pol ${ar.political.toFixed(3)} sat ${y.elite.toFixed(3)} townspol ${tw.political.toFixed(3)} charge ${charge.toFixed(3)} base ${baseTax.toFixed(3)} warCost ${warCost.toFixed(2)} cause ${tw.cause} hcause ${ar.cause} treasury ${k.w.treasury.toFixed(2)} demanded ${demanded ? 1 : 0} paid ${demanded && !raided && warCost === 0 ? 1 : 0} terms ${tw.terms.security.toFixed(2)},${tw.terms.custom.toFixed(2)},${tw.terms.influence.toFixed(2)},${tw.terms.obligations.toFixed(2)},${tw.terms.payment.toFixed(2)}`
    + ` purse ${purseNow.toFixed(2)} topshare ${topShare.toFixed(4)} negcash ${negSum.toFixed(2)} cashpoor ${cashPoor}\n`);
  {
    const parts: string[] = [];
    for (const [kk, vv] of Object.entries(flows)) parts.push(`${kk}=${vv.toFixed(3)}`);
    appendFileSync(out.replace(/\.txt$/, '.flows'), `${y.year} treasury_in ${(k.w.treasury - treasuryAtYearStart).toFixed(3)} ${parts.join(' ')}\n`);
    flows = {};
  }
  treasuryAtYearStart = k.w.treasury;
  savedSince++;
  if (savedSince >= 10) { savedSince = 0; writeFileSync(statePath, JSON.stringify({ state: JSON.stringify(eco.exportState()), rest: Array.from(rest), pol, mem, counts, raidYears, tributeYears, tradeYears, streaks, crises, concession, demandYears, paidYears, leviedYears, hstreaks, splitDone })); }
  if (k.year % 100 === 0) console.log(`${y.year} people ${y.people} legit ${y.legitimacy.toFixed(2)} townspol ${tw.political.toFixed(2)} charge ${charge.toFixed(3)} (${((Date.now()-t0)/1000).toFixed(0)}s)`);
  // Clean stop: save and exit before the external timeout can kill the
  // process, so no years are thrown away on a resume.
  if (Date.now() - t0 > 110000) break;
}
writeFileSync(statePath, JSON.stringify({ state: JSON.stringify(eco.exportState()), rest: Array.from(rest), pol, mem, counts, raidYears, tributeYears, tradeYears, streaks, crises, concession, demandYears, paidYears, leviedYears, hstreaks, splitDone }));
console.log('saved at year', k.year, 'crises', JSON.stringify(crises), 'demands', demandYears, 'paid', paidYears, 'levied', leviedYears);
