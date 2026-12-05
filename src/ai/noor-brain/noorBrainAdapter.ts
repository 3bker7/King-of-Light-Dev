/**
 * NoorBrain adapter: turns a GameState into the model's inputs and the
 * model's decisions into game effects.
 *
 * NEW FILE. Written against the shape of GameState on `main` (types.ts at
 * commit c9ada2e). It does not import anything from the stack-only modules
 * (judgment, mind, concessions, centralBank, crew, npcMarket, contracts,
 * board). Where a stack-only module would give a better number, the comment
 * says so and the adapter uses a main-valid proxy instead.
 *
 * It is NOT called by the game. The one hook that calls `runNoorBrainMonth`
 * is described in docs/NOOR-BRAIN-INTEGRATION.md section 5.1.
 *
 * SAFETY MODEL
 *  - Pure: it never mutates the state and never moves money.
 *  - It returns Effects. Only effects of kind 'reducer' are meant to be
 *    dispatched through gameReducer. Everything else is shadow output: logged,
 *    studied, and promoted to 'reducer' one action at a time once measured.
 *  - APPLY_WHITELIST names the actions allowed to become reducer effects.
 *    Today that is only the ruler's tax steps, which exist on main.
 */
import {
  ACTIONS, Blackboard, InfluenceMap, decide, hashInts, makeRng, newMemory, recommend, rulerModeOf, stepLeaveResolve, leaveSignalsOf,
  stepRulerStanding, type RulerStanding, outputMultiplier, stepConfidence,
  type ActionId, type ActorView, type Decision, type Memory, type Recommendation, type RulerMode, type Traits, type WorldView,
} from './NoorBrain';
import { makeCulture, stepCulture, view as cultureView, NO_CONDITIONS, NILE, type Conditions, type Contact, type CultureState } from './Culture';
import { startEra, stepEra, effectsAt, type EraState, type KingdomReading } from './Era';
import { stepWorld, type KingdomSummary, type Knownness, type WorldStepResult } from './WorldLayer';
import type { Citizen, Cube, GameState } from '../../game/types';
import type { GameAction } from '../../game/gameState';
import { priceIndex } from '../../game/pricing';
import { ageYears } from '../../game/citizens';
import { computeMonthLedgerSummary } from '../../game/advisor';
import { normalizeTaxPolicy, TAX_POLICY_MAX_PERCENT, TAX_POLICY_STEP } from '../../game/taxPolicy';

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);

// ----------------------------------------------------------------- policy

/** Actions the adapter may turn into a real reducer dispatch. Everything else stays shadow. */
export const APPLY_WHITELIST: ReadonlySet<ActionId> = new Set<ActionId>(['r_raise_tax', 'r_cut_tax']);

/**
 * Actions the MODEL scores but the game cannot carry out yet. The model keeps
 * them (it should know they are good ideas); the adapter refuses to emit them
 * and substitutes the next best action. Each entry names what must exist
 * first, so the reason survives. Remove an entry only when that thing exists.
 */
export const DISABLED_UNTIL: Readonly<Partial<Record<ActionId, string>>> = {
  c_charity:
    'zakat / sadaqa (plan row B32) is not built. Needs a reducer action that moves silver from citizen to a needy citizen through transferGold, with a ledger label, and a conservation test. Do not invent a transfer here.',
  r_reserve:
    'there is no treasury purchase path for staples from private surplus holders. Needs an audited buy through spending.ts / transferGold plus a warehouse rule, and a decision on the price (bourse or negotiated, see HANDOFF-MUSE.md section 10 item 5, the NPC king shop, which is also unbuilt).',
  b_stock_up:
    'there is no business stock-purchase rule. Private businesses buy inputs through frozen wholesale purchase orders (privateBooks.ts); a discretionary stock-up needs a new order type and a cash check, and must keep the single price law (B22).',
};

// ----------------------------------------------------------------- memory

