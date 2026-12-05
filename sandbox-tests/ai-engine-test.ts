// Noor Al-Shaab — sandbox/ai-local-model: the LEARNING ENGINE suite.
// Run: bun sandbox-tests/ai-engine-test.ts
//
// Proves the laws the engine exists to enforce:
//  - D1: priors are evidence counters; plasticity hardens with
//    evidence; stale conviction decays, history does not.
//  - Q2 (AI Engineer, B36): below the evidence threshold a prior
//    STRUCTURALLY cannot change the winner (property test over
//    deterministic cases); at/above it, a flip is possible and is
//    reported with its kind and evidence.
//  - Traits are never written: scoring reads them, learning writes
//    only priors.
//  - Growth stages: an infant writes no evidence; a curious child
//    moves faster than an adult at equal intelligence.
//  - D3: family blend is a shrunk beginning, not a destiny.
//  - D5/D6: knowledge trust is earned per source; gossip moves an
//    opinion by at most ±2.
import {
  ageStageFor,
  applyHearsayToPriors,
  applyOpinionExperience,
  applyOpinionHearsay,
  applyOutcome,
  applyOutcomeToPriors,
  blendFamilyPriors,
  createEmptyModelState,
  decayPriors,
  learningStep,
  monthlyFold,
  outcomeTier,
  plasticityStep,
  scoreCandidates,
  sourceTrust,
  staleShedPermilleFor,
  addKnowledge,
  verifyKnowledge,
  whyLineAr,
  type CitizenModelState,
} from '../src/game/localModel/engine';
import { MODEL_CONFIG as CFG } from '../src/game/localModel/config';
import { createSeededRng } from '../src/game/rng';
import type { CandidateInput } from '../src/game/localModel/snapshots';
import type { CitizenPriors } from '../src/game/types';
import {
  outcomeFor,
  wagePressureAt,
  wageViewFor,
} from '../src/game/localModel/simenv';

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

const cand = (contextKey: string, over: Partial<CandidateInput> = {}): CandidateInput => ({
  contextKey,
  need: 0,
  trait: 0,
  mood: 0,
  memory: 0,
  relationship: 0,
  goal: 0,
  ...over,
});

// ── Plasticity: evidence hardens ───────────────────────────────────
{
  check('plasticity: first evidence moves the full base step', plasticityStep(0) === CFG.baseStep);
  check('plasticity: step shrinks as evidence grows',
    plasticityStep(12) < plasticityStep(0) && plasticityStep(48) < plasticityStep(12));
  check('plasticity: never reaches zero (a citizen can always still learn)', plasticityStep(100000) >= 1);
  check('outcome tiers: null outcome is no evidence', outcomeTier(0) === 0);
  check('outcome tiers: sign and magnitude', outcomeTier(3) === 1 && outcomeTier(-9) === -2 && outcomeTier(40) === 3);
}

// ── D1: applying outcomes ──────────────────────────────────────────
{
  let priors: CitizenPriors = {};
  priors = applyOutcomeToPriors(priors, 'venue:bakery', 10, 5, 'adult', 50);
  check('D1: first outcome creates {weight, evidence, lastMonth}',
    priors['venue:bakery'].evidence === 1 && priors['venue:bakery'].lastMonth === 5 && priors['venue:bakery'].weight > 0);
  const w1 = priors['venue:bakery'].weight;
  priors = applyOutcomeToPriors(priors, 'venue:bakery', 10, 6, 'adult', 50);
  check('D1: second identical outcome moves less than the first (hardening)',
    priors['venue:bakery'].weight - w1 < w1 && priors['venue:bakery'].evidence === 2);
  check('D1: input map is never mutated', (() => {
    const before: CitizenPriors = { 'venue:x': { weight: 5, evidence: 1, lastMonth: 0 } };
    applyOutcomeToPriors(before, 'venue:x', 10, 1, 'adult', 50);
    return before['venue:x'].weight === 5;
  })());
  check('D1: a null outcome writes nothing',
    applyOutcomeToPriors(priors, 'venue:bakery', 0, 7, 'adult', 50) === priors);
  check('D1: weight clamps at the limit', (() => {
    let p: CitizenPriors = {};
    for (let i = 0; i < 60; i++) p = applyOutcomeToPriors(p, 'venue:z', 30, i, 'adult', 100);
    return p['venue:z'].weight === CFG.priorWeightLimit;
  })());
  check('D1: hearsay teaches at reduced strength', (() => {
    const direct = applyOutcomeToPriors({}, 'venue:h', 10, 0, 'adult', 50)['venue:h'].weight;
    const heard = applyHearsayToPriors({}, 'venue:h', 10, 0, 'adult', 50)['venue:h'].weight;
    return heard > 0 && heard < direct;
  })());
}

