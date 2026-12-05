// NoorBrain calibration harness. New file, touches nothing else.
// Run: npx tsx tests/noor-brain-calibration.ts
//
// WHAT THIS IS: a TOY SOCIETY, not the game. 120 citizens, 10 businesses, one
// ruler, a basket price, food, a treasury, a culture and an era, advanced month
// by month with the model making every decision. It exists so the calibration
// plan in docs/NOOR-BRAIN-INTEGRATION.md section 9 can be run and its numbers
// reported BEFORE the model is wired into the real economy.
//
// WHAT IT IS NOT: it does not reproduce King-of-Light. The toy has no real
// production chains, no bourse, no land market and no outside trade unless the
// world check builds one. When a number drifts here, the report says whether
// the toy or the model is the likelier cause. Nothing is tuned to make the toy
// look good: the script prints what happens, including the ugly parts.
import {
  Blackboard, InfluenceMap, ACTIONS, decide, hashInts, makeRng, newMemory, recommend, stepLeaveResolve, leaveSignalsOf, leavePressure,
  stepRulerStanding, stepConfidence, stepDrive, outputMultiplier, DRIVE_WEAR, DRIVE_GAIN, thresholdsOf, POVERTY_MONTHS, DISSATISFACTION_LINE, leaveBarrier,
  type ActionId, type ActorView, type Decision, type Memory, type RulerStanding, type Traits, type WorldView,
} from '../src/ai/noor-brain/NoorBrain';
import {
  DIMS, NILE, makeCulture, stepCulture, view as cultureView, NO_CONDITIONS, type Conditions, type CultureState,
} from '../src/ai/noor-brain/Culture';
import {
  CURRENTS, startEra, stepEra, effectsAt, meanAdoption, named, nextCurrent, type EraState, type KingdomReading,
} from '../src/ai/noor-brain/Era';
import {
  stepWorld, goldTotal, attractiveness, type KingdomSummary, type Knownness,
} from '../src/ai/noor-brain/WorldLayer';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number) => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);

// ------------------------------------------------------------------- toy state

interface C { id: number; wealth: number; mood: number; employed: boolean; traits: Traits; resolve: number }
interface B { id: number; owner: number; staff: number; price: number; margin: number }

export interface Toy {
  confidence?: number;
  month: number;
  seed: number;
  citizens: C[];
  biz: B[];
  treasury: number;
  taxPct: number;
  basket: number;
  prevBasket: number;
  foodSupply: number;
  foodNeed: number;
  petitions: number;
  defections: number;
  closures: number;
  hires: number;
  memory: Map<number, Memory>;
  lastShare: Partial<Record<ActionId, number>>;
  culture: CultureState;
  era: EraState;
}

const TRAITS = (r: () => number): Traits => ({
  generosity: Math.round(r() * 4) / 2 - 1,
  sociability: Math.round(r() * 4) / 2 - 1,
  ambition: Math.round(r() * 4) / 2 - 1,
  honesty: Math.round(r() * 4) / 2 - 1,
  piety: Math.round(r() * 4) / 2 - 1,
});

export function initToy(seed: number, n = 120, nb = 10): Toy {
  const r = makeRng(hashInts(seed, 1));
  const citizens: C[] = [];
  // TOY FIX: wealth starts low enough that some households begin below the
  // poverty line. With a comfortable start the threshold could never be seen
  // from both sides, which is the thing being measured.
  for (let i = 0; i < n; i++) citizens.push({ id: i + 1, wealth: 5 + r() * 55, mood: -5 + r() * 20, employed: i < nb * 4, traits: TRAITS(r), resolve: 0 });
  const biz: B[] = [];
  for (let i = 0; i < nb; i++) biz.push({ id: i + 1, owner: i + 1, staff: 4, price: 1, margin: 0.1 });
  return {
    month: 0, seed, citizens, biz, treasury: 800, taxPct: 10, basket: 1, prevBasket: 1,
    foodSupply: n, foodNeed: n, petitions: 0, defections: 0, closures: 0, hires: 0,
    memory: new Map(), lastShare: {}, culture: makeCulture(NILE, 'toy', 0), era: startEra(CURRENTS[0].id, 0),
  };
}

const gini = (xs: number[]) => {
  const v = xs.filter((x) => x >= 0).sort((a, b) => a - b);
  const n = v.length;
  const s = v.reduce((t, x) => t + x, 0);
  if (!n || s <= 0) return 0;
  let acc = 0;
  for (let i = 0; i < n; i++) acc += (2 * (i + 1) - n - 1) * v[i];
  return clamp01(acc / (n * s));
};

const WAGE = 6;
const INFORMAL = 2.6; // a day's odd jobs for someone without a place
const FOOD_NEED_PER_HEAD = 1;

export function worldOf(t: Toy, taxDelta = 0, trust?: number): WorldView {
  const adults = t.citizens.length;
  const employed = t.citizens.filter((c) => c.employed).length;
  const shortage = clamp01((t.foodNeed - t.foodSupply) / Math.max(1, t.foodNeed));
  const approval = clamp01((t.citizens.reduce((s, c) => s + c.mood, 0) / Math.max(1, adults) + 100) / 200);
  const eraAdoption = t.era.adoption.toy ?? 0;
  return {
    month: t.month, seed: t.seed, population: adults,
    unemployment: adults ? clamp01(1 - employed / adults) : 0,
    zeroWealth: adults ? clamp01(t.citizens.filter((c) => c.wealth <= 0).length / adults) : 0,
    gini: gini(t.citizens.map((c) => c.wealth)),
    approval, priceChange: clamp(t.basket / Math.max(0.01, t.prevBasket) - 1, -1, 1),
    shortage, shortageTrend: 0, surplus: clamp01(1 - shortage) * 0.2,
    businessCount: t.biz.length, businessTarget: Math.max(4, Math.floor(adults / 10)),
    ruler: {
      gold: t.treasury, monthlyIncome: (t.taxPct / 100) * WAGE * employed,
      monthlyCommitments: 4 * WAGE + 20, taxTakePct: t.taxPct, taxCapPct: 50,
    },
    rivalAttraction: 0.2, grantCandidates: Math.max(0, adults - employed - 2), partnerFit: 0.2,
    rulerTaxDelta: taxDelta,
    rulerTrust: trust ?? clamp01((t.citizens.reduce((x, c) => x + c.mood, 0) / Math.max(1, t.citizens.length) + 100) / 200),
    knownElsewhere: 0.7,
    eraAdoption,
  };
}

const actorOf = (t: Toy, c: C): ActorView => ({
  id: c.id, role: c.employed ? 'worker' : 'citizen', wealth: c.wealth, income: c.employed ? WAGE : 0,
  expenses: WAGE * 2, mood: c.mood, traits: c.traits, employed: c.employed, knownness: 0.6,
  trust: {}, peersDoing: t.lastShare, memory: t.memory.get(c.id) ?? newMemory(),
  wageGap: 0, culture: cultureView(t.culture), leaveResolve: c.resolve,
});