/** Everything the adapter keeps between months. Rebuilt if missing: a missing fact is just knownness 0. */
export interface AdapterMemory {
  bb: Blackboard;
  prevShortage: number;
  /** per actor id: capped habit bias + last action. Persist later next to Citizen.mind; see integration doc 5.4. */
  mem: Map<number, Memory>;
  /** share of active citizens that did each action last month, for the Granovetter threshold */
  lastShare: Partial<Record<ActionId, number>>;
  /** the player's kingdom culture, as a growing state. Created on first month from the kingdom's seed. */
  culture?: CultureState;
  /** the world's prevailing current (Era.ts). Created on first month. */
  era?: EraState;
  /** what each kingdom knows of the others; feeds trade, migration and reputation travel */
  knownness?: Knownness;
  /** every kingdom in the world, the player's included. One entry is a valid world. */
  kingdoms?: KingdomSummary[];
  /** per actor id: accumulated intent to leave, 0..1. Must persist between months or nobody ever leaves. */
  leave: Map<number, number>;
  /** what people have come to expect of the wage tax, percent. Adapts toward the actual rate by ADAPTATION_RATE a month (reference point, Kahneman and Tversky). Absent on first run. */
  taxNorm?: number;
  /** the kingdom's own recent average approval, 0..1, same adaptation rate. Derives the dissatisfaction line. Absent on first run. */
  approvalNorm?: number;
  /** trust in the ruler as the model tracks it, until the game has its own number */
  standing?: RulerStanding;
  /** lagged trust (stepConfidence), 0..1. Absent on first run: starts at current trust. */
  confidence?: number;
  /** 0..1 the best known rival kingdom's pull on the player's subjects, from the last world step. Absent until a world step has run. */
  rivalAttraction?: number;
}
/**
 * How fast people get used to a change. Measured, not authored: Di Tella, Haisken-De New
 * and MacCulloch found 65.2% of the happiness effect of an income change is gone within
 * four years (https://www.nber.org/system/files/working_papers/w13159/w13159.pdf, and
 * J. Econ. Behavior & Organization 76(3), 2010, https://doi.org/10.1016/j.jebo.2010.09.016).
 * As a monthly rate: (1 - r)^48 = 1 - 0.652. It replaces the earlier 1/12 guess.
 */
export const ADAPTATION_RATE = 1 - Math.pow(1 - 0.652, 1 / 48);
export const createAdapterMemory = (): AdapterMemory => ({ bb: new Blackboard(), prevShortage: 0, mem: new Map(), lastShare: {}, leave: new Map() });

// --------------------------------------------------------------- traits

/** Enum ladders in types.ts, best to worst, mapped to 1, 0.5, 0, -0.5, -1. */
const LADDER = [1, 0.5, 0, -0.5, -1];
const idx = (list: readonly string[], v: string) => Math.max(0, list.indexOf(v));
export function traitsOf(c: Pick<Citizen, 'traits'>): Traits {
  const t = c.traits;
  return {
    generosity: LADDER[idx(['generous', 'giving', 'balanced', 'tight', 'stingy'], t.generosity)],
    sociability: LADDER[idx(['social', 'friendly', 'balanced', 'reserved', 'loner'], t.sociability)],
    ambition: LADDER[idx(['ambitious', 'driven', 'balanced', 'easygoing', 'content'], t.ambition)],
    honesty: LADDER[idx(['honest', 'upright', 'balanced', 'slippery', 'sly'], t.honesty)],
    piety: LADDER[idx(['devout', 'observant', 'balanced', 'casual', 'lax'], t.piety)],
  };
}

// ------------------------------------------------------------- world view

const ADULT_YEARS = 18;
const isAdult = (c: Citizen, s: GameState) => ageYears(c, s) >= ADULT_YEARS;
const isEmployed = (c: Citizen) => c.jobCubeId !== null || (c.employerId ?? null) !== null;

function gini(values: number[]): number {
  const v = values.filter((x) => x >= 0).sort((a, b) => a - b);
  const n = v.length;
  const sum = v.reduce((s, x) => s + x, 0);
  if (n === 0 || sum <= 0) return 0;
  let acc = 0;
  for (let i = 0; i < n; i++) acc += (2 * (i + 1) - n - 1) * v[i];
  return clamp01(acc / (n * sum));
}

export function privateCubes(s: GameState): Cube[] {
  return s.cubes.filter((c) => c.privateOwnerId != null && c.themeId !== null);
}