// ── Cycle 4 (B49): density-gated change-point shed ───────────────
// The shed fires ONLY on a tier-2/3 outcome contradicting a MATURE
// prior (pre-outcome evidence >= the Q2 threshold). A young prior
// cannot be stale. Arithmetic pinned by hand here (adult, intel 50
// → factor 1000): plasticityStep(7) = round(144/19) = 8, step(8) =
// round(144/20) = 7; tier multiplies the step.
{
  const mature: CitizenPriors = { 'venue:m': { weight: 40, evidence: 8, lastMonth: 0 } };
  const young: CitizenPriors = { 'venue:m': { weight: 40, evidence: 7, lastMonth: 0 } };
  check('C4: density gate is tied to the Q2 threshold by construction',
    CFG.staleShedMinEvidence === CFG.evidenceFlipThreshold);
  check('C4: a young prior sheds NOTHING on a tier-3 contradiction (step only)',
    applyOutcomeToPriors(young, 'venue:m', -20, 1, 'adult', 50)['venue:m'].weight === 40 - 8 * 3);
  check('C4: a mature prior sheds 25% of |post-step weight| on a tier-3 contradiction',
    applyOutcomeToPriors(mature, 'venue:m', -20, 1, 'adult', 50)['venue:m'].weight === 14);
  check('C4: a mature prior sheds NOTHING on a tier-1 contradiction (noise, not a change point)',
    applyOutcomeToPriors(mature, 'venue:m', -3, 1, 'adult', 50)['venue:m'].weight === 40 - 7);
  check('C4: a mature prior sheds NOTHING on a confirming outcome',
    applyOutcomeToPriors(mature, 'venue:m', 20, 1, 'adult', 50)['venue:m'].weight === 40 + 7 * 3);
  check('C4: the shed never flips a prior by itself (moves toward zero only)', (() => {
    // weight 23, evidence 8, tier -2: step 14 -> 9, shed round(9*.25)=2 -> 7.
    const a = applyOutcomeToPriors({ 'venue:m': { weight: 23, evidence: 8, lastMonth: 0 } }, 'venue:m', -9, 1, 'adult', 50)['venue:m'].weight;
    // weight 2, evidence 8, tier -2: step 14 -> -12 (the STEP flips), shed 3 -> -9: sign kept.
    const b = applyOutcomeToPriors({ 'venue:m': { weight: 2, evidence: 8, lastMonth: 0 } }, 'venue:m', -9, 1, 'adult', 50)['venue:m'].weight;
    return a === 7 && b === -9;
  })());
  check('C4: evidence still counts and lastMonth advances under the shed', (() => {
    const e = applyOutcomeToPriors(mature, 'venue:m', -20, 4, 'adult', 50)['venue:m'];
    return e.evidence === 9 && e.lastMonth === 4;
  })());
  check('C4: input map is never mutated with the shed active', (() => {
    const before: CitizenPriors = { 'venue:m': { weight: 40, evidence: 8, lastMonth: 0 } };
    applyOutcomeToPriors(before, 'venue:m', -20, 1, 'adult', 50);
    return before['venue:m'].weight === 40 && before['venue:m'].evidence === 8;
  })());
}

