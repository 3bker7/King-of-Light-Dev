// ── The living simulation environment (sandbox/ai-local-model,
// missions 7 + 4 + 6) ──────────────────────────────────────────────
// The local model's proving ground: a small, fully deterministic
// population of citizens choosing among 12 contexts (venues &
// trades) month after month. Every agent mode — learner, trait,
// random — faces the IDENTICAL environment table, because outcomes
// are a pure function of (seed, citizenId, contextKey, month)
// (paired design, mission 4): any difference in the scoreboard is
// caused by the decision layer, never by luck of the draw.
//
// Integer math only, seeded rng only (rng.ts), no Math.random, no
// Date, no I/O — a run is replayable bit-for-bit, learning included.

import { createSeededRng, hashSeedString } from '../rng';
import type { DecisionRecord } from '../types';
import { MODEL_CONFIG as CFG } from './config';
import {
  applyOutcome,
  createEmptyModelState,
  monthlyFold,
  scoreCandidates,
  type CitizenModelState,
} from './engine';
import type { CandidateInput, TraitSteps } from './snapshots';

// ── The 12 contexts: 4 categories × 3 ─────────────────────────────

export interface SimContext {
  key: string;
  category: string;
  labelAr: string;
}

export const SIM_CATEGORIES = ['food', 'craft', 'social', 'worship'] as const;

export const SIM_CONTEXTS: SimContext[] = [
  { key: 'venue:bakery', category: 'food', labelAr: 'مخبز الحي' },
  { key: 'venue:butcher', category: 'food', labelAr: 'محل الجزار' },
  { key: 'venue:grocer', category: 'food', labelAr: 'بقالة الحي' },
  { key: 'trade:carpentry', category: 'craft', labelAr: 'ورشة النجارة' },
  { key: 'trade:smithy', category: 'craft', labelAr: 'ورشة الحدادة' },
  { key: 'trade:weaving', category: 'craft', labelAr: 'ورشة النسيج' },
  { key: 'venue:cafe', category: 'social', labelAr: 'مقهى الحي' },
  { key: 'venue:diwan', category: 'social', labelAr: 'ديوان الحي' },
  { key: 'venue:plaza', category: 'social', labelAr: 'ساحة السوق' },
  { key: 'venue:mosque', category: 'worship', labelAr: 'مسجد الحي' },
  { key: 'venue:study-circle', category: 'worship', labelAr: 'حلقة العلم' },
  { key: 'venue:charity', category: 'worship', labelAr: 'مكتب الصدقات' },
];

const CONTEXT_BY_KEY: ReadonlyMap<string, SimContext> = new Map(
  SIM_CONTEXTS.map((c) => [c.key, c])
);

export function categoryOfContext(contextKey: string): string {
  return CONTEXT_BY_KEY.get(contextKey)?.category ?? '';
}

// ── Trait affinity: a FIXED per-context axis-weight table ─────────
// affinity(ctx) = Σ_axis step[axis] · w[axis][ctx], clamped to
// [-60, 60]. This table is the citizen's TASTE — what his character
// expects to enjoy. It is NOT the environment's truth (see
// contextQuality below): the two are derived independently, so for
// some contexts taste points at a genuinely good place and for
// others it points at a trap. That gap is exactly what learning
// has to earn its keep crossing.

type AxisWeights = Record<keyof TraitSteps, number>;

const AFFINITY_WEIGHTS: Record<string, AxisWeights> = {
  //            generosity sociability ambition honesty piety
  'venue:bakery': { generosity: 4, sociability: 6, ambition: -2, honesty: 3, piety: 2 },
  'venue:butcher': { generosity: 2, sociability: 3, ambition: 4, honesty: 5, piety: 0 },
  'venue:grocer': { generosity: 3, sociability: 5, ambition: 2, honesty: 6, piety: 1 },
  'trade:carpentry': { generosity: 0, sociability: -3, ambition: 8, honesty: 5, piety: 1 },
  'trade:smithy': { generosity: -2, sociability: -2, ambition: 10, honesty: 3, piety: 0 },
  'trade:weaving': { generosity: 2, sociability: 2, ambition: 6, honesty: 4, piety: 3 },
  'venue:cafe': { generosity: 5, sociability: 12, ambition: -3, honesty: -2, piety: -4 },
  'venue:diwan': { generosity: 7, sociability: 10, ambition: 3, honesty: 2, piety: 2 },
  'venue:plaza': { generosity: 3, sociability: 9, ambition: 5, honesty: 0, piety: -1 },
  'venue:mosque': { generosity: 6, sociability: 4, ambition: -4, honesty: 5, piety: 12 },
  'venue:study-circle': { generosity: 2, sociability: 3, ambition: 2, honesty: 6, piety: 10 },
  'venue:charity': { generosity: 12, sociability: 5, ambition: -3, honesty: 5, piety: 8 },
};