export function buildWorldView(s: GameState, m: AdapterMemory): WorldView {
  const adults = s.citizens.filter((c) => isAdult(c, s));
  const jobless = adults.filter((c) => !isEmployed(c)).length;
  const stats = s.lastMonthStats;

  // Shortage proxy (main-valid): unmet food share. Better source on the stack: Days of Cover per good (bourseCoverDays is on main too; use its minimum once calibrated).
  const unmet = Math.max(0, stats.unmetFood);
  const shortage = clamp01(Math.max(s.hungerFlag ? 0.6 : 0, unmet / (unmet + Math.max(1, stats.foodRevenue))));
  const eraAdoption = m.era && m.era.currentId ? (m.era.adoption['player'] ?? 0) : 0;
  // Surplus proxy: share of traded goods whose price fell more than 3% this month.
  const keys = Object.keys(s.prices) as Array<keyof typeof s.prices>;
  const falling = keys.filter((k) => (s.previousPrices[k] ?? 0) > 0 && s.prices[k] < s.previousPrices[k] * 0.97).length;
  const surplus = clamp01(keys.length ? falling / keys.length : 0);

  const ledger = computeMonthLedgerSummary(s.ledger, s.day);
  const tax = s.taxPolicy;
  const businessCount = privateCubes(s).length;

  const world: WorldView = {
    month: s.totalMonths,
    // Real integration: use the same state-derived seed the offline path builds in save.ts (F4). This one is stable and state-only.
    seed: hashInts(s.nextCitizenId, s.cubes.length, s.totalMonths),
    population: s.population,
    unemployment: adults.length ? clamp01(jobless / adults.length) : 0,
    zeroWealth: s.citizens.length ? clamp01(s.citizens.filter((c) => c.wealth <= 0).length / s.citizens.length) : 0,
    gini: gini(s.citizens.map((c) => c.wealth)),
    approval: clamp01(s.satisfaction / 100),
    priceChange: Math.max(-1, Math.min(1, priceIndex(s.prices) / Math.max(0.01, priceIndex(s.previousPrices)) - 1)),
    shortage,
    shortageTrend: Math.max(-1, Math.min(1, shortage - m.prevShortage)),
    surplus,
    businessCount,
    // Starting guess: one business per ten people. Calibrate against the sim (integration doc section 7, risk 1).
    businessTarget: Math.max(1, Math.floor(s.population / 10)),
    ruler: {
      gold: Math.max(0, s.gold),
      monthlyIncome: ledger.monthIn,
      // Outflow of the current month so far is a floor on commitments; the last payroll bill is the steady part.
      monthlyCommitments: Math.max(ledger.monthOut, s.lastPayroll?.due ?? 0),
      taxTakePct: tax.mode === 'take' ? tax.percent : 0,
      taxCapPct: TAX_POLICY_MAX_PERCENT,
    },
    // Read from the world step once other kingdoms are supplied (m.rivalAttraction); visas.ts on main keeps its own fixed rule (destination reputation 15 above ours) and is dormant offline.
    rivalAttraction: m.rivalAttraction ?? 0,
    // PROXY, NAMED: no separate trust-in-the-ruler number exists on main. `reputation`
    // is the kingdom's standing, the closest real signal. `satisfaction` stays a
    // SEPARATE input (approval), because the two are different questions.
    rulerTrust: m.standing ? clamp01(m.standing.trust) : clamp01((s.reputation ?? 50) / 100),
    knownElsewhere: m.knownness ? clamp01(Object.values(m.knownness.player ?? {}).reduce((t, v) => t + v, 0) / Math.max(1, Object.keys(m.knownness.player ?? {}).length)) : 0.5,
    // Main-valid proxy: adults without work who are ambitious. STACK-ONLY upgrade: centralBank.ts runCentralBankMonth bizReady.
    grantCandidates: adults.filter((c) => !isEmployed(c) && (c.traits.ambition === 'ambitious' || c.traits.ambition === 'driven')).length,
    // No outside partner data on main (contracts.ts and src/net are stack-only / dormant).
    partnerFit: 0,
  };
  // The tax people feel is the rate above what they have got used to, so a rise registers at once and fades as it becomes normal.
  const taxNow = world.ruler.taxTakePct;
  const taxNorm = m.taxNorm ?? taxNow;
  world.rulerTaxDelta = (taxNow - taxNorm) / 100;
  m.taxNorm = taxNorm + (taxNow - taxNorm) * ADAPTATION_RATE;
  // Confidence to commit follows trust with a lag: down fast, up slowly.
  const conf = m.confidence ?? world.rulerTrust ?? 0.5;
  world.confidence = conf;
  m.confidence = stepConfidence(conf, world.rulerTrust ?? conf);
  // The dissatisfaction line follows what this kingdom has been used to.
  const apprNorm = m.approvalNorm ?? world.approval;
  world.approvalNorm = apprNorm;
  m.approvalNorm = apprNorm + (world.approval - apprNorm) * ADAPTATION_RATE;
  // medianIncome: median monthly income over all adults, the unemployed counted at 0 (the at-risk-of-poverty convention counts every household). Main-valid, but every employed adult is paid the minimum wage in this reading, so it equals that wage while most adults work. Upgrade: the per-job wage (minimum x wagePressure.ts wageFactorFor). If over half are jobless the median is 0 and the poverty line falls back to the household's own cost of living.
  const incomes = adults.map((c) => (isEmployed(c) ? Math.max(1, s.minimumWageGold) : 0)).sort((x, y) => x - y);
  world.medianIncome = incomes.length ? (incomes[Math.floor((incomes.length - 1) / 2)] + incomes[Math.floor(incomes.length / 2)]) / 2 : 0;
  // livingShare is still NOT wired: it needs each household's real monthly spend, which the game does not expose (see GameInputs.ts). The model uses 0.7, a design choice, not a measurement.
  // VERIFIED: main's `satisfaction` already contains the wage tax (taxPolicy.ts computeTaxMoodDelta, added in people.ts computeNeedsAndSatisfaction), so the model must not add it again.
  world.approvalIncludesTax = true;
  world.eraAdoption = clamp01(eraAdoption);
  m.prevShortage = shortage;
  return world;
}