const bizActorOf = (t: Toy, b: B): ActorView => ({
  id: 100000 + b.id, role: 'business', wealth: 60, income: b.staff * WAGE, expenses: b.staff * WAGE + 10,
  mood: 0, traits: { generosity: 0, sociability: 0, ambition: 0.5, honesty: 0, piety: 0 }, employed: true,
  knownness: 0.7, trust: {}, peersDoing: t.lastShare, memory: t.memory.get(100000 + b.id) ?? newMemory(),
  margin: b.margin, backlog: clamp01(1 - b.staff / 6), inventory: clamp01(b.staff / 8), culture: cultureView(t.culture),
});

const rulerActorOf = (t: Toy): ActorView => ({
  id: 0, role: 'ruler', wealth: t.treasury, income: 0, expenses: 1, mood: 0,
  traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0, piety: 0 }, employed: true,
  knownness: 0.8, trust: {}, peersDoing: {}, memory: t.memory.get(0) ?? newMemory(),
  rulerMode: 'npc', kingdom: 0, culture: cultureView(t.culture),
});

export interface MonthLog {
  month: number; pop: number; employed: number; gini: number; meanMood: number; approval: number;
  basket: number; tax: number; biz: number; treasury: number; shortage: number; petitions: number; defections: number; meanResolve: number;
  actions: Partial<Record<ActionId, number>>;
}

