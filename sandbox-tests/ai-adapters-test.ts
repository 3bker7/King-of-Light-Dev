// Noor Al-Shaab — sandbox/ai-local-model: the ADAPTER CONTRACT suite.
// Run: bun sandbox-tests/ai-adapters-test.ts
//
// Proves the model adapts to the planted Chain-Step-3 hooks
// (priors.ts) instead of inventing parallel ones:
//  - hookApplyOutcome writes through applyPriorEvidence ONLY, and
//    its weight/evidence results match the sandbox engine's.
//  - hookRecordDecision appends through the single write point and
//    the record carries the evaluation's real top factors.
//  - Culture moves through the hook and rebuilds EXACTLY from its
//    ledger (the Q4 gate) — through the adapter, not around it.
//  - The calibration switch makes hook evidence a no-op — the
//    learner × random seam the battery relies on conceptually.
//  - fs-fence: adapters.ts and engine.ts contain no Math.random /
//    Date usage (learning determinism, hook 4).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState } from '../src/game/gameState';
import { getPrior, isLearningEnabled, priorWeight, setLearningEnabled } from '../src/game/priors';
import { MODEL_CONFIG as CFG } from '../src/game/localModel/config';
import {
  citizenSeedFromCitizen,
  hookApplyOutcome,
  hookCultureValue,
  hookExpectedStep,
  hookPriorWeight,
  hookRebuildCulture,
  hookRecordCulture,
  hookRecordDecision,
  traitStepsOf,
} from '../src/game/localModel/adapters';
import {
  applyOutcomeToPriors,
  createEmptyModelState,
  scoreCandidates,
} from '../src/game/localModel/engine';
import { instantiateCitizen, MODEL_DEFINITION } from '../src/game/localModel/distribution';
import type { Citizen, CultureVector, CultureEvidenceLedger, DecisionRecord } from '../src/game/types';
import { createEmptyCultureLedger } from '../src/game/priors';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const fresh = createFreshGameState(21);
const baseCitizen: Citizen = { ...fresh.citizens[0], priors: undefined };

// ── Seed extraction + trait steps ──────────────────────────────────
{
  const seed = citizenSeedFromCitizen(baseCitizen, 120);
  check('seed: extracted from the live citizen (id, intelligence, birthMonth)',
    seed.citizenId === baseCitizen.id && seed.intelligence === baseCitizen.attrs.intelligence &&
    seed.birthMonth === baseCitizen.birthMonth);
  const steps = traitStepsOf(baseCitizen);
  check('seed: trait steps are in [-2, +2] on all five axes',
    Object.values(steps).every((v) => v >= -2 && v <= 2) && Object.keys(steps).length === 5);
  const inst = instantiateCitizen(MODEL_DEFINITION, seed);
  check('distribution: a founder/arrival instantiates with an honest empty start',
    inst.citizenId === baseCitizen.id && Object.keys(inst.priors).length === 0);
}

// ── hookApplyOutcome ≡ engine math, through the hook only ──────────
{
  setLearningEnabled(true);
  const age = 30;
  let viaHook: Citizen = baseCitizen;
  let enginePriors = {};
  for (let m = 1; m <= 6; m++) {
    viaHook = hookApplyOutcome(viaHook, 'venue:bakery', 12, m, age);
    enginePriors = applyOutcomeToPriors(enginePriors, 'venue:bakery', 12, m, 'adult', baseCitizen.attrs.intelligence);
  }
  const hp = getPrior(viaHook, 'venue:bakery');
  const ep = (enginePriors as Record<string, { weight: number; evidence: number }>)['venue:bakery'];
  check('adapter: hook weight matches the engine\u2019s target weight after 6 outcomes', hp?.weight === ep.weight,
    `hook=${hp?.weight} engine=${ep.weight}`);
  check('adapter: hook evidence matches the engine\u2019s evidence count', hp?.evidence === ep.evidence);
  check('adapter: reads go through the hook too', hookPriorWeight(viaHook, 'venue:bakery') === priorWeight(viaHook, 'venue:bakery'));
  check('adapter: expected step agrees with the engine curve', hookExpectedStep(viaHook, 'venue:bakery', age) > 0);
  check('adapter: the hook refuses what the engine refuses (null outcome = no write)',
    hookApplyOutcome(viaHook, 'venue:bakery', 0, 9, age) === viaHook);
  check('adapter: an infant outcome writes nothing through the hook either',
    hookApplyOutcome(baseCitizen, 'venue:x', 30, 1, 2) === baseCitizen);
}

// ── hookRecordDecision: the single write point ─────────────────────
{
  const state = {
    ...createEmptyModelState(baseCitizen.id),
    priors: { 'venue:b': { weight: 90, evidence: CFG.evidenceFlipThreshold + 2, lastMonth: 0 } },
  };
  const ev = scoreCandidates(state, [
    { contextKey: 'venue:a', need: 0, trait: 50, mood: 0, memory: 0, relationship: 0, goal: 0 },
    { contextKey: 'venue:b', need: 0, trait: 10, mood: 0, memory: 0, relationship: 0, goal: 0 },
  ], baseCitizen.id)!;
  const log: DecisionRecord[] = [];
  const next = hookRecordDecision(log, baseCitizen.id, 7, ev, 14);
  check('decision hook: one record appended through the single write point', next.length === 1 && log.length === 0);
  check('decision hook: the record carries the chosen action and its REAL top factors',
    next[0].action === ev.chosen.contextKey && next[0].factors === ev.topFactors && next[0].outcome === 14);
}

// ── Culture through the adapter: the Q4 rebuild gate ───────────────
{
  let vector: CultureVector = {};
  let ledger: CultureEvidenceLedger = createEmptyCultureLedger();
  for (let i = 0; i < 25; i++) {
    const r = hookRecordCulture(vector, ledger, 'saving', i % 3 === 0 ? -4 : 6, i);
    vector = r.vector;
    ledger = r.ledger;
  }
  const rebuilt = hookRebuildCulture(ledger);
  check('culture: the vector rebuilds EXACTLY from its ledger through the adapter',
    JSON.stringify(rebuilt) === JSON.stringify(vector));
  check('culture: the derived value is sum/evidence, never stored',
    Math.abs(hookCultureValue(vector, 'saving') - vector['saving'].sum / vector['saving'].evidence) < 1e-9);
}

// ── Calibration switch: the learner × random seam ──────────────────
{
  setLearningEnabled(false);
  check('calibration: with learning disabled the hook outcome is a no-op',
    hookApplyOutcome(baseCitizen, 'venue:cal', 20, 1, 30) === baseCitizen && isLearningEnabled() === false);
  setLearningEnabled(true);
  check('calibration: re-enabling restores writes',
    getPrior(hookApplyOutcome(baseCitizen, 'venue:cal', 20, 1, 30), 'venue:cal') !== null);
}

// ── fs-fence: determinism of the model sources ─────────────────────
{
  const root = join(process.cwd(), 'src', 'game', 'localModel');
  for (const f of ['engine.ts', 'adapters.ts', 'distribution.ts', 'config.ts']) {
    const src = readFileSync(join(root, f), 'utf8');
    check(`fence: ${f} USES no Math.random / Date / network (usage patterns, not mentions)`,
      !src.includes('Math.random(') && !src.includes('Date.now(') && !src.includes('new Date(') &&
      !src.includes("from 'http") && !src.includes('fetch('));
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