// ------------------------------------------------------------- influence map

/**
 * Grid from cube.row / cube.col (both on main). Row-major with width = max col + 1,
 * so on the default 12 x 12 board id = row * 12 + col (matches cube.id order when
 * cubes are listed row by row; the adapter maps back through `cellToCubeId`).
 * STACK-ONLY: on the sparse board use board.ts cellIndex instead.
 */
export function buildMap(s: GameState): { map: InfluenceMap; cellToCubeId: Map<number, number> } {
  const w = Math.max(1, ...s.cubes.map((c) => c.col + 1));
  const h = Math.max(1, ...s.cubes.map((c) => c.row + 1));
  const map = new InfluenceMap(w, h);
  const cellToCubeId = new Map<number, number>();
  for (const c of s.cubes) {
    cellToCubeId.set(map.idx(c.col, c.row), c.id);
    if (c.privateOwnerId != null && c.themeId) map.stamp('supply', c.col, c.row, 1, 2);
    // demand: wherever people live (home cube) plus an unmet-food push
    // unrest: low mood by home cube
  }
  const shortage = s.hungerFlag ? 1 : 0;
  for (const p of s.citizens) {
    if (p.homeCubeId == null) continue;
    const home = s.cubes.find((c) => c.id === p.homeCubeId);
    if (!home) continue;
    map.stamp('demand', home.col, home.row, 1 + shortage, 2);
    map.stamp('wealth', home.col, home.row, Math.max(0, p.wealth) / 100, 2);
    if ((p.mood ?? 0) < -20) map.stamp('unrest', home.col, home.row, 1, 2);
  }
  for (const l of ['demand', 'supply', 'wealth', 'unrest'] as const) map.diffuse(l, 2);
  return { map, cellToCubeId };
}

// ------------------------------------------------------------- actor views

export interface ViewOptions {
  /** decide for citizens whose id % slice === month % slice (rotating slice keeps the monthly event volume low) */
  citizenSlice: number;
  /**
   * Who decides for the ruler. 'player' (the default) means the model only
   * advises: no ruler effect is ever produced. 'npc' is for a kingdom nobody
   * plays; 'caretaker' is the player being away (survival only).
   */
  rulerMode?: RulerMode;
  /** kingdom id used by the world layer and by the culture state */
  kingdomId?: string;
}

function peers(m: AdapterMemory) {
  return m.lastShare;
}

export function buildActorViews(s: GameState, m: AdapterMemory, opt: ViewOptions = { citizenSlice: 10 }): ActorView[] {
  const out: ActorView[] = [];
  const get = (id: number): Memory => m.mem.get(id) ?? newMemory();
  const wage = Math.max(1, s.minimumWageGold);

  const culture = m.culture ? cultureView(m.culture) : undefined;
  const eraAdoption = m.era && m.era.currentId ? (m.era.adoption[opt.kingdomId ?? 'player'] ?? 0) : 0;
  out.push({
    id: 0, role: 'ruler', wealth: Math.max(0, s.gold), income: 0, expenses: 1, mood: 0,
    traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0, piety: 0 },
    employed: true,
    // the ruler reads his own books; a fresh advisor briefing means he is well informed
    knownness: s.advisorBriefing ? 0.9 : 0.5,
    trust: {}, peersDoing: {}, memory: get(0),
    // THE GUARD'S INPUT: the adapter never sets this to 'npc' for the player's own kingdom.
    rulerMode: opt.rulerMode ?? 'player',
    kingdom: 0,
    culture,
  });

  for (const cube of privateCubes(s)) {
    const owner = s.citizens.find((c) => c.id === cube.privateOwnerId);
    if (!owner) continue;
    const b = cube.privateBooksLastMonth;
    const net = b ? b.sales - b.purchases - b.wages - b.upkeep : 0;
    out.push({
      id: 100000 + cube.id, role: 'business', wealth: Math.max(0, owner.wealth),
      income: b?.sales ?? 0, expenses: Math.max(1, b ? b.purchases + b.wages + b.upkeep : wage),
      mood: owner.mood ?? 0, traits: traitsOf(owner), employed: true, knownness: 0.7,
      trust: {}, peersDoing: peers(m),
      margin: b && b.sales > 0 ? Math.max(-1, Math.min(1, net / b.sales)) : b ? -1 : 0,
      // STACK-ONLY or missing: no unmet-order or stock-level number on main. Neutral until a source exists.
      backlog: 0, inventory: 0, memory: get(100000 + cube.id),
      culture,
    });
  }

  const slice = Math.max(1, opt.citizenSlice);
  for (const c of s.citizens) {
    if (!isAdult(c, s) || c.id % slice !== s.totalMonths % slice) continue;
    const employed = isEmployed(c);
    out.push({
      id: c.id, role: employed ? 'worker' : 'citizen', wealth: Math.max(0, c.wealth),
      income: employed ? wage : 0, expenses: wage * 2, // proxy: replace with the citizen's real monthly spend
      mood: c.mood ?? 0, traits: traitsOf(c), employed,
      knownness: 0.5, // STACK-ONLY upgrade: mind.ts memories and relationships
      trust: {}, // STACK-ONLY: mind.ts opinions. bankTrust is a single king-level number on main
      peersDoing: peers(m), wageGap: 0, // no market-wage lookup yet (wagePressure.ts is main-valid; wire it first)
      memory: get(c.id),
      culture,
      leaveResolve: m.leave.get(c.id) ?? 0,
    });
  }
  return out;
}