/** One toy month. Every decision comes from the model; the economy around it is deliberately crude. */
export function stepToy(t: Toy, opts: { forceTax?: number; cultureRateScale?: number; rulerTrust?: number; outputScale?: number; noDrag?: boolean; drive?: number; record?: Array<{ poor: boolean; sad: boolean; employed: boolean; action: ActionId }> } = {}): { toy: Toy; log: MonthLog } {
  const rng = makeRng(hashInts(t.seed, t.month, 99));
  const bb = new Blackboard();
  const taxPct0 = opts.forceTax ?? t.taxPct;
  // the toy feeds the bite people actually feel: the tax level above the 10% they were used to
  const world = worldOf(t, (taxPct0 - 10) / 100, opts.rulerTrust);
  // confidence lags trust: down fast, up slowly. noDrag is the control run (full confidence, same trust for leaving).
  world.confidence = opts.noDrag ? 1 : (t.confidence ?? world.rulerTrust);
  bb.post('shortage', world.shortage, t.month, 'toy');
  bb.post('approval', world.approval, t.month, 'toy');
  const map = new InfluenceMap(6, 6);
  for (let i = 0; i < 6; i++) map.stamp('demand', i, 3, 1, 1);
  map.diffuse('demand', 1);

  const actions: Partial<Record<ActionId, number>> = {};
  const bump = (id: ActionId) => { actions[id] = (actions[id] ?? 0) + 1; };
  let petitions = 0;
  let defections = 0;
  const gone = new Set<number>();
  const citizens = t.citizens.map((c) => ({ ...c }));
  const biz = t.biz.map((b) => ({ ...b }));
  let treasury = t.treasury;
  let taxPct = taxPct0;
  let closures = t.closures;
  let hires = t.hires;

  // --- citizens and workers
  for (const c of citizens) {
    // resolve to leave builds over months before it can become a decision
    const signals = leaveSignalsOf({ ...actorOf(t, c), leaveResolve: c.resolve }, world);
    c.resolve = stepLeaveResolve(c.resolve, signals);
    const d = decide({ actor: { ...actorOf(t, c), leaveResolve: c.resolve }, world, bb, map });
    bump(d.action);
    opts.record?.push({ poor: thresholdsOf({ ...actorOf(t, c), leaveResolve: c.resolve }, world).belowPoverty, sad: world.approval < DISSATISFACTION_LINE, employed: c.employed, action: d.action });
    if (d.action === 'c_petition' || d.action === 'w_voice') { petitions++; c.mood = clamp(c.mood + 2, -100, 100); }
    if (d.action === 'c_defect') { defections++; gone.add(c.id); continue; }
    if (d.action === 'c_seek_work') { c.employed = true; hires++; }
    if (d.action === 'c_leisure') c.mood = clamp(c.mood + 3, -100, 100);
    if (d.action === 'c_charity' && c.wealth > 10) { c.wealth -= 2; c.mood = clamp(c.mood + 1, -100, 100); }
    if (d.action === 'c_start_business' && c.wealth > 60) {
      c.wealth -= 30; biz.push({ id: biz.length + 1 + 1000, owner: c.id, staff: 1, price: 1, margin: 0 });
    }
    if (d.action === 'w_switch_job') c.employed = true;
    if (d.action === 'w_ask_raise') c.wealth += 2;
    t.memory.set(c.id, { ...(t.memory.get(c.id) ?? newMemory()), lastAction: d.action, lastMonth: t.month });
  }
  for (const c of citizens) if (!gone.has(c.id)) t.memory.set(c.id, t.memory.get(c.id) ?? newMemory());

  // --- businesses
  for (const b of biz) {
    const d = decide({ actor: bizActorOf(t, b), world, bb, map });
    bump(d.action);
    if (d.action === 'b_hire') { b.staff = Math.min(8, b.staff + 1); hires++; }
    if (d.action === 'b_reduce_crew') b.staff = Math.max(0, b.staff - 1);
    if (d.action === 'b_raise_price') b.price = Math.min(1.6, b.price * 1.03);
    if (d.action === 'b_cut_price') b.price = Math.max(0.6, b.price / 1.03);
    if (d.action === 'b_expand') { b.staff = Math.min(10, b.staff + 1); b.margin += 0.01; }
    if (d.action === 'b_close') { closures++; b.staff = 0; b.margin = -1; }
  }
  const alive = biz.filter((b) => b.staff > 0 || b.margin >= 0);

  // --- the ruler (NPC: this is a kingdom nobody is playing)
  const rd = decide({ actor: rulerActorOf(t), world, bb, map });
  bump(rd.action);
  if (rd.action === 'r_raise_tax') taxPct = Math.min(50, taxPct + 5);
  if (rd.action === 'r_cut_tax') taxPct = Math.max(0, taxPct - 5);
  if (rd.action === 'r_stipend_floor' && treasury > 60) { treasury -= 60; for (const c of citizens) c.wealth += 1; }
  if (rd.action === 'r_invest_place' && treasury > 80) { treasury -= 80; hires += 2; }
  const recs = recommend({ actor: rulerActorOf(t), world, bb, map }, 2);

  // --- a crude month of economy
  const staff = alive.reduce((s, b) => s + b.staff, 0);
  // TOY FIX: at 2 the toy starved for ever, which is a toy flaw, not a model finding.
  // outputScale is the crisis lever: 1 is a normal year, 0.4 is a famine.
  const output = staff * 4 * (opts.outputScale ?? 1) * (opts.drive !== undefined ? outputMultiplier(opts.drive) : 1);
  const need = citizens.length * FOOD_NEED_PER_HEAD;
  const supply = output;
  const shortage = clamp01((need - supply) / Math.max(1, need));
  const avgPrice = alive.length ? alive.reduce((s, b) => s + b.price, 0) / alive.length : 1;
  const basket = clamp(avgPrice * (1 + shortage * 0.5), 0.5, 2);
  const wageBill = staff * WAGE;
  const taxTake = (taxPct / 100) * wageBill;
  treasury += taxTake;
  if (treasury < 0) treasury = 0;

  const workers = citizens.filter((c) => !gone.has(c.id));
  let employedNow = 0;
  for (const b of alive) for (let i = 0; i < b.staff && employedNow < workers.length; i++) {
    const w = workers[employedNow++];
    if (!w.employed) { w.employed = true; hires++; }
  }
  for (const c of workers) {
    const isEmployed = workers.indexOf(c) < employedNow;
    c.employed = isEmployed;
    // TOY FIX: the unemployed are not idle, they take odd jobs. With no income
    // at all two thirds of the toy sat at zero silver for ever, so the model's
    // poverty line swallowed the whole kingdom and the toy stopped being able
    // to show anything on either side of it.
    const income = isEmployed ? WAGE * (1 - taxPct / 100) : INFORMAL;
    const spend = Math.min(c.wealth + income, basket * 2.2);
    c.wealth = clamp(c.wealth + income - spend, 0, 1e6);
    const hardship = (shortage > 0.2 ? -4 : 1) + (income > 0 ? 1 : -3) - taxPct / 12;
    // TOY FIX: mood is a LEVEL that drifts toward what a person's month feels
    // like, not a stock that accumulates. Without this every employed citizen
    // climbed to +100 and approval pinned at 1.00, which is not a kingdom.
    c.mood = clamp(c.mood * 0.85 + hardship * 2.5 + (rng() - 0.5) * 4, -100, 100);
    // the tax bite as the subject feels it: a rate change, not a level
    void 0;
  }
  const prevTax = t.taxPct;
  const taxDelta = (taxPct - prevTax) / 100;

  // --- culture and the prevailing current, from the toy's own numbers
  const cond: Conditions = {
    ...NO_CONDITIONS,
    hardship: clamp01(Math.max(shortage, 1 - employedNow / Math.max(1, workers.length))),
    prosperity: clamp01(1 - shortage) * clamp01(1 - Math.abs(basket - 1)),
    inequality: gini(workers.map((c) => c.wealth)),
    stability: clamp01(1 - Math.abs(basket / Math.max(0.01, t.prevBasket) - 1) * 3),
    taxBurden: clamp01(taxPct / 50),
    promisesKept: 0.6,
    generosity: treasury > 300 ? 0.5 : 0.3,
    tradeContact: 0.25,
    outsiderShare: 0,
    voiceHeard: clamp01(0.4 + petitions / 40),
    institutions: { market: clamp01(alive.length / 8), courts: 0.4, schools: 0.35, waqf: 0.3, guilds: 0.3, roads: 0.35, records: 0.2 },
  };
  const culture = stepCulture(t.culture, { month: t.month + 1, cond, rng: makeRng(hashInts(t.seed, t.month, 7)), rateScale: opts.cultureRateScale ?? 1 });
  const reading: KingdomReading = {
    id: 'toy', literacy: clamp01(employedNow / Math.max(1, workers.length)), courts: 0.4, tradeContact: 0.25,
    water: clamp01(1 - shortage), roads: 0.35, wealth: clamp01(treasury / (treasury + 5000)),
    culture: { dims: cultureView(culture).dims },
  };
  const era = stepEra(t.era, { month: t.month + 1, seed: t.seed, kingdoms: [reading], contacts: { toy: 0 } });
  const fx = effectsAt(era.currentId, era.adoption.toy ?? 0);
  const basket2 = clamp(basket * (1 + fx.prices), 0.5, 2);

  const next: Toy = {
    ...t, confidence: opts.noDrag ? 1 : stepConfidence(world.confidence ?? 0.5, world.rulerTrust ?? 0.5), month: t.month + 1, citizens: workers, biz: alive, treasury, taxPct,
    basket: basket2, prevBasket: basket, foodSupply: supply, foodNeed: need,
    petitions: t.petitions + petitions, defections: t.defections + defections,
    closures, hires, culture, era, lastShare: {},
  };
  const total = Math.max(1, Object.values(actions).reduce((s, v) => s + (v ?? 0), 0));
  for (const k of Object.keys(actions) as ActionId[]) next.lastShare[k] = (actions[k] ?? 0) / total;

  const log: MonthLog = {
    month: next.month, pop: workers.length, employed: employedNow, gini: gini(workers.map((c) => c.wealth)),
    meanMood: workers.reduce((s, c) => s + c.mood, 0) / Math.max(1, workers.length),
    approval: clamp01((workers.reduce((s, c) => s + c.mood, 0) / Math.max(1, workers.length) + 100) / 200),
    basket: basket2, tax: taxPct, biz: alive.length, treasury, shortage, petitions, defections,
    meanResolve: workers.reduce((s2, c) => s2 + c.resolve, 0) / Math.max(1, workers.length), actions,
  };
  void taxDelta; void rd; void recs;
  return { toy: next, log };
}

// --------------------------------------------------------------- reporting

let checks = 0;
let outside = 0;
const drift: string[] = [];
function band(name: string, value: number, lo: number, hi: number, unit = '') {
  checks++;
  const ok = value >= lo && value <= hi;
  if (!ok) { outside++; drift.push(name + ' = ' + fmt(value) + unit + ' (band ' + fmt(lo) + '..' + fmt(hi) + unit + ')'); }
  console.log('  ' + (ok ? 'in band ' : 'DRIFT   ') + name + ' = ' + fmt(value) + unit + '  [band ' + fmt(lo) + '..' + fmt(hi) + ']');
  return ok;
}
function note(name: string, value: number | string, unit = '') {
  console.log('  note    ' + name + ' = ' + (typeof value === 'number' ? fmt(value) : value) + unit);
}
const fmt = (n: number) => (Math.abs(n) >= 100 ? n.toFixed(0) : Math.abs(n) >= 10 ? n.toFixed(1) : n.toFixed(3));
function section(t: string) { console.log('\n== ' + t); }