const AXES: (keyof TraitSteps)[] = ['generosity', 'sociability', 'ambition', 'honesty', 'piety'];

function clampInt(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.trunc(v) || 0));
}

/** Deterministic trait affinity of one citizen for one context,
 *  integer in [-60, 60]. Pure in (citizen traits, contextKey). */
export function traitAffinity(citizen: SimCitizen, contextKey: string): number {
  const w = AFFINITY_WEIGHTS[contextKey];
  if (!w) return 0;
  let sum = 0;
  for (const axis of AXES) sum += (citizen.traitSteps[axis] ?? 0) * w[axis];
  return clampInt(sum, -60, 60);
}

// ── The environment's ground truth ────────────────────────────────

/**
 * The hidden TRUE quality of a context in [-30, 30]: a pure hash
 * of (seed, contextKey) — deliberately derived INDEPENDENTLY of
 * the affinity table above. Trait affinity therefore signals
 * quality only imperfectly: some contexts are traps where a
 * citizen's taste misleads him, and only lived outcomes (D1
 * evidence) can teach him otherwise. If affinity were a monotone
 * copy of quality, the trait baseline would be unbeatable and the
 * benchmark would prove nothing.
 */
export function contextQuality(seed: number, contextKey: string): number {
  return (hashSeedString(`${seed}:quality:${contextKey}`) % 61) - 30;
}

/**
 * The hidden TRUE quality of a context in a given MONTH (Cycle 2,
 * B49). With no drift (epochMonths 0) this is exactly
 * contextQuality: the static table. With drift, the truth is
 * re-drawn every epochMonths months — the world's quality MOVES,
 * as a real bourse and real seasons do. The literature's case for
 * testing plasticity HERE: in a volatile world recent evidence
 * must weigh more than distant (Behrens et al. 2007, Nat Neurosci
 * 10:1214–1221 — learning rates track environmental volatility;
 * Nassar et al. 2010, J Neurosci 30:12366 — an outcome's influence
 * grows when it signals a change point, not mere noise). Epoch 0
 * keeps the static salt, so months 1..epochMonths of a drifting
 * run are identical to the static run — drift is a pure extension
 * of the same world, not a new one. Pure hash, no RNG.
 */
export function contextQualityAt(
  seed: number,
  contextKey: string,
  month: number,
  epochMonths = 0
): number {
  const epoch =
    epochMonths > 0 ? Math.floor((Math.max(1, Math.trunc(month) || 1) - 1) / epochMonths) : 0;
  const salt =
    epoch === 0
      ? `${seed}:quality:${contextKey}`
      : `${seed}:quality:${contextKey}:epoch${epoch}`;
  return (hashSeedString(salt) % 61) - 30;
}

/**
 * The outcome of one visit: true quality + hash noise in [-8, 8].
 * A pure function of (seed, citizenId, contextKey, month) — every
 * mode reads the same cell of the same table (paired design).
 * `driftEpochMonths` re-draws the quality each epoch (see
 * contextQualityAt); 0 = the static table. `wagePressure` (Cycle 8)
 * adds the live labor-market signal to craft outcomes — trades
 * are jobs, and a job's outcome is its wage as well as its
 * quality; the signal is the SAME pure value the model's live
 * view reads, so the world and the model can never disagree
 * about wages at the same moment.
 */
export function outcomeFor(
  seed: number,
  citizenId: number,
  contextKey: string,
  month: number,
  driftEpochMonths = 0,
  wagePressure = false
): number {
  const noise = (hashSeedString(`${seed}:noise:${citizenId}:${contextKey}:${month}`) % 17) - 8;
  const wage =
    wagePressure && categoryOfContext(contextKey) === 'craft'
      ? wagePressureAt(seed, 'craft', month)
      : 0;
  return contextQualityAt(seed, contextKey, month, driftEpochMonths) + noise + wage;
}