// ----------------------------------------------------------------- effects

export type Effect =
  | { kind: 'reducer'; actor: number; action: GameAction; decision: Decision }
  | { kind: 'proposed'; actor: number; hook: string; cell?: number; cubeId?: number; decision: Decision; note: string }
  | { kind: 'none'; actor: number; decision: Decision };

/** Hooks whose target exists only on the stack branch (feat/king-revenue). Used to label shadow output honestly. */
const STACK_ONLY: ReadonlySet<ActionId> = new Set<ActionId>([
  'r_subsidize', 'r_grant_concession', 'r_stipend_floor', 'b_raise_price', 'b_cut_price', 'r_seek_pact', 'b_seek_pact',
]);

/** If the model's pick is disabled, take the best enabled live alternative from its own ranking. */
export function pickEnabled(d: Decision): { decision: Decision; substitutedFrom?: ActionId } {
  if (!DISABLED_UNTIL[d.action]) return { decision: d };
  const alt = d.ranked.find((r) => !r.vetoedBy && !DISABLED_UNTIL[r.id]);
  if (!alt) return { decision: d, substitutedFrom: d.action };
  const def = ACTIONS.find((a) => a.id === alt.id);
  return { decision: { ...d, action: alt.id, hook: def?.hook ?? d.hook, score: alt.score, reasons: ['~substituted_for_' + d.action, ...d.reasons.slice(0, 2)] }, substitutedFrom: d.action };
}

/**
 * Refuse to apply a decision the model was not allowed to make. Called on every
 * path that would emit a real game action, so a blocked ruler decision can
 * never reach the reducer even if a caller forgets to check.
 */
export function assertApplicable(d: Decision): void {
  if (!d.applicable) throw new Error('NoorBrain: refusing to apply a blocked decision (guard: ' + (d.guard ?? 'none') + ') for actor ' + d.actor);
}

export function toEffect(s: GameState, raw: Decision, cellToCubeId?: Map<number, number>): Effect {
  const { decision: d } = pickEnabled(raw);
  const cubeId = d.cell !== undefined ? cellToCubeId?.get(d.cell) : undefined;

  // A player's ruler and a caretaker never produce an effect. This is the guard, in code.
  if (d.role === 'ruler' && !d.applicable) return { kind: 'none', actor: d.actor, decision: d };

  if (APPLY_WHITELIST.has(d.action) && d.role === 'ruler') {
    assertApplicable(d); // a whitelisted ruler action must come from an NPC-run kingdom
    const t = s.taxPolicy;
    // Only the 'take' (wage tax) ladder is driven. A king running 'grant' mode keeps it: the model has no view of grant economics yet.
    if (d.action === 'r_raise_tax' && t.mode !== 'grant') {
      const next = normalizeTaxPolicy('take', (t.mode === 'take' ? t.percent : 0) + TAX_POLICY_STEP);
      if (next.percent !== (t.mode === 'take' ? t.percent : 0)) return { kind: 'reducer', actor: d.actor, action: { type: 'SET_TAX_POLICY', mode: next.mode, percent: next.percent }, decision: d };
    }
    if (d.action === 'r_cut_tax' && t.mode === 'take') {
      const next = normalizeTaxPolicy(t.percent - TAX_POLICY_STEP <= 0 ? 'none' : 'take', t.percent - TAX_POLICY_STEP);
      if (next.percent !== t.percent || next.mode !== t.mode) return { kind: 'reducer', actor: d.actor, action: { type: 'SET_TAX_POLICY', mode: next.mode, percent: next.percent }, decision: d };
    }
    return { kind: 'none', actor: d.actor, decision: d };
  }

  if (/hold$|stay$|save$/.test(d.action)) return { kind: 'none', actor: d.actor, decision: d };
  const where = STACK_ONLY.has(d.action) ? 'STACK-ONLY hook' : 'main-valid hook';
  return { kind: 'proposed', actor: d.actor, hook: d.hook, cell: d.cell, cubeId, decision: d, note: `shadow: ${where}, not applied` };
}

