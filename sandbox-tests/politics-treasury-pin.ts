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
import { townsmenRoute, newTownsmenStreaks, type TownsmenStreaks } from '../src/ai/noor-brain/economy/EconomyPoliticsTownsmenRoute';
import { crisisRoute, newRouteStreaks, type RouteStreaks } from '../src/ai/noor-brain/economy/EconomyPoliticsRoutes';
import { newConcession, concede, applyConcession, type ConcessionState } from '../src/ai/noor-brain/economy/EconomyPoliticsConcession';

const seed = Number(process.argv[2] ?? 7);
const to = Number(process.argv[3] ?? 1000);
const townChoice = (process.argv[4] || 'lowertax') as Answer;
// Which side of the treasury question this run is: 'concession' answers a townsmen crisis with a standing
// concession, 'old' answers it the old way, 'pin' is the old side with the crown's tax take forced onto the
// concession side's own path, so the old side's tax base can no longer decide what the crown collects.
const arm = (process.argv[5] || 'concession') as 'concession' | 'old' | 'pin';
const rec = 0.015;
const statePath = `/tmp/pin-state-${arm}${seed}.json`;
const out = `/tmp/pin-${arm}${seed}.txt`;
const targetPath = `/tmp/pin-target-${seed}.txt`;

let eco: Economy; let rest: Float64Array; let pol: PoliticsState; let mem: NeighbourMemory;
let streaks: TownsmenStreaks = newTownsmenStreaks();
let concession: ConcessionState = newConcession();
let hstreaks: RouteStreaks = newRouteStreaks();
let crises: Record<string, number> = {};
let counts: Record<string, number> = {}; let raidYears = 0, tributeYears = 0, tradeYears = 0, demandYears = 0, paidYears = 0, leviedYears = 0;
const yearOf = (s: { state: string }): number => Number((JSON.parse(s.state) as { year: number }).year);
let pinMoved = 0;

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
  demandYears = sv.demandYears ?? 0; paidYears = sv.paidYears ?? 0; leviedYears = sv.leviedYears ?? 0; pinMoved = (sv as unknown as { pinMoved?: number }).pinMoved ?? 0;
  if (existsSync(out)) {
    const keepYear = yearOf(saved);
    const keep = readFileSync(out, 'utf8').split('\n').filter((l) => l && Number(l.split(' ')[0]) <= keepYear);
    writeFileSync(out, keep.map((l) => l + '\n').join(''));
  }
  if (arm === 'concession' && existsSync(targetPath)) {
    const kt = yearOf(saved);
    const keepT = readFileSync(targetPath, 'utf8').split('\n').filter((l) => l && Number(l.split(' ')[0]) <= kt);
    writeFileSync(targetPath, keepT.map((l) => l + '\n').join(''));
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
// INSTRUMENT (my own file, no game code touched): the kingdom's tax is
// min(rate * income above the threshold, cash in the household's hands). This records both sides of that min
// once a year, at the moment the crown collects, so the base is seen rather than inferred.
type BaseSnap = { year: number; taxable: number; cashHeld: number; cappedHh: number; baseHh: number; households: number; rate: number; threshold: number; fav: number };
let snap: BaseSnap = { year: -1, taxable: 0, cashHeld: 0, cappedHh: 0, baseHh: 0, households: 0, rate: 0, threshold: 0, fav: 0 };
let taxThisYear = 0;
const pinTarget = new Map<number, number>();
if (arm === 'pin' && existsSync(targetPath)) {
  for (const line of readFileSync(targetPath, 'utf8').split('\n')) {
    if (!line) continue;
    const bits = line.split(' ');
    pinTarget.set(Number(bits[0]), Number(bits[1]));
  }
}
function measureBase(): void {
  const kk = (eco as unknown as { k: { year: number; w: { n: number; income: Float64Array; cash: Float64Array; purseTotal: () => number }; cur: { h?: { m: number; inv: Int32Array; ae: Float64Array } }; cfg: { tax_rate: number; tax_threshold: number }; society?: { authority?: { tax_rate?: number | null; tax_threshold?: number | null; favouritism?: number } } } }).k;
  const hh = kk.cur.h;
  if (!hh) return;
  const auth = kk.society?.authority;
  const rate = auth?.tax_rate ?? kk.cfg.tax_rate;
  const threshold = auth?.tax_threshold ?? kk.cfg.tax_threshold;
  const fav = auth?.favouritism ?? 0;
  const basket = (kk as unknown as { basketNow: () => number }).basketNow();
  const m = hh.m;
  const incH = new Float64Array(m); const cashH = new Float64Array(m);
  for (let i = 0; i < kk.w.n; i++) { const h = hh.inv[i]; incH[h] += kk.w.income[i]; cashH[h] += kk.w.cash[i]; }
  let taxable = 0; let capped = 0; let binds = 0;
  for (let h = 0; h < m; h++) {
    const t = Math.max(incH[h] - threshold * basket * hh.ae[h], 0);
    taxable += t;
    if (rate * t > Math.max(cashH[h], 0)) capped++; else binds++;
  }
  snap = { year: kk.year, taxable, cashHeld: kk.w.purseTotal(), cappedHh: capped, baseHh: binds, households: m, rate, threshold, fav };
}
function wrapPay(eco: any): void {
  const w = eco.k.w;
  if (w.__wrapped) return;
  const orig = w.pay.bind(w);
  w.pay = (i: number, delta: number, cause: string, party: string, to?: number, sink?: string) => {
    if (party === 'crown' || to === -1) {
      const key = `${cause}|${party}|${delta >= 0 ? 'in' : 'out'}`;
      flows[key] = (flows[key] ?? 0) + Math.abs(delta);
    }
    if (cause === 'tax' && party === 'crown') {
      taxThisYear += Math.abs(delta);
      if (snap.year !== (eco as unknown as { k: { year: number } }).k.year) measureBase();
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
  if (arm !== 'old') applyConcession(eco, concession);
  answerPrice(eco, before);
  const r = workTheFallow(eco, rest, rec); rest = r.rest;
  const g = limitGround(eco, rec);
  const auth = (eco as unknown as { k: { society?: { authority?: { tax_rate?: number; favouritism?: number } } } }).k.society?.authority;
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
  const hRoute = h.route === 'magnates' ? 'magnates' : null;
  const route = townsmenRoute(k.year, streaks, { levied, political: tw.political }); streaks = route.streaks;
  // the old side keeps the old route set, so the two sides differ only in the answer given at a townsmen crisis
  const routeKind = arm === 'old' ? h.route : (hRoute ?? route.route);
  if (routeKind === 'magnates') {
    const a = answerChallenge(eco, pol, 'buy'); pol = a.state;
    crises.magnates = (crises.magnates ?? 0) + 1;
    appendFileSync(out, `${y.year} CRISIS magnates cause ${ar.cause} pol ${ar.political.toFixed(3)} answered ${a.result.choice} loyalty ${a.result.loyaltyBefore.toFixed(3)} -> ${a.result.loyaltyAfter.toFixed(3)} standing ${a.result.standingBefore.toFixed(3)} -> ${a.result.standingAfter.toFixed(3)} ground ${a.result.groundTaken.toFixed(0)} treasury ${k.w.treasury.toFixed(2)}\n`);
  } else if (routeKind === 'townsmen') {
    const chargeBefore = charge;
    const loyaltyBefore = tw.political;
    // a townsmen crisis is answered by a standing concession, not by halving the base rate: answerChallenge's
    // 'lowertax' cuts the base, which is custom itself, and that is exactly what was measured to reach nothing
    const a = arm === 'old'
      ? answerChallenge(eco, pol, townChoice)
      : townChoice === 'lowertax'
      ? { result: { choice: townChoice, year: k.year, goldSpent: 0, groundTaken: 0, loyaltyBefore: pol.elite, loyaltyAfter: pol.elite, standingBefore: y.legitimacy, standingAfter: y.legitimacy, note: 'a share of the crown own take, given up for good' }, state: pol }
      : answerChallenge(eco, pol, townChoice);
    pol = a.state;
    let chargeAfter = chargeBefore;
    if (arm === 'old') {
      const authO = (eco as unknown as { k: { society?: { authority?: { tax_rate?: number } } } }).k.society?.authority;
      chargeAfter = authO?.tax_rate ?? k.cfg.tax_rate;
    } else if (townChoice === 'lowertax') {
      const prevShare = concession.share;
      const kingMult = chargeBefore / (baseTax * (1 - prevShare));
      concession = concede(concession);
      const auth2 = (eco as unknown as { k: { society?: { authority?: { tax_rate?: number } } } }).k.society?.authority;
      if (auth2) auth2.tax_rate = baseTax * kingMult * (1 - concession.share);
      chargeAfter = baseTax * kingMult * (1 - concession.share);
    }
    const twAfter = readTownsmen({ charge: chargeAfter, baseTax: k.cfg.tax_rate, favouritism: fav, warCost, treasury: k.w.treasury, adults: adults2, riotsRemembered: Math.min(1, riotMem) });
    crises.townsmen = (crises.townsmen ?? 0) + 1;
    appendFileSync(out, `${y.year} CRISIS townsmen cause ${tw.cause} warCost ${warCost.toFixed(2)} levied ${levied} concession ${concession.share.toFixed(2)} charge ${chargeBefore.toFixed(3)}->${chargeAfter.toFixed(3)} townspol ${loyaltyBefore.toFixed(3)}->${twAfter.political.toFixed(3)} standing ${a.result.standingBefore.toFixed(3)}->${a.result.standingAfter.toFixed(3)} answer ${a.result.choice}\n`);
  }
  const taxRuleTake = taxThisYear;
  // the pin: the crown's take is moved onto the concession side's own path for this year, so what the crown
  // collects no longer depends on the old side's tax base. The move is taken from the households in proportion
  // to the cash they hold and given back the same way, so no coin is created or destroyed.
  let pinDiff = 0;
  if (arm === 'pin') {
    const target = pinTarget.get(y.year);
    if (target !== undefined) {
      pinDiff = target - taxThisYear;
      if (Math.abs(pinDiff) > 1e-9) {
        const w2 = (eco as unknown as { k: { w: { n: number; cash: Float64Array; treasury: number; purseTotal: () => number; pay: (i: number, d: number, c: string, p: string) => void } } }).k.w;
        if (pinDiff > 0) {
          const total = Math.max(w2.purseTotal(), 1e-9);
          let taken = 0;
          for (let i = 0; i < w2.n; i++) {
            const c = Math.max(w2.cash[i], 0);
            if (c <= 0) continue;
            const take = Math.min(c, pinDiff * c / total);
            if (take > 0) { w2.pay(i, -take, 'tax', 'crown'); taken += take; }
          }
          w2.treasury += taken; pinMoved += taken;
        } else {
          const give = Math.min(-pinDiff, w2.treasury);
          if (give > 0) {
            const per = give / Math.max(w2.n, 1);
            let given = 0;
            for (let i = 0; i < w2.n; i++) { w2.pay(i, per, 'tax', 'crown'); given += per; }
            w2.treasury -= given; pinMoved -= given;
          }
        }
      }
    }
  }
  if (arm === 'concession') appendFileSync(targetPath, `${y.year} ${taxThisYear.toFixed(3)}\n`);
  appendFileSync(out, `${y.year} people ${y.people} opinion ${y.opinion.toFixed(3)} legit ${y.legitimacy.toFixed(3)} elite ${y.elite.toFixed(3)}`
    + ` landed ${y.currents.landed.toFixed(3)} towns ${y.currents.townsmen.toFixed(3)} landless ${y.currents.landless.toFixed(3)} hungry ${y.currents.hungry.toFixed(3)}`
    + ` hunger ${(y.hunger * 100).toFixed(1)} price ${y.price.toFixed(2)} soil ${r.year.soil_after.toFixed(3)} croppedShare ${(g.cropped / 140000).toFixed(2)} channel ${y.channel}`
    + ` pol ${ar.political.toFixed(3)} sat ${y.elite.toFixed(3)} townspol ${tw.political.toFixed(3)} charge ${charge.toFixed(3)} base ${baseTax.toFixed(3)} warCost ${warCost.toFixed(2)} cause ${tw.cause} hcause ${ar.cause} treasury ${k.w.treasury.toFixed(2)} demanded ${demanded ? 1 : 0} paid ${demanded && !raided && warCost === 0 ? 1 : 0} terms ${tw.terms.security.toFixed(2)},${tw.terms.custom.toFixed(2)},${tw.terms.influence.toFixed(2)},${tw.terms.obligations.toFixed(2)},${tw.terms.payment.toFixed(2)}`
    + ` purse ${snap.cashHeld.toFixed(2)} taxable ${snap.taxable.toFixed(2)} capped ${snap.cappedHh} basebinds ${snap.baseHh} hh ${snap.households} rate ${snap.rate.toFixed(4)} thresh ${snap.threshold.toFixed(3)} fav ${snap.fav.toFixed(3)} tax ${taxRuleTake.toFixed(3)} pin ${pinDiff.toFixed(3)} pinmoved ${pinMoved.toFixed(2)}\n`);
  {
    const parts: string[] = [];
    for (const [kk, vv] of Object.entries(flows)) parts.push(`${kk}=${vv.toFixed(3)}`);
    appendFileSync(out.replace(/\.txt$/, '.flows'), `${y.year} treasury_in ${(k.w.treasury - treasuryAtYearStart).toFixed(3)} ${parts.join(' ')}\n`);
    flows = {};
  }
  treasuryAtYearStart = k.w.treasury;
  taxThisYear = 0;
  savedSince++;
  if (savedSince >= 10) { savedSince = 0; writeFileSync(statePath, JSON.stringify({ state: JSON.stringify(eco.exportState()), rest: Array.from(rest), pol, mem, counts, raidYears, tributeYears, tradeYears, streaks, crises, concession, demandYears, paidYears, leviedYears, hstreaks, pinMoved })); }
  if (k.year % 100 === 0) console.log(`${y.year} people ${y.people} legit ${y.legitimacy.toFixed(2)} townspol ${tw.political.toFixed(2)} charge ${charge.toFixed(3)} (${((Date.now()-t0)/1000).toFixed(0)}s)`);
  // Clean stop: save and exit before the external timeout can kill the
  // process, so no years are thrown away on a resume.
  if (Date.now() - t0 > 110000) break;
}
writeFileSync(statePath, JSON.stringify({ state: JSON.stringify(eco.exportState()), rest: Array.from(rest), pol, mem, counts, raidYears, tributeYears, tradeYears, streaks, crises, concession, demandYears, paidYears, leviedYears, hstreaks, pinMoved }));
console.log('saved at year', k.year, 'crises', JSON.stringify(crises), 'demands', demandYears, 'paid', paidYears, 'levied', leviedYears);