// ── Cycle 5 (B49): density-proportional change-point shed ──────────
// The gate is unchanged (Cycle 4); only the shed MAGNITUDE ramps
// with conviction density: 250 permille at the gate (evidence 8),
// 500 once deep (evidence >= 20). Arithmetic pinned by hand here
// (adult, intel 50 → factor 1000): plasticityStep(8) = 7,
// plasticityStep(14) = round(144/26) = 6, plasticityStep(20) =
// round(144/32) = 5; tier multiplies the step.
{
  check('C5: shed fraction is 250 at the gate, ramps to 500 when deep, and caps',
    staleShedPermilleFor(8) === 250 &&
    staleShedPermilleFor(14) === 375 &&
    staleShedPermilleFor(20) === 500 &&
    staleShedPermilleFor(100) === 500 &&
    staleShedPermilleFor(0) === 250);
  const deep: CitizenPriors = { 'venue:m': { weight: 40, evidence: 20, lastMonth: 0 } };
  const mid: CitizenPriors = { 'venue:m': { weight: 40, evidence: 14, lastMonth: 0 } };
  const gate: CitizenPriors = { 'venue:m': { weight: 40, evidence: 8, lastMonth: 0 } };
  check('C5: at the gate the shed is Cycle-4 behaviour exactly (25% of |post-step weight|)',
    applyOutcomeToPriors(gate, 'venue:m', -20, 1, 'adult', 50)['venue:m'].weight === 14);
  check('C5: mid-density sheds 375 permille (step 18 -> 22, shed 8 -> 14)',
    applyOutcomeToPriors(mid, 'venue:m', -20, 1, 'adult', 50)['venue:m'].weight === 14);
  check('C5: deep sheds 500 permille (step 15 -> 25, shed 13 -> 12)',
    applyOutcomeToPriors(deep, 'venue:m', -20, 1, 'adult', 50)['venue:m'].weight === 12);
  check('C5: the deep shed never flips a prior by itself (moves toward zero only)', (() => {
    // weight 23, evidence 20, tier -2: step 10 -> 13, shed round(13*.5)=7 -> 6.
    const a = applyOutcomeToPriors({ 'venue:m': { weight: 23, evidence: 20, lastMonth: 0 } }, 'venue:m', -9, 1, 'adult', 50)['venue:m'].weight;
    // weight 2, evidence 20, tier -2: step 10 -> -8 (the STEP flips), shed 4 -> -4: sign kept.
    const b = applyOutcomeToPriors({ 'venue:m': { weight: 2, evidence: 20, lastMonth: 0 } }, 'venue:m', -9, 1, 'adult', 50)['venue:m'].weight;
    return a === 6 && b === -4;
  })());
  check('C5: evidence still counts and lastMonth advances under the ramped shed', (() => {
    const e = applyOutcomeToPriors(deep, 'venue:m', -20, 4, 'adult', 50)['venue:m'];
    return e.evidence === 21 && e.lastMonth === 4;
  })());
  check('C5: input map is never mutated with the ramped shed active', (() => {
    const before: CitizenPriors = { 'venue:m': { weight: 40, evidence: 20, lastMonth: 0 } };
    applyOutcomeToPriors(before, 'venue:m', -20, 1, 'adult', 50);
    return before['venue:m'].weight === 40 && before['venue:m'].evidence === 20;
  })());
}