// ── The labor-market signal (Cycle 8, B49 — m4) ──────────────────

/**
 * The live wage-pressure signal for one category at one month
 * (m4, merged to main 381b369: a monthly labor-market signal on
 * a 3-month loop). Only 'craft' carries it — trades are jobs and
 * venues pay no wage; every other category reads 0. The value is
 * a pure hash of (seed, category, loop), re-drawn every
 * loopMonths months, in [-range, +range] — no RNG, no memory:
 * the environment's own truth and the model's live view are the
 * same function at the same month, so a wage claim is true by
 * construction at the moment it is made («لا ذاكرة، لا ادعاء» on
 * the world level, B50).
 */
export function wagePressureAt(
  seed: number,
  category: string,
  month: number,
  loopMonths = CFG.wagePressureLoopMonths
): number {
  if (category !== 'craft') return 0;
  const loop = Math.floor(
    (Math.max(1, Math.trunc(month) || 1) - 1) / Math.max(1, Math.trunc(loopMonths) || 1)
  );
  return (
    (hashSeedString(`${seed}:wage:${category}:loop${loop}`) % (2 * CFG.wagePressureRange + 1)) -
    CFG.wagePressureRange
  );
}

/**
 * The model's live world view for one month: the wage signal as
 * it stands RIGHT NOW. Recomputed at every decision — never
 * cached, never remembered: a stale wage claim is exactly the lie
 * the B50 law forbids. The ONLY wage value that ever enters a
 * decision is this function's output at the decision's own month.
 */
export function wageViewFor(
  seed: number,
  month: number,
  loopMonths = CFG.wagePressureLoopMonths
): { craft: number } {
  return { craft: wagePressureAt(seed, 'craft', month, loopMonths) };
}

// ── The population ────────────────────────────────────────────────

/** Battery population age: fixed at 30 (adult stage) so the
 *  learning rate is one clean variable, not an age confound. */
export const SIM_AGE_YEARS = 30;

export interface SimCitizen {
  id: number;
  traitSteps: TraitSteps;
  ageYears: number;
  intelligence: number;
  state: CitizenModelState;
  /** Last outcome per context, decayed ×0.8/month (integer math:
   *  trunc toward zero) at each month start, then overwritten by
   *  the month's real outcome for the chosen context. */
  memoryByContext: Record<string, number>;
  /** Rolling mood in [-100, 100]: after each outcome,
   *  mood = clamp(trunc(mood·0.7 + outcome·0.3)). */
  mood: number;
  goalCategory: string;
}

/**
 * A deterministic population from a seed: trait steps spread
 * uniformly across the -2..+2 space of each of the 5 axes, and
 * intelligence bell-ish in [20, 80] (mean of three uniform rolls,
 * so the middle is common and the tails are rare). The same seed
 * always builds the same people — that is what makes the learner /
 * trait / random comparison paired citizen-by-citizen.
 */
export function createPopulation(seed: number, count: number): SimCitizen[] {
  const rng = createSeededRng(hashSeedString(`population:${seed}`));
  const out: SimCitizen[] = [];
  for (let id = 0; id < count; id++) {
    const steps = {} as TraitSteps;
    for (const axis of AXES) steps[axis] = Math.floor(rng() * 5) - 2;
    const bell = (rng() + rng() + rng()) / 3;
    const intelligence = 20 + Math.round(bell * 60);
    out.push({
      id,
      traitSteps: steps,
      ageYears: SIM_AGE_YEARS,
      intelligence,
      state: createEmptyModelState(id),
      memoryByContext: {},
      mood: 0,
      goalCategory: SIM_CATEGORIES[Math.floor(rng() * SIM_CATEGORIES.length)],
    });
  }
  return out;
}

// ── The simulation run ────────────────────────────────────────────