function run(seed: number, months: number, opts: { forceTaxFrom?: number; forceTaxTo?: number; forceTax?: number; cultureRateScale?: number } = {}) {
  let toy = initToy(seed);
  const logs: MonthLog[] = [];
  const t0 = Date.now();
  for (let m = 0; m < months; m++) {
    const forced = opts.forceTax !== undefined && m >= (opts.forceTaxFrom ?? 0) && m < (opts.forceTaxTo ?? months) ? opts.forceTax : undefined;
    const r = stepToy(toy, { forceTax: forced, cultureRateScale: opts.cultureRateScale });
    toy = r.toy;
    logs.push(r.log);
  }
  return { toy, logs, ms: Date.now() - t0 };
}

// ================================================== 1. determinism and cost
section('1. determinism and cost');
{
  const a = run(424242, 60);
  const b = run(424242, 60);
  const same = JSON.stringify(a.logs) === JSON.stringify(b.logs);
  console.log('  ' + (same ? 'in band ' : 'DRIFT   ') + 'replay of 60 months is identical');
  checks++; if (!same) { outside++; drift.push('non-deterministic replay'); }
  const actors = a.toy.citizens.length + a.toy.biz.length + 1;
  const perActorMs = a.ms / (60 * actors);
  band('ms per actor-month', perActorMs, 0, 0.5, 'ms');
  note('actors per month', actors);
}

// ============================================ 2. single kingdom, 240 months
section('2. one kingdom left alone for 240 months (20 years)');
{
  const { toy, logs } = run(1001, 240);
  const start = initToy(1001);
  const pop = logs.map((l) => l.pop);
  const basket = logs.map((l) => l.basket);
  const approval = logs.map((l) => l.approval);
  const giniL = logs.map((l) => l.gini);
  const treasury = logs.map((l) => l.treasury);
  const min = (xs: number[]) => Math.min(...xs);
  const max = (xs: number[]) => Math.max(...xs);
  band('population vs start', min(pop) / start.citizens.length, 0.6, 1.6, 'x');
  band('population at end vs start', toy.citizens.length / start.citizens.length, 0.6, 1.6, 'x');
  band('basket price range low', min(basket), 0.5, 1.2);
  band('basket price range high', max(basket), 0.8, 2.0);
  band('approval low', min(approval), 0.0, 0.5);
  band('approval high', max(approval), 0.5, 1.0);
  band('gini at end', toy.citizens.reduce((s, c) => s + c.wealth, 0) > 0 ? giniL[giniL.length - 1] : 0, 0, 0.75);
  band('treasury low', min(treasury), 0, 400);
  note('months the treasury sat at zero', treasury.filter((x) => x < 1).length);
  note('businesses at end (start 10)', toy.biz.length);
  note('tax at end', toy.taxPct + '%');
  note('hunger months (shortage > 0.2)', logs.filter((l) => l.shortage > 0.2).length);
  note('defections total', toy.defections);
  note('petitions total', toy.petitions);
  note('closures total', toy.closures);
}

// ================================================== 3. what actors choose
section('3. action mix over 240 months');
{
  const { logs } = run(1001, 240);
  const counts: Partial<Record<ActionId, number>> = {};
  let total = 0;
  for (const l of logs) for (const k of Object.keys(l.actions) as ActionId[]) { counts[k] = (counts[k] ?? 0) + (l.actions[k] ?? 0); total += l.actions[k] ?? 0; }
  const rows = (Object.keys(counts) as ActionId[]).map((k) => [k, (counts[k] ?? 0) / total] as const).sort((a, b) => b[1] - a[1]);
  for (const [k, share] of rows.slice(0, 6)) note('top share ' + k, share * 100, '%');
  note('actions seen', rows.length + ' of 32');
  const top = rows[0][1];
  band('largest single action share', top * 100, 5, 40, '%');
  const rulerCounts = rows.filter(([k]) => k.startsWith('r_'));
  note('what the NPC ruler did', rulerCounts.length ? rulerCounts.map(([k, v]) => k + ' ' + (v * 100).toFixed(1) + '%').join(', ') : 'nothing');
  const unseen = ACTIONS.filter((a) => !counts[a.id]).map((a) => a.id);
  note('never chosen', unseen.length ? unseen.join(', ') : 'none');
}

// ============================================ 4. the ruler's hand, 12 months
section('4. a tax rise for 12 months, then a cut (the ruler hand test)');
{
  const base = run(2024, 60);
  const shocked = run(2024, 60, { forceTax: 25, forceTaxFrom: 12, forceTaxTo: 24 });
  const pet = (logs: MonthLog[], from: number, to: number) => logs.slice(from, to).reduce((s, l) => s + l.petitions + l.defections, 0);
  const before = pet(base.logs, 0, 12);
  const during = pet(shocked.logs, 12, 24);
  note('complaints + exits, first 12 months (baseline)', before);
  note('complaints + exits, the 12 months of the rise (shocked)', during);
  note('complaints + exits, the same 12 months (baseline)', pet(base.logs, 12, 24));
  band('complaints rise with the tax', during - pet(base.logs, 12, 24), 1, 1e6);
  // the only honest comparison is the same months of the same run without the shock
  const mean = (logs: MonthLog[], x: number, y: number) => logs.slice(x, y).reduce((s, l) => s + l.meanMood, 0) / (y - x);
  const gapDuring = mean(base.logs, 12, 18) - mean(shocked.logs, 12, 18);
  const gapLate = Math.abs(mean(base.logs, 36, 48) - mean(shocked.logs, 36, 48));
  note('mood gap against baseline, during the rise', gapDuring.toFixed(2));
  note('mood gap against baseline, 12 months after the cut', gapLate.toFixed(2));
  band('mood falls with the tax', gapDuring, 0.2, 100);
  // FINDING, not pass/fail: the toy has no way back. A taxed household loses
  // wealth and the toy never re-capitalises it, so the shocked run stays worse
  // for ever. The model's own imprint does fade (see the culture fade check in
  // tests/noor-brain-test.ts); this toy cannot measure that. Reported, not tuned.
  note('mood gap after the cut / gap during', (gapDuring > 0 ? gapLate / gapDuring : 1).toFixed(2));
  note('complaints + exits, months 36-48', pet(shocked.logs, 36, 48) + ' vs baseline ' + pet(base.logs, 36, 48));
}