// ── Growth stages ──────────────────────────────────────────────────
{
  check('stage: ages map to the committee stages',
    ageStageFor(2) === 'infant' && ageStageFor(9) === 'curious' && ageStageFor(30) === 'adult' && ageStageFor(70) === 'elder');
  check('stage: an infant writes NO evidence',
    applyOutcomeToPriors({}, 'venue:a', 20, 0, 'infant', 100)['venue:a'] === undefined &&
    learningStep(0, 'infant', 100) === 0);
  check('stage: a curious child moves faster than an adult at equal intelligence',
    learningStep(0, 'curious', 50) > learningStep(0, 'adult', 50));
  check('stage: higher intelligence learns faster as an adult',
    learningStep(0, 'adult', 90) > learningStep(0, 'adult', 20));
  check('stage: an elder writes slower than an adult',
    learningStep(0, 'elder', 50) < learningStep(0, 'adult', 50));
}

// ── Decay: conviction fades, history does not ──────────────────────
{
  const priors: CitizenPriors = { 'venue:old': { weight: 40, evidence: 9, lastMonth: 0 } };
  const decayed = decayPriors(priors, 20);
  check('decay: a long-untouched prior fades toward 0', decayed['venue:old'].weight < 40 && decayed['venue:old'].weight > 0);
  check('decay: evidence count is untouched by decay', decayed['venue:old'].evidence === 9);
  check('decay: never crosses zero', decayPriors(priors, 10000)['venue:old'].weight === 0);
  check('decay: inside the grace window nothing fades',
    decayPriors(priors, CFG.decayGraceMonths)['venue:old'].weight === 40);
  const state = monthlyFold({ ...createEmptyModelState(1), priors }, 20);
  check('decay: monthlyFold applies decay to the whole state', state.priors['venue:old'].weight === decayed['venue:old'].weight);
}

// ── Q2 umbrella: the structural property ───────────────────────────
{
  // A weak prior (evidence below threshold) on a challenger must
  // NEVER change the winner, however large its weight.
  const stateWith = (priors: CitizenPriors): CitizenModelState => ({ ...createEmptyModelState(7), priors });
  const weak = stateWith({ 'venue:b': { weight: 100, evidence: CFG.evidenceFlipThreshold - 1, lastMonth: 0 } });
  const ev1 = scoreCandidates(weak, [cand('venue:a', { trait: 50 }), cand('venue:b', { trait: 30 })], 7)!;
  check('Q2: a below-threshold prior cannot overrule the trait favourite',
    ev1.chosen.contextKey === 'venue:a' && ev1.flip.flipped === false);
  check('Q2: the weak prior still NUDGES (contribution > 0 but capped below the gap)',
    ev1.ranked.find((r) => r.contextKey === 'venue:b')!.priorContribution > 0 &&
    ev1.ranked.find((r) => r.contextKey === 'venue:b')!.priorContribution <= 19);

  // A weak NEGATIVE prior on the leader must not sink it either.
  const weakNeg = stateWith({ 'venue:a': { weight: -100, evidence: 2, lastMonth: 0 } });
  const ev2 = scoreCandidates(weakNeg, [cand('venue:a', { trait: 50 }), cand('venue:b', { trait: 30 })], 7)!;
  check('Q2: a below-threshold negative prior cannot sink the trait favourite',
    ev2.chosen.contextKey === 'venue:a' && ev2.flip.flipped === false);

  // At the threshold the same weight flips — and the flip is reported.
  const dense = stateWith({ 'venue:b': { weight: 100, evidence: CFG.evidenceFlipThreshold, lastMonth: 0 } });
  const ev3 = scoreCandidates(dense, [cand('venue:a', { trait: 50 }), cand('venue:b', { trait: 30 })], 7)!;
  check('Q2: at the evidence threshold a prior MAY flip a concrete decision',
    ev3.chosen.contextKey === 'venue:b' && ev3.flip.flipped === true && ev3.flip.kind === 'overrule' &&
    ev3.flip.evidence === CFG.evidenceFlipThreshold);

  // Self-demotion: the favourite's own dense negative prior sinks it.
  const denseNeg = stateWith({ 'venue:a': { weight: -100, evidence: 12, lastMonth: 0 } });
  const ev4 = scoreCandidates(denseNeg, [cand('venue:a', { trait: 50 }), cand('venue:b', { trait: 30 })], 7)!;
  check('Q2: a dense negative prior on the favourite demotes it (self-demotion, reported)',
    ev4.chosen.contextKey === 'venue:b' && ev4.flip.kind === 'self-demotion' && ev4.flip.byContextKey === 'venue:a');

  // Property sweep: 400 deterministic pseudo-random cases — a
  // below-threshold prior NEVER changes the winner.
  const rng = createSeededRng(4242);
  let violations = 0;
  for (let i = 0; i < 400; i++) {
    const baseA = Math.floor(rng() * 121) - 60;
    const baseB = Math.floor(rng() * 121) - 60;
    const w = Math.floor(rng() * 201) - 100;
    const ev = Math.floor(rng() * CFG.evidenceFlipThreshold); // strictly below
    const target = rng() < 0.5 ? 'venue:a' : 'venue:b';
    const st = stateWith({ [target]: { weight: w, evidence: ev, lastMonth: 0 } });
    const cands = [cand('venue:a', { trait: baseA }), cand('venue:b', { trait: baseB })];
    const noPrior = scoreCandidates(createEmptyModelState(7), cands, 7)!;
    const withPrior = scoreCandidates(st, cands, 7)!;
    if (noPrior.chosen.contextKey !== withPrior.chosen.contextKey) violations++;
  }
  check('Q2 PROPERTY: 400 cases — a below-threshold prior never changes the winner', violations === 0, `${violations} violations`);

  // The «لماذا؟» line is built from the evaluation's real factors.
  const line = whyLineAr(ev3, 'مخبز الحي');
  check('لماذا: the line names the learned experience when a flip happened',
    line.includes('خبرته المتعلمة') && line.includes('غلبت طبعه'));
  check('decision: top factors are the chosen candidate\u2019s two heaviest real components',
    ev3.topFactors.length === 2 && ev3.topFactors[0].key === 'prior');
}