// ------------------------------------------- conditions, culture, era, world
//
// The three layers below are optional: a caller that only wants decisions can
// ignore them. Each is a pure step over AdapterMemory, so a test can run years
// of history without a browser and get the same answer every time.

/**
 * The culture layer's conditions, from numbers the game already has.
 * PROXIES, named honestly (a main-valid reading standing in for a better one
 * that does not exist yet):
 *   hardship    hunger flag, jobless share, unmet food share
 *   prosperity  1 - hardship, tempered by how far prices moved
 *   inequality  gini of citizen wealth
 *   stability   inverse of this month's price shock, less if the hunger flag is up
 *   taxBurden   the tax percent against its cap
 *   promisesKept / generosity / voiceHeard: placeholders until a decree log and
 *     a petition system exist (contracts.ts is stack-only; conversations.ts on main is a seed with no petition sink)
 *   institutions: market from the number of private businesses; the rest are
 *     flat placeholders until schools, courts, waqf and roads have state
 */
export function buildConditions(s: GameState, m: AdapterMemory): Conditions {
  const adults = s.citizens.filter((c) => isAdult(c, s));
  const jobless = adults.filter((c) => !isEmployed(c)).length;
  const stats = s.lastMonthStats;
  const unmet = Math.max(0, stats.unmetFood);
  const unmetShare = unmet / Math.max(1, unmet + stats.foodRevenue);
  const joblessShare = adults.length ? jobless / adults.length : 0;
  const hardship = clamp01(Math.max(s.hungerFlag ? 0.6 : 0, unmetShare, joblessShare * 0.8));
  const inflation = Math.abs(priceIndex(s.prices) / Math.max(0.01, priceIndex(s.previousPrices)) - 1);
  const tax = s.taxPolicy;
  const taxTake = tax.mode === 'take' ? tax.percent : 0;
  const businesses = privateCubes(s).length;
  return {
    ...NO_CONDITIONS,
    hardship,
    prosperity: clamp01((1 - hardship) * (1 - Math.min(1, inflation * 2))),
    inequality: gini(s.citizens.map((c) => c.wealth)),
    stability: clamp01(1 - Math.min(1, inflation * 3) - (s.hungerFlag ? 0.3 : 0)),
    taxBurden: clamp01(taxTake / Math.max(1, TAX_POLICY_MAX_PERCENT)),
    promisesKept: 0.6, // placeholder: no decree log on main
    generosity: 0.3, // placeholder: no grant history on main
    tradeContact: 0.25, // placeholder: the bourse is local until src/net is live
    outsiderShare: 0, // placeholder: no migrant count on main
    voiceHeard: 0.5, // placeholder: conversations.ts on main is only the data seed; petitions to the king are a later build, so nothing records whether a voice was heard
    institutions: {
      market: clamp01(businesses / 8),
      courts: 0.4, // placeholder
      schools: 0.35, // placeholder
      waqf: 0.3, // placeholder
      guilds: 0.3, // placeholder
      roads: 0.35, // placeholder
      records: 0.2, // placeholder
    },
  };
}

/**
 * One month of the player's kingdom culture. Contacts come from the world layer
 * when it is running (see runWorldMonth), so a neighbouring kingdom's example
 * can pull this one's habits without anybody deciding that it should.
 */
export function stepAdapterCulture(s: GameState, m: AdapterMemory, contacts?: Contact[]): CultureState {
  const month = s.totalMonths;
  if (!m.culture) m.culture = makeCulture(NILE, 'player', month);
  m.culture = stepCulture(m.culture, { month, cond: buildConditions(s, m), rng: makeRng(hashInts(s.nextCitizenId, month, 77)), contacts });
  return m.culture;
}