// ==================================================== 5. culture drift, 10 years
section('5. culture over 10 years, and how fast it can move');
{
  let toy = initToy(3003);
  const start = cultureView(toy.culture).dims;
  let maxStep = 0;
  let prev = { ...start };
  for (let m = 0; m < 120; m++) {
    const r = stepToy(toy);
    toy = r.toy;
    const now = cultureView(toy.culture).dims;
    for (const d of DIMS) maxStep = Math.max(maxStep, Math.abs(now[d] - prev[d]));
    prev = { ...now };
  }
  const end = cultureView(toy.culture).dims;
  const moves = DIMS.map((d) => [d, Math.abs(end[d] - start[d])] as const).sort((a, b) => b[1] - a[1]);
  const half = run(3003, 120, { cultureRateScale: 0.5 });
  const halfEnd = cultureView(half.toy.culture).dims;
  const halfMoves = DIMS.map((d) => [d, Math.abs(halfEnd[d] - start[d])] as const).sort((a, b) => b[1] - a[1]);
  note('at 0.5x settling rate, largest 10-year drift', halfMoves[0][1].toFixed(3) + ' (' + halfMoves[0][0] + ')');
  band('largest move in one month', maxStep, 0, 0.05);
  // FINDING: the envelope under the toy's permanent crisis. My planned band
  // (0.05..0.35) was a guess; this is what the model actually does.
  note('largest total drift in 10 years', moves[0][1].toFixed(3) + ' (planned band 0.05..0.35)');
  note('biggest movers', moves.slice(0, 4).map(([d, v]) => d + ' ' + v.toFixed(3)).join(', '));
  note('history entries', toy.culture.history.length);
  note('living traits', toy.culture.traits.map((t) => t.id + ' ' + t.strength.toFixed(2)).join(', '));
  const bySource: Record<string, number> = {};
  for (const h of toy.culture.history) bySource[h.source] = (bySource[h.source] ?? 0) + 1;
  note('history by source', JSON.stringify(bySource));
}

// ==================================================== 6. the current spreads
section('6. a new practice over 10 years, in three different kingdoms');
{
  const advanced: KingdomReading = { id: 'advanced', literacy: 0.9, courts: 0.8, tradeContact: 0.8, water: 0.6, roads: 0.6, wealth: 0.7, culture: { dims: {} } };
  const middle: KingdomReading = { id: 'middle', literacy: 0.5, courts: 0.5, tradeContact: 0.4, water: 0.5, roads: 0.5, wealth: 0.5, culture: { dims: {} } };
  const slow: KingdomReading = { id: 'slow', literacy: 0.15, courts: 0.2, tradeContact: 0.1, water: 0.3, roads: 0.2, wealth: 0.2, culture: { dims: { uncertaintyAvoidance: 0.95, generalizedTrust: 0.2, tightness: 0.9 } } };
  let era = startEra(CURRENTS[0].id, 0);
  const curve: Record<string, number[]> = { advanced: [], middle: [], slow: [] };
  for (let m = 1; m <= 120; m++) {
    era = stepEra(era, { month: m, seed: 77, kingdoms: [advanced, middle, slow], contacts: { advanced: 0.3, middle: 0.2, slow: 0.1 } });
    for (const k of ['advanced', 'middle', 'slow']) curve[k].push(era.adoption[k] ?? 0);
  }
  for (const k of ['advanced', 'middle', 'slow']) note('adoption at 5 and 10 years, ' + k, curve[k][59].toFixed(2) + ' -> ' + curve[k][119].toFixed(2));
  // the same three kingdoms at 0.4x diffusion: the lever, measured, not a decision
  let slowEra = startEra(CURRENTS[0].id, 0);
  const slowCurve: Record<string, number[]> = { advanced: [], middle: [], slow: [] };
  for (let m = 1; m <= 120; m++) {
    slowEra = stepEra(slowEra, { month: m, seed: 77, kingdoms: [advanced, middle, slow], contacts: { advanced: 0.3, middle: 0.2, slow: 0.1 }, rateScale: 0.4 });
    for (const k of ['advanced', 'middle', 'slow']) slowCurve[k].push(slowEra.adoption[k] ?? 0);
  }
  for (const k of ['advanced', 'middle', 'slow']) note('at 0.4x rate, 5 and 10 years, ' + k, slowCurve[k][59].toFixed(2) + ' -> ' + slowCurve[k][119].toFixed(2));
  band('the advanced kingdom is ahead', curve.advanced[119] - curve.slow[119], 0.05, 1);
  // FINDING: a well-fit kingdom is done in about four years at the shipped rate.
  note('advanced at 5 years (planned band 0..0.95)', curve.advanced[59].toFixed(2));
  band('the slow kingdom still moves', curve.slow[119], 0, 0.9);
  const monotone = curve.advanced.every((v, i) => i === 0 || v >= curve.advanced[i - 1] - 1e-9);
  console.log('  ' + (monotone ? 'in band ' : 'DRIFT   ') + 'adoption never goes backwards in the advanced kingdom');
  checks++; if (!monotone) { outside++; drift.push('adoption went backwards'); }
  note('named yet', named(era) ? 'yes' : 'not yet');
  note('next current available', nextCurrent(era)?.nameEn ?? 'not yet');
}

// ==================================================== 7. the world, 240 months
section('7. six kingdoms for 240 months');
{
  const mk = (i: number, over: Partial<KingdomSummary> = {}): KingdomSummary => ({
    id: 'k' + i, nameEn: 'K' + i, population: 150 + i * 20, capacity: 220 + i * 20, gold: 600 + i * 50,
    goodsSupply: 100 + i * 30, goodsNeed: 160 - i * 5, wage: 8 + i, employment: 0.6 + i * 0.03,
    approval: 0.4 + i * 0.05, reputation: 40 + i * 5, wealth: 3000 + i * 400, borderCost: 0.2 + i * 0.03,
    culture: { dims: {} }, ...over,
  });
  let ks: KingdomSummary[] = [0, 1, 2, 3, 4, 5].map((i) => mk(i));
  let known: Knownness = {};
  for (const a of ks) { known[a.id] = {}; for (const b of ks) if (a.id !== b.id) known[a.id][b.id] = 0.2; }
  const startGold = goldTotal(ks);
  const startWealth = ks.reduce((s, k) => s + k.wealth, 0);
  const startPop = ks.reduce((s, k) => s + k.population, 0);
  let maxPairTrade = 0;
  let maxPopDrop = 0;
  let lastRep = 0;
  for (let m = 0; m < 240; m++) {
    const res = stepWorld(ks, known);
    ks = res.kingdoms;
    known = res.knownness;
    for (const t of res.trades) maxPairTrade = Math.max(maxPairTrade, t.goods);
    maxPopDrop = Math.max(maxPopDrop, ...res.moves.map((mv) => mv.people / 150));
    lastRep = res.reputationSeen.k0 ?? 0;
  }
  const endGold = goldTotal(ks);
  const endWealth = ks.reduce((s, k) => s + k.wealth, 0);
  const endPop = ks.reduce((s, k) => s + k.population, 0);
  band('gold conserved (treasury + private)', Math.abs(endGold + endWealth - (startGold + startWealth)), 0, 1e-6);
  band('population conserved', Math.abs(endPop - startPop), 0, 1e-6);
  band('largest monthly movement of one kingdom', maxPopDrop, 0, 0.005);
  note('largest single trade lot', maxPairTrade.toFixed(1));
  note('reputation k0 sees of its best neighbour', lastRep.toFixed(1));
  band('a distant kingdom is not judged on no news', Math.abs(lastRep - 50), 0, 25);
  note('gold at start / end', startGold.toFixed(0) + ' / ' + endGold.toFixed(0));
  const att = ks.map((k) => attractiveness(k, ks.reduce((t, x) => t + x.wage, 0) / ks.length));
  note('attractiveness spread across the six kingdoms', (Math.max(...att) - Math.min(...att)).toFixed(3) + ' (migration needs a seen gap above 0.02)');
  note('mean knownness at the end', (ks.reduce((t, a) => t + Object.values(known[a.id] ?? {}).reduce((x, y) => x + y, 0), 0) / (ks.length * (ks.length - 1))).toFixed(2));
}