// ── D3: family blend ───────────────────────────────────────────────
{
  const mother: CitizenPriors = { 'job:baker': { weight: 80, evidence: 20, lastMonth: 30 } };
  const father: CitizenPriors = { 'job:baker': { weight: 40, evidence: 4, lastMonth: 30 }, 'venue:tea': { weight: -20, evidence: 2, lastMonth: 30 } };
  const child = blendFamilyPriors(mother, father, undefined, 'none', 40);
  check('D3: the child starts shrunk toward the parents\u2019 evidence-weighted mean',
    child['job:baker'].weight > 0 && child['job:baker'].weight < 73);
  check('D3: inherited evidence is capped low — a beginning, not a destiny',
    child['job:baker'].evidence <= CFG.familyEvidenceCap);
  check('D3: a one-parent context still passes down', child['venue:tea'].weight < 0);
  check('D3: culture bias alone can seed a faint beginning',
    blendFamilyPriors(undefined, undefined, { 'venue:port': 60 })['venue:port'].weight > 0);
  check('D3: no parents and no culture = an honest empty start',
    Object.keys(blendFamilyPriors(undefined, undefined)).length === 0);
}

// ── D5/D6: knowledge + opinions ────────────────────────────────────
{
  let s = createEmptyModelState(3);
  s = addKnowledge(s, { factKey: 'job:9:baker', sourceKind: 'heard', sourceId: 9, monthLearned: 1, verified: null });
  check('D5: hearsay is recorded with its source named', s.knowledge.length === 1 && s.knowledge[0].sourceId === 9);
  const v1 = verifyKnowledge(s, 'job:9:baker', true);
  s = v1.state;
  check('D5: verification marks the fact and credits the source', v1.held === true && sourceTrust(s, 9) === 1);
  s = addKnowledge(s, { factKey: 'job:9:ill', sourceKind: 'heard', sourceId: 9, monthLearned: 2, verified: null });
  s = verifyKnowledge(s, 'job:9:ill', false).state;
  check('D5: a failed fact costs the source more than a held one earns', sourceTrust(s, 9) === -1);
  const before = s.opinions[9]?.weight ?? 0;
  s = applyOpinionHearsay(s, 9, 50, 3);
  check('D6: gossip moves an opinion by at most ±2', (s.opinions[9].weight - before) === 2);
  s = applyOpinionExperience(s, 9, -30, 4);
  check('D6: direct experience moves the full real delta', s.opinions[9].weight === before + 2 - 30);
}