/** What the era layer needs to judge how well a new practice fits this kingdom. */
export function buildKingdomReading(s: GameState, m: AdapterMemory): KingdomReading {
  const c = m.culture ? cultureView(m.culture) : undefined;
  const adults = s.citizens.filter((p) => isAdult(p, s)).length;
  return {
    id: 'player',
    // PROXY: literacy has no state on main; the share of adults in work stands in for it.
    literacy: clamp01(adults ? s.citizens.filter((p) => isEmployed(p)).length / adults : 0.3),
    courts: 0.4, // placeholder
    tradeContact: 0.25, // placeholder
    water: clamp01(1 - (s.hungerFlag ? 0.5 : 0)), // placeholder until irrigation has state
    roads: 0.35, // placeholder
    wealth: clamp01(Math.max(0, s.gold) / Math.max(1, s.gold + 5000)),
    culture: { dims: c?.dims ?? {} },
  };
}

/** One month of the world's prevailing current. Adoption is per kingdom, never one global switch. */
export function stepAdapterEra(s: GameState, m: AdapterMemory): EraState {
  const month = s.totalMonths;
  if (!m.era) m.era = startEra(undefined, month);
  const contacts: Record<string, number> = { player: 0 };
  if (m.kingdoms && m.knownness) {
    // contagion: mean adoption of the kingdoms this one is in contact with, weighted by how well it knows them
    const others = m.kingdoms.filter((k) => k.id !== 'player');
    let sum = 0;
    let wsum = 0;
    for (const o of others) {
      const w = clamp01(m.knownness.player?.[o.id] ?? 0);
      sum += (m.era.adoption[o.id] ?? 0) * w;
      wsum += w;
    }
    contacts.player = wsum > 0 ? sum / wsum : 0;
  }
  m.era = stepEra(m.era, { month, seed: hashInts(s.nextCitizenId, 31, 7), kingdoms: [buildKingdomReading(s, m)], contacts });
  return m.era;
}

/**
 * A kingdom as the world layer sees it. Neighbours are supplied by the caller
 * (src/net world data on the stack; a hand-built list in tests). The player's
 * own kingdom is built with the same function as everybody else's, which is
 * what keeps the world symmetric.
 */
export function buildKingdomSummary(s: GameState, m: AdapterMemory, id: string, nameEn: string): KingdomSummary {
  const adults = s.citizens.filter((c) => isAdult(c, s));
  const employed = adults.filter((c) => isEmployed(c)).length;
  const stats = s.lastMonthStats;
  const supply = Math.max(0, stats.foodRevenue);
  const need = Math.max(1, supply + Math.max(0, stats.unmetFood));
  const c = m.culture ? cultureView(m.culture) : undefined;
  return {
    id,
    nameEn,
    population: Math.max(1, s.population),
    capacity: Math.max(1, Math.round(s.population * 1.1)), // placeholder: no housing capacity reading on main
    gold: Math.max(0, s.gold),
    goodsSupply: supply,
    goodsNeed: need,
    wage: Math.max(1, s.minimumWageGold),
    employment: adults.length ? employed / adults.length : 0,
    approval: clamp01(s.satisfaction / 100),
    reputation: Math.max(0, Math.min(100, s.reputation ?? 50)), // main's own kingdom reputation (GameState.reputation); neighbours' reputations come from src/net, dormant offline
    wealth: s.citizens.reduce((t, p) => t + Math.max(0, p.wealth), 0),
    borderCost: 0.4, // placeholder: distance and roads live in the world map
    culture: { dims: c?.dims ?? {}, spends: c?.spends },
  };
}

/** One month of trade, migration, news and reputation between kingdoms. */
export function runWorldMonth(m: AdapterMemory): WorldStepResult | undefined {
  if (!m.kingdoms || !m.knownness) return undefined;
  const res = stepWorld(m.kingdoms, m.knownness);
  m.kingdoms = res.kingdoms;
  m.knownness = res.knownness;
  m.rivalAttraction = res.rivalAttraction['player'] ?? 0;
  return res;
}

// ------------------------------------------------------ the ruler's presence
//
// Being governed is a good. These three readings are what the game already
// records about a ruler who is actually running his kingdom, and they are all
// governing acts, never session counts:
//   - he read the state of the kingdom this month (advisorBriefing present)   0.4
//   - he put money to work this month (lastSpentMonth is this month)         0.4
//   - he acted on a citizen's fax this month or last (status 'acted')        0.2
// A player who opens the game and does nothing scores 0, which is the point.

export function measurePresence(s: GameState): number {
  const briefed = s.advisorBriefing ? 1 : 0;
  const spent = s.lastSpentMonth === s.totalMonths ? 1 : 0;
  const acted = (s.officeFaxes ?? []).some((f) => f.status === 'acted' && f.month >= s.totalMonths - 1) ? 1 : 0;
  return clamp01(0.4 * briefed + 0.4 * spent + 0.2 * acted);
}