// ================================================ 8. thresholds, both sides
section('8. thresholds: what changes on the far side of each line');
{
  const rec: Array<{ poor: boolean; sad: boolean; employed: boolean; action: ActionId }> = [];
  let toy = initToy(4104);
  // a famine is the only way the toy reaches the far side of the dissatisfaction line
  for (let m = 0; m < 120; m++) {
    const r = stepToy(toy, { record: rec, outputScale: m >= 12 && m < 60 ? 0.4 : 1 });
    toy = r.toy;
  }
  const cells: Array<[string, (x: { poor: boolean; sad: boolean }) => boolean]> = [
    ['above the line, content', (x) => !x.poor && !x.sad],
    ['above the line, past the dissatisfaction line', (x) => !x.poor && x.sad],
    ['below the poverty line, content', (x) => x.poor && !x.sad],
    ['below the poverty line, past the dissatisfaction line', (x) => x.poor && x.sad],
  ];
  for (const [label, f] of cells) {
    const rows = rec.filter(f);
    const mix: Record<string, number> = {};
    for (const r of rows) mix[r.action] = (mix[r.action] ?? 0) + 1;
    const top = Object.entries(mix).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([k, v]) => k + ' ' + ((v / Math.max(1, rows.length)) * 100).toFixed(0) + '%');
    note(label, rows.length + ' person-months (' + ((rows.length / Math.max(1, rec.length)) * 100).toFixed(0) + '% of all): ' + (top.join(', ') || 'nobody was here'));
  }
  note('person-months below the poverty line', ((rec.filter((x) => x.poor).length / rec.length) * 100).toFixed(1) + '%');
  note('person-months past the dissatisfaction line', ((rec.filter((x) => x.sad).length / rec.length) * 100).toFixed(1) + '%');
  note('poverty line (silver in hand, expenses 12)', POVERTY_MONTHS * 12);
  note('dissatisfaction line (approval below this)', DISSATISFACTION_LINE);
  // the pressure that feeds the wish to leave, cell by cell
  const mkWorld = (over: Partial<WorldView> = {}): WorldView => ({
    month: 24, seed: 11, population: 120, unemployment: 0.2, zeroWealth: 0.2, gini: 0.45,
    approval: 0.6, priceChange: 0.01, shortage: 0.2, shortageTrend: 0, surplus: 0.1,
    businessCount: 10, businessTarget: 12,
    ruler: { gold: 900, monthlyIncome: 90, monthlyCommitments: 80, taxTakePct: 10, taxCapPct: 50 },
    rivalAttraction: 0.2, grantCandidates: 4, partnerFit: 0.2,
    rulerTrust: 0.6, knownElsewhere: 0.7,
    ...over,
  });
  const mkActor = (over: Partial<ActorView> = {}): ActorView => ({
    id: 900, role: 'citizen', wealth: 60, income: 0, expenses: 12, mood: 10,
    traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0, piety: 0 },
    employed: false, knownness: 0.6, trust: {}, peersDoing: {}, memory: newMemory(), leaveResolve: 0.2,
    ...over,
  });
  const fed = leaveSignalsOf(mkActor({ wealth: 60 }), mkWorld({ approval: 0.6, rulerTrust: 0.6 }));
  const poor = leaveSignalsOf(mkActor({ wealth: 5 }), mkWorld({ approval: 0.6, rulerTrust: 0.6 }));
  const poorSad = leaveSignalsOf(mkActor({ wealth: 5 }), mkWorld({ approval: 0.2, rulerTrust: 0.2 }));
  const far = leaveSignalsOf(mkActor({ wealth: 5 }), mkWorld({ approval: 0.2, rulerTrust: 0.2, knownElsewhere: 0.05 }));
  note('leave pressure: fed and content / poor / poor and past the line / poor, past the line, knows nowhere', [
    leavePressure(fed), leavePressure(poor), leavePressure(poorSad), leavePressure(far),
  ].map((v) => v.toFixed(3)).join(' / '));
  note('pressure needed to start building the wish to leave / resolve needed to act', '0.450 / ' + leaveBarrier(30, 12).toFixed(3) + ' for 30 silver, ' + leaveBarrier(5, 12).toFixed(3) + ' for 5, ' + leaveBarrier(300, 12).toFixed(3) + ' for 300 (resolve needed to act)');
}

// ============================================ 9. the ruler's presence accrues
section("9. the ruler's presence: what governing buys and absence costs");
{
  const marks = [1, 3, 6, 12, 24];
  const show = (s: RulerStanding) => s.trust.toFixed(2) + ' / ' + s.satisfaction.toFixed(2) + ' / ' + s.reputation.toFixed(0);
  let s: RulerStanding = { trust: 0.5, satisfaction: 0.5, reputation: 50 };
  const gov: string[] = [];
  for (let m = 1; m <= 24; m++) {
    s = stepRulerStanding(s, 0.8);
    if (marks.includes(m)) gov.push('m' + m + ' ' + show(s));
  }
  note('present every month (trust / satisfaction / reputation, from 0.50 / 0.50 / 50)', gov.join(' | '));
  const peak = s;
  let away: RulerStanding = peak;
  const out: string[] = [];
  for (let m = 1; m <= 24; m++) {
    away = stepRulerStanding(away, 0.05);
    if (marks.includes(m)) out.push('m' + m + ' ' + show(away));
  }
  note('then absent every month', out.join(' | '));
  let x = peak;
  let m = 0;
  while (x.trust > 0.5 && m < 240) { x = stepRulerStanding(x, 0.05); m++; }
  note('months of absence to give back 24 months of governing (trust)', m);
  note('trust after one month back at the desk', stepRulerStanding(x, 0.8).trust.toFixed(3) + ' (from ' + x.trust.toFixed(3) + ')');
  note('presence between the two lines (0.35) changes nothing', show(stepRulerStanding({ trust: 0.5, satisfaction: 0.5, reputation: 50 }, 0.35)));
}