// ── Whole-state application ────────────────────────────────────────
{
  let s = createEmptyModelState(11);
  s = applyOutcome(s, 'venue:mill', 12, 1, 30, 50);
  check('state: applyOutcome writes through to the citizen\u2019s priors',
    s.priors['venue:mill']?.evidence === 1 && s.citizenId === 11);
  check('state: empty candidate list is no decision', scoreCandidates(s, [], 11) === null);
}

// ── Cycle 1 (B49): gossip weight by the speaker's social skill ──
// (The cycle's other half — trait-scaling the hardening curve's
// evidence — was built, measured on two seeds and REVERTED on its
// numbers; see the charter's Cycle-1 log. Its checks are removed
// with it; the rejection and its numbers live in the log.)
{
  // Gossip weight by the speaker's social skill.
  const heard = (delta: number, skill?: number) =>
    applyOpinionHearsay(createEmptyModelState(5), 9, delta, 1, skill).opinions[9]?.weight ?? 0;
  check('C1: gossip with no speaker skill is Cycle-0 behaviour (the full ±2 cap lands)',
    heard(50) === 2 && heard(-50) === -2);
  check('C1: a weak speaker\u2019s strong rumour lands softened (2 -> 1)',
    heard(2, 0) === 1 && heard(-2, 0) === -1);
  check('C1: a strong speaker\u2019s mild rumour lands in full (1 -> 2)',
    heard(1, 100) === 2 && heard(-1, 100) === -2);
  check('C1: no speaker, however skilled, pushes gossip past the ±2 cap',
    heard(2, 100) === 2 && heard(9, 100) === 2);
  check('C1: a nonzero rumour never lands as zero, even from the weakest speaker',
    heard(1, 0) === 1 && heard(-1, 0) === -1);
}