export interface RunSimulationOptions {
  seed: number;
  citizenCount: number;
  months: number;
  mode: 'learner' | 'trait' | 'random';
  /** Contexts withheld from every citizen until heldOutUntilMonth. */
  heldOutKeys?: string[];
  /** Held-out contexts become available in months AFTER this one. */
  heldOutUntilMonth?: number;
  /** When a held-out context first becomes available, seed a
   *  transferred prior from what was learned in its category. */
  transfer?: boolean;
  /** Learner priors pass through monthlyFold at each month end
   *  (default true). Set false for the replay-equality proof. */
  monthlyDecay?: boolean;
  /** Optional caller-supplied stream for 'random' choices; the
   *  default is a stream seeded from (seed, mode) inside the run. */
  rngStream?: () => number;
  /** Quality-drift epoch length in months (Cycle 2): 0/omitted =
   *  the static table; N > 0 re-draws every context's true quality
   *  each N months. The battery's canonical epoch is 20. */
  driftEpochMonths?: number;
  /** Wage-pressure dimension (Cycle 8): when true, craft
   *  outcomes carry the live labor-market signal (m4's 3-month
   *  loop). Default false — the static/drift battery is
   *  bit-identical without it. */
  wagePressure?: boolean;
  /** Live wage view (Cycle 8): when true AND wagePressure is on,
   *  the learner reads the live signal into craft candidates at
   *  decision time. A view without the wage dimension is a lie
   *  about a world that has none, so it is silently inert unless
   *  the dimension exists. Trait/random never read the view. */
  wageView?: boolean;
}

export interface SimulationResult {
  records: DecisionRecord[];
  /** Mean outcome over the settled window, months 13..months. */
  meanOutcome: number;
  perCitizen: { id: number; meanOutcome: number; totalEvidence: number }[];
  finalStates: CitizenModelState[];
  /** Mean outcome over months after heldOutUntilMonth, counting
   *  ONLY decisions on held-out contexts (0 when none). */
  heldOutMeanOutcome: number;
  decisionsCount: number;
}

/** This month's wanted category for one citizen: a deterministic
 *  hash pick among the 4 categories — the month's need is part of
 *  the shared environment, identical for every mode. */
function wantedCategory(citizenId: number, month: number): string {
  return SIM_CATEGORIES[hashSeedString(`${citizenId}:want:${month}`) % SIM_CATEGORIES.length];
}