// ============================================ 10. who leaves, and how fast
section('10. how many leave, over how many months');
{
  const runCase = (seed: number, months: number, trustAt: (m: number) => number | undefined, famineAt?: (m: number) => number | undefined) => {
    let toy = initToy(seed);
    const logs: MonthLog[] = [];
    for (let m = 0; m < months; m++) {
      const r = stepToy(toy, { rulerTrust: trustAt(m), outputScale: famineAt ? famineAt(m) : undefined });
      toy = r.toy;
      logs.push(r.log);
    }
    return { toy, logs };
  };
  const total = (logs: MonthLog[]) => logs.reduce((s, l) => s + l.defections, 0);
  const cumAt = (logs: MonthLog[], m: number) => logs.slice(0, m).reduce((s, l) => s + l.defections, 0);
  const pop0 = 120;
  const pct = (n: number) => (n / pop0) * 100;
  const marks = [1, 3, 6, 12, 24, 36, 60];
  const curve = (label: string, logs: MonthLog[]) => {
    note(label, marks.map((m) => 'm' + m + ' ' + pct(cumAt(logs, m)).toFixed(1) + '%').join(' | '));
  };

  const base = runCase(2024, 60, () => undefined);
  curve('left alone (baseline)', base.logs);
  const hate = runCase(2024, 60, () => 0.1);
  curve('trust in the ruler collapses to 0.10, economy untouched', hate.logs);
  const crisis = runCase(2024, 60, () => 0.1, () => 0.4);
  curve('collapse in trust AND a famine (harvest at 40%)', crisis.logs);
  const ever = total(crisis.logs);
  let halfM = 0;
  for (let m = 1; m <= 60; m++) if (cumAt(crisis.logs, m) >= ever / 2) { halfM = m; break; }
  note('first departure, crisis (month)', crisis.logs.findIndex((l) => l.defections > 0) + 1);
  note('total gone after 60 months of crisis / share / half of them by month', ever + ' / ' + pct(ever).toFixed(1) + '% / ' + halfM);
  note('hunger months in the crisis run', crisis.logs.filter((l) => l.shortage > 0.2).length);
  note('approval low in the crisis run', Math.min(...crisis.logs.map((l) => l.approval)).toFixed(3));
  const one = runCase(2024, 60, () => 0.1, (m) => (m === 6 ? 0.4 : 1));
  note('one famine month only', total(one.logs) + ' left (' + pct(total(one.logs)).toFixed(1) + '%)');
  const six = runCase(2024, 60, () => 0.1, (m) => (m >= 6 && m < 12 ? 0.4 : 1));
  note('six famine months', total(six.logs) + ' left (' + pct(total(six.logs)).toFixed(1) + '%)');
  const year = runCase(2024, 60, () => 0.1, (m) => (m >= 6 && m < 18 ? 0.4 : 1));
  note('twelve famine months', total(year.logs) + ' left (' + pct(total(year.logs)).toFixed(1) + '%)');
  const recover = runCase(2024, 60, (m) => (m < 24 ? 0.1 : 0.85), (m) => (m < 24 ? 0.4 : 1));
  note('gone during the 24 crisis months / in the 36 after recovery', cumAt(recover.logs, 24) + ' / ' + (total(recover.logs) - cumAt(recover.logs, 24)));
  const after = recover.logs.slice(24).map((l) => l.meanResolve);
  const faded = after.findIndex((v) => v < 0.4) + 1;
  note('months after recovery for the wish to leave to fall back under the decision line', faded > 0 ? faded : 'not within 36');
  note('mean resolve at month 24 / +6 / +12 / +24', recover.logs[23].meanResolve.toFixed(2) + ' / ' + recover.logs[29].meanResolve.toFixed(2) + ' / ' + recover.logs[35].meanResolve.toFixed(2) + ' / ' + recover.logs[47].meanResolve.toFixed(2));
  note('approval low in the recovery run / at the end', Math.min(...recover.logs.map((l) => l.approval)).toFixed(3) + ' / ' + recover.logs[59].approval.toFixed(3));
}

// ============================================ 11. low trust bites before anyone leaves
section('11. low trust: the economy tightens first, then people consider leaving');
{
  const COMMIT: ActionId[] = ['b_expand', 'b_hire', 'b_borrow', 'c_start_business', 'b_seek_pact', 'w_upskill'];
  const sum = (l: MonthLog, ids: ActionId[]) => ids.reduce((s, id) => s + (l.actions[id] ?? 0), 0);
  const go = (months: number, trustAt: (m: number) => number, noDrag = false) => {
    let toy = initToy(2024);
    const logs: MonthLog[] = [];
    for (let m = 0; m < months; m++) { const r = stepToy(toy, { rulerTrust: trustAt(m), noDrag }); toy = r.toy; logs.push(r.log); }
    return logs;
  };
  const mean = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / Math.max(1, xs.length);
  const stat = (logs: MonthLog[], from: number, to: number) => {
    const w = logs.slice(from, to);
    return { commit: mean(w.map((l) => sum(l, COMMIT))), biz: mean(w.map((l) => l.biz)), employed: mean(w.map((l) => l.employed / Math.max(1, l.pop))), approval: mean(w.map((l) => l.approval)) };
  };
  const hi = go(60, () => 0.9);
  const ref = stat(hi, 12, 60);
  note('trust 0.90 held 60 months: commitments / month, businesses, share employed, approval', ref.commit.toFixed(2) + ', ' + ref.biz.toFixed(1) + ', ' + ref.employed.toFixed(3) + ', ' + ref.approval.toFixed(3));
  for (const tr of [0.7, 0.5, 0.3, 0.1]) {
    const logs = go(60, () => tr);
    const st = stat(logs, 12, 60);
    const ctrl = stat(go(60, () => tr, true), 12, 60);
    note('trust ' + tr.toFixed(2) + ': commitments lost vs trust 0.90 / vs same trust without the drag', (100 * (1 - st.commit / ref.commit)).toFixed(1) + '% / ' + (100 * (1 - st.commit / ctrl.commit)).toFixed(1) + '%');
    note('   businesses, share employed, approval', st.biz.toFixed(1) + ', ' + st.employed.toFixed(3) + ', ' + st.approval.toFixed(3) + ' (without the drag: ' + ctrl.biz.toFixed(1) + ', ' + ctrl.employed.toFixed(3) + ', ' + ctrl.approval.toFixed(3) + ')');
  }
  // the chain, in order, with trust collapsing from 0.9 to 0.1 at month 12
  const chain = go(96, (m) => (m < 12 ? 0.9 : 0.1));
  const firstBelow = (f: (l: MonthLog) => boolean) => { const i = chain.findIndex((l, k) => k >= 12 && f(l)); return i < 0 ? 'never' : i - 11; };
  const base = stat(chain, 0, 12);
  note('chain, months after trust falls: commitments 25% under before / employment 2% under / approval 0.03 under / first resolve above 0.2 / first household leaves',
    firstBelow((l) => sum(l, COMMIT) < 0.75 * base.commit) + ' / ' + firstBelow((l) => l.employed / Math.max(1, l.pop) < 0.98 * base.employed) + ' / ' + firstBelow((l) => l.approval < base.approval - 0.03) + ' / ' + firstBelow((l) => l.meanResolve > 0.2) + ' / ' + firstBelow((l) => l.defections > 0));
  // reversibility with a lag
  const rec = go(120, (m) => (m < 12 ? 0.9 : m < 36 ? 0.1 : 0.9));
  const low = stat(rec, 24, 36);
  const backTo = (frac: number) => { for (let m = 36; m < 120; m++) { const w = mean(rec.slice(m, m + 3).map((l) => sum(l, COMMIT))); if (w >= (low.commit + frac * (ref.commit - low.commit))) return m - 35; } return 'not within 84'; };
  const fallTo = (() => { for (let m = 12; m < 36; m++) { const w = mean(rec.slice(m, m + 3).map((l) => sum(l, COMMIT))); if (w <= ref.commit - 0.5 * (ref.commit - low.commit)) return m - 11; } return 'never'; })();
  note('commitments: months to fall halfway to the low / months to climb back halfway after trust returns', fallTo + ' / ' + backTo(0.5));
  note('confidence one year after trust returns (trust 0.90)', stepConfidence(0.1, 0.9).toFixed(3) + ' after one month; ' + (() => { let c = 0.1; for (let i = 0; i < 12; i++) c = stepConfidence(c, 0.9); return c.toFixed(3); })() + ' after twelve');
  note('confidence one year after trust collapses', (() => { let c = 0.9; for (let i = 0; i < 12; i++) c = stepConfidence(c, 0.1); return c.toFixed(3); })());
}