// ── Cycle 8 (B49): wage-pressure world representation (m4) ──
// The model reads the live labor-market signal into craft
// decisions as a base component. The signal is world truth, not
// a learned conviction: it sits outside the Q2 umbrella, and the
// ONLY wage value that ever enters a decision is the live view
// at that decision's own month (0 unsourced claims by
// construction — proven here, not asserted).
{
  const S = 20261201;
  // The signal lives in [-range, +range] for craft, and is 0 for
  // every other category (venues pay no wage).
  check('C8: wage signal in [-12, +12] for craft across 60 months, 0 elsewhere',
    Array.from({ length: 60 }, (_, i) => i + 1).every(
      (m) => Math.abs(wagePressureAt(S, 'craft', m)) <= CFG.wagePressureRange
    ) &&
      ['food', 'social', 'worship'].every((c) =>
        Array.from({ length: 60 }, (_, i) => i + 1).every((m) => wagePressureAt(S, c, m) === 0)
      ));
  // The 3-month loop: constant inside a loop, and it actually
  // moves across loops (more than one distinct value in 60 months).
  check('C8: the signal is constant inside each 3-month loop',
    [1, 4, 7, 10, 58].every(
      (m) =>
        wagePressureAt(S, 'craft', m) === wagePressureAt(S, 'craft', m + 1) &&
        wagePressureAt(S, 'craft', m) === wagePressureAt(S, 'craft', m + 2)
    ));
  check('C8: the signal actually moves across loops (not a constant)',
    new Set(Array.from({ length: 60 }, (_, i) => wagePressureAt(S, 'craft', i + 1))).size > 1);
  // Representational truth: the live view EQUALS the
  // environment's own signal at every month — 0 unsourced claims.
  check('C8: live view == environment signal at every month 1..60 (0 unsourced claims)',
    Array.from({ length: 60 }, (_, i) => i + 1).every(
      (m) => wageViewFor(S, m).craft === wagePressureAt(S, 'craft', m)
    ));
  // The wage term in outcomes is exactly the signal: same cell,
  // same noise, plus the pressure — nothing else.
  check('C8: craft outcome with the wage dimension = same outcome + the live signal',
    [7, 20, 44].every((m) =>
      ['trade:carpentry', 'trade:smithy', 'trade:weaving'].every(
        (k) =>
          outcomeFor(S, 3, k, m, 0, true) - outcomeFor(S, 3, k, m, 0, false) ===
          wagePressureAt(S, 'craft', m)
      )
    ));
  check('C8: non-craft outcomes are untouched by the wage dimension',
    [7, 20, 44].every((m) =>
      ['venue:bakery', 'venue:mosque', 'venue:cafe'].every(
        (k) => outcomeFor(S, 3, k, m, 0, true) === outcomeFor(S, 3, k, m, 0, false)
      )
    ));
  // Scoring: the wage enters the base 1:1, exactly, as a named
  // component the «لماذا؟» line can cite truthfully.
  const base = (wage: number | undefined) => {
    const s = createEmptyModelState(11);
    const ev = scoreCandidates(
      s,
      [cand('trade:smithy', { wage }), cand('venue:bakery', {})],
      11
    );
    return ev?.ranked.find((r) => r.contextKey === 'trade:smithy');
  };
  check('C8: a live wage of +10 raises the craft base score by exactly 10',
    (() => {
      const withWage = base(10);
      const without = base(undefined);
      return (
        !!withWage &&
        !!without &&
        withWage.baseScore - without.baseScore === 10 &&
        withWage.components.some((c) => c.key === 'wage' && c.weight === 10)
      );
    })());
  check('C8: absent wage == Cycle-5 behaviour bit-for-bit (same choice, same scores)',
    (() => {
      const s = createEmptyModelState(11);
      const a = scoreCandidates(s, [cand('trade:smithy'), cand('venue:bakery')], 11);
      const b = scoreCandidates(
        s,
        [cand('trade:smithy', { wage: 0 }), cand('venue:bakery', { wage: 0 })],
        11
      );
      return (
        !!a &&
        !!b &&
        a.chosen.contextKey === b.chosen.contextKey &&
        a.ranked.every((r, i) => r.totalScore === b.ranked[i].totalScore)
      );
    })());
  // Q2 is untouched: a below-threshold prior still cannot flip a
  // winner even when the leader's base carries a live wage.
  check('C8: the Q2 umbrella still holds with a live wage in the base',
    (() => {
      const s = createEmptyModelState(11);
      // Leader A: base 30 (wage +10 on top of trait 20).
      // Challenger B: base 20, weak prior weight +50, evidence 3.
      s.priors['venue:bakery'] = { weight: 50, evidence: 3, lastMonth: 1 };
      const ev = scoreCandidates(
        s,
        [
          cand('trade:smithy', { trait: 20, wage: 10 }),
          cand('venue:bakery', { trait: 20 }),
        ],
        11
      );
      // B's weak prior is capped at 30-20-1 = 9 -> total 29 < 30.
      return !!ev && ev.chosen.contextKey === 'trade:smithy' && !ev.flip.flipped;
    })());
  // The why-line can cite the wage — and only from a real factor.
  check('C8: the «لماذا؟» line cites ضغط الأجور when the wage is a top factor',
    (() => {
      const s = createEmptyModelState(11);
      const ev = scoreCandidates(
        s,
        [cand('trade:smithy', { wage: 12 }), cand('venue:bakery', {})],
        11
      );
      return !!ev && whyLineAr(ev, 'ورشة الحدادة').includes('ضغط الأجور');
    })());
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