export function runSimulation(opts: RunSimulationOptions): SimulationResult {
  const { seed, citizenCount, months, mode } = opts;
  const heldOut = new Set(opts.heldOutKeys ?? []);
  const heldOutUntil = opts.heldOutUntilMonth ?? 0;
  const monthlyDecay = opts.monthlyDecay ?? true;
  const wageOn = opts.wagePressure ?? false;
  // Cycle 8: the view is live only where the wage dimension
  // exists — a signal about a world that has none is inert.
  const wageViewOn = (opts.wageView ?? false) && wageOn;
  const rng = opts.rngStream ?? createSeededRng(hashSeedString(`sim:${seed}:${mode}`));
  const population = createPopulation(seed, citizenCount);

  const records: DecisionRecord[] = [];
  let decisionsCount = 0;

  // Settled-window aggregates (months 13..months) + held-out window.
  let settledSum = 0;
  let settledCount = 0;
  let heldOutSum = 0;
  let heldOutCount = 0;
  const perCitizenSum = new Array<number>(citizenCount).fill(0);
  const perCitizenCount = new Array<number>(citizenCount).fill(0);

  for (let month = 1; month <= months; month++) {
    const heldOutLive = heldOut.size > 0 && month > heldOutUntil;
    const available = SIM_CONTEXTS.filter((c) => month > heldOutUntil || !heldOut.has(c.key));

    // Transfer (mission 7): the FIRST month a held-out context is
    // available, a citizen with no prior for it inherits a seed
    // from his own learned priors in the same category — half the
    // mean weight, at a token evidence of 2 (below the flip
    // threshold: a head start, not a verdict).
    if (mode === 'learner' && opts.transfer && heldOutLive && month === heldOutUntil + 1) {
      for (const citizen of population) {
        const priors = { ...citizen.state.priors };
        let changed = false;
        for (const key of heldOut) {
          if (priors[key]) continue;
          const cat = categoryOfContext(key);
          const learned = SIM_CONTEXTS.filter(
            (c) => c.category === cat && priors[c.key]
          ).map((c) => priors[c.key].weight);
          const mean = learned.length
            ? learned.reduce((a, b) => a + b, 0) / learned.length
            : 0;
          priors[key] = { weight: Math.round(mean * 0.5), evidence: 2, lastMonth: month };
          changed = true;
        }
        if (changed) citizen.state = { ...citizen.state, priors };
      }
    }

    for (const citizen of population) {
      // Memory decay at month start: ×0.8 in integer math (trunc
      // toward zero, so a stale memory fades symmetrically).
      for (const key of Object.keys(citizen.memoryByContext)) {
        citizen.memoryByContext[key] = Math.trunc(citizen.memoryByContext[key] * 0.8);
      }

      const wanted = wantedCategory(citizen.id, month);
      // NOTE: relationship = 0 for every candidate — these venues
      // and trades are contexts, not relationships; D6 opinions
      // live in another layer and this environment does not fake
      // them into the score.
      // Cycle 8: ONLY the learner reads the live view — the trait
      // arm is character-only by definition, and random ignores
      // candidates outright. The view is read for THIS MONTH — the
      // same pure value the outcome builder will use, recomputed
      // per decision, never cached.
      const wageView = wageViewOn && mode === 'learner' ? wageViewFor(seed, month) : null;
      const candidates: CandidateInput[] = available.map((ctx) => ({
        contextKey: ctx.key,
        need: ctx.category === wanted ? 30 : 0,
        trait: traitAffinity(citizen, ctx.key),
        mood: citizen.mood,
        memory: citizen.memoryByContext[ctx.key] ?? 0,
        relationship: 0,
        goal: ctx.category === citizen.goalCategory ? 15 : 0,
        ...(wageView && ctx.category === 'craft'
          ? {
              wage: Math.trunc(
                (wageView.craft * CFG.wageViewWeightPermille) / 1000
              ),
            }
          : {}),
      }));

      let chosenKey: string;
      let factors: { key: string; weight: number }[] = [];
      if (mode === 'random') {
        chosenKey = available[Math.floor(rng() * available.length)].key;
      } else {
        // 'trait' decides from a priors-empty clone: his character
        // speaks, nothing he lived through does — and nothing is
        // learned either (applyOutcome is never called).
        const decisionState =
          mode === 'trait' ? { ...citizen.state, priors: {} } : citizen.state;
        const evaluation = scoreCandidates(decisionState, candidates, citizen.id);
        if (!evaluation) continue;
        chosenKey = evaluation.chosen.contextKey;
        factors = evaluation.topFactors;
      }

      const outcome = outcomeFor(
        seed,
        citizen.id,
        chosenKey,
        month,
        opts.driftEpochMonths ?? 0,
        wageOn
      );

      if (mode === 'learner') {
        citizen.state = applyOutcome(
          citizen.state,
          chosenKey,
          outcome,
          month,
          SIM_AGE_YEARS,
          citizen.intelligence
        );
      }
      records.push({ citizenId: citizen.id, month, action: chosenKey, factors, outcome });
      decisionsCount++;

      // Lived experience still moves mood and memory in every
      // mode — only the D1 prior layer is mode-gated.
      citizen.mood = clampInt(citizen.mood * 0.7 + outcome * 0.3, -100, 100);
      citizen.memoryByContext[chosenKey] = outcome;

      if (month >= 13) {
        settledSum += outcome;
        settledCount++;
        perCitizenSum[citizen.id] += outcome;
        perCitizenCount[citizen.id]++;
      }
      if (heldOut.has(chosenKey) && month > heldOutUntil) {
        heldOutSum += outcome;
        heldOutCount++;
      }
    }

    if (mode === 'learner' && monthlyDecay) {
      for (const citizen of population) citizen.state = monthlyFold(citizen.state, month);
    }
  }

  return {
    records,
    meanOutcome: settledCount ? settledSum / settledCount : 0,
    perCitizen: population.map((c) => ({
      id: c.id,
      meanOutcome: perCitizenCount[c.id] ? perCitizenSum[c.id] / perCitizenCount[c.id] : 0,
      totalEvidence: Object.values(c.state.priors).reduce((a, e) => a + e.evidence, 0),
    })),
    finalStates: population.map((c) => c.state),
    heldOutMeanOutcome: heldOutCount ? heldOutSum / heldOutCount : 0,
    decisionsCount,
  };
}