export interface StandingReport {
  presence: number;
  trust: number;
  satisfaction: number;
  reputation: number;
  /** 0..1 coordination stock (stepDrive) and the factor the game should apply to its production and wage output this month (1 = ordinary) */
  drive: number;
  outputMultiplier: number;
  /** what the game should add to its own satisfaction (0..1, so multiply by 100) and reputation this month */
  satisfactionDelta: number;
  reputationDelta: number;
}

/**
 * One month of the ruler's standing. The model keeps trust itself because the
 * game has no trust-in-the-ruler number; satisfaction and reputation are the
 * game's own variables, so the adapter returns the DELTA for the caller to
 * apply through the game's normal paths, never by writing state here.
 */
export function stepAdapterStanding(s: GameState, m: AdapterMemory): StandingReport {
  const presence = measurePresence(s);
  const before: RulerStanding = m.standing ?? {
    trust: clamp01((s.reputation ?? 50) / 100),
    satisfaction: clamp01((s.satisfaction ?? 50) / 100),
    reputation: s.reputation ?? 50,
    drive: 0.5,
  };
  const after = stepRulerStanding(before, presence);
  m.standing = after;
  return {
    presence,
    trust: after.trust,
    satisfaction: after.satisfaction,
    reputation: after.reputation,
    drive: after.drive ?? 0.5,
    outputMultiplier: outputMultiplier(after.drive ?? 0.5),
    satisfactionDelta: after.satisfaction - before.satisfaction,
    reputationDelta: after.reputation - before.reputation,
  };
}

// ------------------------------------------------------------------ monthly

export interface MonthResult {
  effects: Effect[];
  decisions: Decision[];
  /** what the model would do if the player's ruler were an NPC. Advice only: no effect, nothing applied. */
  advice: Recommendation[];
  /** decisions the guard refused (a player's ruler, or a caretaker) */
  blocked: number;
  /** the world step's result when kingdom data was supplied */
  world?: WorldStepResult;
  /** the ruler presence this month and what it did to his standing */
  standing: StandingReport;
}

/**
 * The single entry point the one hook calls. Pure with respect to `state`.
 *
 * The player's ruler gets advice, never an effect. Every other actor (subjects,
 * businesses, and NPC-run kingdoms when rulerMode is 'npc') gets a decision,
 * which becomes a game action only through the whitelist above.
 */
export function runNoorBrainMonth(s: GameState, m: AdapterMemory, opt?: ViewOptions): MonthResult {
  const o: ViewOptions = { citizenSlice: 10, rulerMode: 'player', ...opt };
  // presence is measured first: trust and satisfaction read it this month
  const standing = stepAdapterStanding(s, m);
  const world = buildWorldView(s, m);
  const { map, cellToCubeId } = buildMap(s);
  // refresh the blackboard with this month's readings (age 0 = fully known)
  m.bb.post('shortage', world.shortage, world.month, 'monthly');
  m.bb.post('approval', world.approval, world.month, 'monthly');

  const decisions: Decision[] = [];
  const effects: Effect[] = [];
  const advice: Recommendation[] = [];
  const counts: Partial<Record<ActionId, number>> = {};
  let blocked = 0;
  for (const actor of buildActorViews(s, m, o)) {
    const d = decide({ actor, world, bb: m.bb, map });
    const e = toEffect(s, d, cellToCubeId);
    decisions.push(e.decision);
    effects.push(e);
    if (!e.decision.applicable) {
      blocked++;
      // the only advice that exists: what the model would do if this ruler were an NPC
      if (e.decision.guard === 'player_ruler') advice.push(...recommend({ actor, world, bb: m.bb, map }));
      continue;
    }
    counts[e.decision.action] = (counts[e.decision.action] ?? 0) + 1;
    const prev = actor.memory;
    m.mem.set(actor.id, { ...prev, lastAction: e.decision.action, lastMonth: world.month });
    // resolve builds and fades across months, so it has to be carried between them
    if (e.decision.action === 'c_defect') m.leave.set(actor.id, 0);
    else m.leave.set(actor.id, stepLeaveResolve(actor.leaveResolve ?? 0, leaveSignalsOf(actor, world)));
  }
  const applied = Math.max(1, decisions.length - blocked);
  m.lastShare = {};
  for (const k of Object.keys(counts) as ActionId[]) m.lastShare[k] = (counts[k] ?? 0) / applied;
  const worldStep = runWorldMonth(m);
  return { effects, decisions, advice, blocked, world: worldStep, standing };
}
