// ── The distribution layer (sandbox/ai-local-model, mission 3) ─────
// ONE model definition, instantiated per citizen (his own learned
// state) and per kingdom (world-level parameters). Everything is a
// pure function of (definition, seed inputs): the same seed + the
// same decision log MUST produce identical priors — and that is
// proven by fingerprint equality in the test battery, not asserted.
//
// No external calls, no LLM, no network, no Math.random, no Date.

import { hashSeedString } from '../rng';
import type { CitizenPriors, CultureVector, DecisionRecord } from '../types';
import { MODEL_CONFIG } from './config';
import {
  applyOutcomeToPriors,
  blendFamilyPriors,
  createEmptyModelState,
  type CitizenModelState,
} from './engine';
import type { CitizenSeedInput } from './snapshots';

/** The one definition every instance shares. A future definition
 *  bumps `version`; instances stamp it and refuse foreign states. */
export interface ModelDefinition {
  version: number;
  /** D4 culture dimensions this definition measures (committee D4:
   *  named dimensions, values derived from evidence, never set). */
  cultureDims: readonly string[];
}

export const MODEL_DEFINITION: ModelDefinition = {
  version: MODEL_CONFIG.version,
  cultureDims: ['saving', 'pietyPractice', 'craftPride', 'openness', 'riskAppetite'],
};

/** World-level parameters of one kingdom: its seed and its culture
 *  vector (a CACHE of its evidence ledger — rebuilt, never edited,
 *  through the priors.ts hook; see adapters.ts). */
export interface KingdomModelParams {
  definition: ModelDefinition;
  kingdomSeed: number;
  culture: CultureVector;
}

export function instantiateKingdom(definition: ModelDefinition, kingdomSeed: number): KingdomModelParams {
  return { definition, kingdomSeed: kingdomSeed >>> 0, culture: {} };
}

/**
 * Instantiate one citizen's model from the definition: his priors
 * are born as the family blend (D3) over the kingdom's culture
 * bias — or empty when he has no recorded parents (a founder or an
 * arrival: his life starts writing from zero, honestly).
 */
export function instantiateCitizen(
  definition: ModelDefinition,
  seed: CitizenSeedInput
): CitizenModelState {
  const state = createEmptyModelState(seed.citizenId);
  if (seed.motherPriors || seed.fatherPriors || seed.cultureBias) {
    state.priors = blendFamilyPriors(
      seed.motherPriors as CitizenPriors | undefined,
      seed.fatherPriors as CitizenPriors | undefined,
      seed.cultureBias,
      'none',
      seed.birthMonth
    );
  }
  return state;
}

/**
 * Replay: fold a decision log's outcomes into priors from an
 * initial state. This is the determinism heart — the replayed
 * result MUST equal the priors built by applying the same outcomes
 * incrementally as they happened. The log is the single source of
 * truth (Q4): delete every cache, replay the log, get the citizen
 * back. Age stage and learning stat are taken as of replay time —
 * the battery replays under the same stage it simulated under, and
 * the equality it proves is exact for that pairing.
 */
export function replayPriorsFromLog(
  initial: CitizenPriors,
  records: readonly DecisionRecord[],
  citizenId: number,
  ageYears: number,
  intelligence: number
): CitizenPriors {
  let priors = initial;
  const stage =
    ageYears <= MODEL_CONFIG.infantUntilYears
      ? 'infant'
      : ageYears <= MODEL_CONFIG.curiousUntilYears
        ? 'curious'
        : ageYears >= MODEL_CONFIG.elderAgeYears
          ? 'elder'
          : 'adult';
  for (const rec of records) {
    if (rec.citizenId !== citizenId) continue;
    priors = applyOutcomeToPriors(priors, rec.action, rec.outcome, rec.month, stage, intelligence);
  }
  return priors;
}

/** Canonical serialization (sorted keys, integers only) — the
 *  fingerprint input. Two states with the same fingerprint are the
 *  same state for every purpose of this model. */
export function canonicalStateJson(state: CitizenModelState): string {
  const priors: Record<string, { weight: number; evidence: number; lastMonth: number }> = {};
  for (const key of Object.keys(state.priors).sort()) {
    const e = state.priors[key];
    priors[key] = { weight: e.weight, evidence: e.evidence, lastMonth: e.lastMonth };
  }
  const opinions: Record<string, { weight: number; evidence: number; lastMonth: number }> = {};
  for (const key of Object.keys(state.opinions).sort()) {
    const e = state.opinions[Number(key)];
    opinions[key] = { weight: e.weight, evidence: e.evidence, lastMonth: e.lastMonth };
  }
  const knowledge = [...state.knowledge]
    .sort((a, b) => (a.factKey < b.factKey ? -1 : a.factKey > b.factKey ? 1 : 0))
    .map((k) => [k.factKey, k.sourceKind, k.sourceId, k.monthLearned, k.verified]);
  return JSON.stringify({ id: state.citizenId, priors, opinions, knowledge });
}

/** FNV-1a fingerprint of a model state (rng.ts hash — the same
 *  stable hash the offline path derives its seeds from). */
export function fingerprintState(state: CitizenModelState): number {
  return hashSeedString(canonicalStateJson(state));
}

/** Fingerprint of a bare priors map — the benchmark's determinism
 *  and replay-equality checks read this. */
export function fingerprintPriors(priors: CitizenPriors): number {
  const sorted: Record<string, { weight: number; evidence: number; lastMonth: number }> = {};
  for (const key of Object.keys(priors).sort()) {
    const e = priors[key];
    sorted[key] = { weight: e.weight, evidence: e.evidence, lastMonth: e.lastMonth };
  }
  return hashSeedString(JSON.stringify(sorted));
}