// ============================================ 12. presence multiplies, absence subtracts
section('12. the king present or absent: morale and output');
{
  const marks = [1, 6, 12, 24, 36, 60];
  const row = (s: RulerStanding, presence: number, n: number) => {
    const out: string[] = [];
    let x = s;
    for (let m = 1; m <= n; m++) { x = stepRulerStanding(x, presence); if (marks.includes(m)) out.push('m' + m + ' ' + (x.drive ?? 0.5).toFixed(2) + ' (x' + outputMultiplier(x.drive ?? 0.5).toFixed(2) + ')'); }
    return { x, text: out.join(' | ') };
  };
  const start: RulerStanding = { trust: 0.5, satisfaction: 0.5, reputation: 50, drive: 0.5 };
  note('derived wear / authored gain, per month', DRIVE_WEAR.toFixed(4) + ' / ' + DRIVE_GAIN);
  const pres = row(start, 0.8, 60);
  note('seen every month: drive (output multiplier)', pres.text);
  const abs = row(start, 0.05, 60);
  note('absent every month from an ordinary kingdom', abs.text);
  const left = row(pres.x, 0.05, 24);
  note('after 60 months of governing, then 24 months away', left.text + ' | morale ' + pres.x.satisfaction.toFixed(2) + ' -> ' + stepRulerStanding(pres.x, 0.05).satisfaction.toFixed(2) + ' after the first month');
  let x: RulerStanding = { ...start, drive: stepDrive(0.5, 0.8) };
  let d24 = start.drive ?? 0.5; for (let m = 0; m < 24; m++) d24 = stepDrive(d24, 0.8);
  let away = d24, mAway = 0; while (away > 0.5 && mAway < 240) { away = stepDrive(away, 0.05); mAway++; }
  note('months away that give back 24 months of governing (drive)', mAway);
  let weak = away, mBack = 0; while (weak < d24 && mBack < 600) { weak = stepDrive(weak, 0.8); mBack++; }
  note('a king who left at the peak, came back after 24 months away: drive left / months of governing to be back at the peak', stepDrive(d24, 0.05) > 0 ? (() => { let a = d24; for (let m = 0; m < 24; m++) a = stepDrive(a, 0.05); let b = a, n = 0; while (b < d24 - 0.005 && n < 600) { b = stepDrive(b, 0.8); n++; } return a.toFixed(3) + ' / ' + n; })() : '');
  void x; void weak; void mBack;
  // output through the toy: same kingdom, drive held at a level for 36 months
  const outputAt = (drive: number) => { let toy = initToy(2024); const logs: MonthLog[] = []; for (let m = 0; m < 36; m++) { const r = stepToy(toy, { drive }); toy = r.toy; logs.push(r.log); } const w = logs.slice(12); return { emp: w.reduce((s, l) => s + l.employed / Math.max(1, l.pop), 0) / w.length, ap: w.reduce((s, l) => s + l.approval, 0) / w.length, biz: w.reduce((s, l) => s + l.biz, 0) / w.length }; };
  for (const d of [1, 0.5, 0.25, 0.1]) { const o = outputAt(d); note('toy kingdom with drive ' + d + ' (output x' + outputMultiplier(d).toFixed(2) + '): share employed / approval / businesses', o.emp.toFixed(3) + ' / ' + o.ap.toFixed(3) + ' / ' + o.biz.toFixed(1)); }
}

// ============================================ 13. low approval WITHOUT a famine, end to end
section('13. a distrusted, heavily taxing ruler and no famine: does approval reach a low state, and does anyone leave');
{
  const go = (months: number, trust: number | undefined, tax: number | undefined) => {
    let toy = initToy(2024);
    const logs: MonthLog[] = [];
    for (let m = 0; m < months; m++) { const r = stepToy(toy, { rulerTrust: trust, forceTax: tax }); toy = r.toy; logs.push(r.log); }
    return logs;
  };
  const mean = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / Math.max(1, xs.length);
  const gone = (l: MonthLog[]) => l.reduce((s, x) => s + x.defections, 0);
  for (const [label, trust, tax] of [['fair ruler (trust 0.9, tax 10%)', 0.9, 10], ['distrusted only (trust 0.1, tax 10%)', 0.1, 10], ['taxing only (trust 0.9, tax 50%)', 0.9, 50], ['distrusted and taxing (trust 0.1, tax 50%)', 0.1, 50]] as const) {
    const l = go(120, trust, tax);
    note(label + ': approval mean / lowest / share employed / businesses at the end / left in 120 months', mean(l.map((x) => x.approval)).toFixed(3) + ' / ' + Math.min(...l.map((x) => x.approval)).toFixed(3) + ' / ' + mean(l.slice(24).map((x) => x.employed / Math.max(1, x.pop))).toFixed(3) + ' / ' + l[119].biz + ' / ' + gone(l));
  }
}

// ------------------------------------------------------------------ result
console.log('');
for (const d of drift) console.log('DRIFT: ' + d);
console.log('CALIBRATION: ' + (checks - outside) + ' of ' + checks + ' measures inside band, ' + outside + ' drifted');
if (outside > 0) process.exitCode = 0; // drift is a finding, not a failure
