// Noor Al-Shaab — AI local-model acceptance benchmark (SPEC-SIM)
// Run: bun sandbox-tests/ai-benchmark-test.ts
//
// The proving ground's verdict (missions 7+4): on ONE seed, ONE
// population and ONE shared environment table, does the learner
// actually beat the citizen who only follows his traits, and the
// one who chooses at random? Plus the determinism/replay proofs
// and the performance budget. Real numbers are printed either
// way — a metric the learner loses is reported, not hidden.
import { hashSeedString } from '../src/game/rng';
import { fingerprintPriors, replayPriorsFromLog } from '../src/game/localModel/distribution';
import {
  SIM_CONTEXTS,
  contextQuality,
  contextQualityAt,
  createPopulation,
  outcomeFor,
  runSimulation,
  traitAffinity,
  wagePressureAt,
  wageViewFor,
  type SimulationResult,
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
const fmt = (n: number) => n.toFixed(3);

const SEED = 20261201;
const POP = 120;
const MONTHS = 60;

// ---------- 0. Environment sanity ----------
{
  check('env: 12 contexts', SIM_CONTEXTS.length === 12, `got ${SIM_CONTEXTS.length}`);
  const cats = new Map<string, number>();
  for (const c of SIM_CONTEXTS) cats.set(c.category, (cats.get(c.category) ?? 0) + 1);
  check(
    'env: 4 categories x 3 contexts',
    cats.size === 4 && [...cats.values()].every((n) => n === 3),
    [...cats.entries()].map(([k, v]) => `${k}:${v}`).join(',')
  );
  const pop = createPopulation(SEED, POP);
  const pop2 = createPopulation(SEED, POP);
  check(
    'env: population deterministic',
    JSON.stringify(pop.map((c) => [c.traitSteps, c.intelligence, c.goalCategory])) ===
      JSON.stringify(pop2.map((c) => [c.traitSteps, c.intelligence, c.goalCategory]))
  );
  check(
    'env: affinity within [-60,60], quality within [-30,30]',
    pop.every((c) => SIM_CONTEXTS.every((x) => Math.abs(traitAffinity(c, x.key)) <= 60)) &&
      SIM_CONTEXTS.every((x) => Math.abs(contextQuality(SEED, x.key)) <= 30)
  );
  check(
    'env: outcome table is paired (same cell, same value)',
    outcomeFor(SEED, 7, 'venue:bakery', 20) === outcomeFor(SEED, 7, 'venue:bakery', 20)
  );
  // The trap check: affinity must NOT be a monotone copy of quality.
  // Mean affinity per context (over the population) vs true quality:
  // if taste perfectly tracked truth there would be nothing to learn.
  const meanAff = SIM_CONTEXTS.map((x) => ({
    key: x.key,
    q: contextQuality(SEED, x.key),
    a: pop.reduce((s, c) => s + traitAffinity(c, x.key), 0) / pop.length,
  }));
  const byAff = [...meanAff].sort((x, y) => x.a - y.a).map((x) => x.key);
  const byQual = [...meanAff].sort((x, y) => x.q - y.q).map((x) => x.key);
  check(
    'env: affinity ranking != quality ranking (traps exist)',
    byAff.join() !== byQual.join(),
    `aff=${byAff.join()} qual=${byQual.join()}`
  );
  console.log(
    '  context truth table: ' +
      meanAff.map((x) => `${x.key}=q${x.q}/aff${x.a.toFixed(1)}`).join('  ')
  );
}

// ---------- 1. Headline: learner vs trait vs random ----------
const learner = runSimulation({ seed: SEED, citizenCount: POP, months: MONTHS, mode: 'learner' });
const trait = runSimulation({ seed: SEED, citizenCount: POP, months: MONTHS, mode: 'trait' });
const random = runSimulation({ seed: SEED, citizenCount: POP, months: MONTHS, mode: 'random' });
console.log(
  `\nHEADLINE (seed ${SEED}, ${POP} citizens, ${MONTHS} months, mean outcome months 13..${MONTHS}):`
);
console.log(`  learner = ${fmt(learner.meanOutcome)}`);
console.log(`  trait   = ${fmt(trait.meanOutcome)}`);
console.log(`  random  = ${fmt(random.meanOutcome)}`);
console.log(
  `  margins: learner-trait = ${fmt(learner.meanOutcome - trait.meanOutcome)}, learner-random = ${fmt(learner.meanOutcome - random.meanOutcome)}`
);
check(
  'headline: learner beats trait',
  learner.meanOutcome > trait.meanOutcome,
  `${fmt(learner.meanOutcome)} vs ${fmt(trait.meanOutcome)}`
);
check(
  'headline: learner beats random',
  learner.meanOutcome > random.meanOutcome,
  `${fmt(learner.meanOutcome)} vs ${fmt(random.meanOutcome)}`
);
check(
  'headline: all modes made the same number of decisions (paired)',
  learner.decisionsCount === trait.decisionsCount &&
    trait.decisionsCount === random.decisionsCount &&
    learner.decisionsCount === POP * MONTHS,
  `${learner.decisionsCount}/${trait.decisionsCount}/${random.decisionsCount}`
);

// ---------- 2. Quartiles by the learner's total evidence ----------
{
  const traitById = new Map(trait.perCitizen.map((p) => [p.id, p.meanOutcome]));
  const paired = learner.perCitizen
    .map((p) => ({
      id: p.id,
      evidence: p.totalEvidence,
      margin: p.meanOutcome - (traitById.get(p.id) ?? 0),
    }))
    .sort((a, b) => a.evidence - b.evidence || a.id - b.id);
  const qSize = Math.floor(paired.length / 4);
  console.log('\nQUARTILES (paired learner-trait margin, by learner totalEvidence):');
  const qMargins: number[] = [];
  for (let q = 0; q < 4; q++) {
    const slice = paired.slice(q * qSize, q === 3 ? paired.length : (q + 1) * qSize);
    const margin = slice.reduce((s, p) => s + p.margin, 0) / slice.length;
    const ev = `${slice[0].evidence}..${slice[slice.length - 1].evidence}`;
    qMargins.push(margin);
    console.log(`  Q${q + 1} (evidence ${ev}, n=${slice.length}): margin = ${fmt(margin)}`);
  }
  check(
    'quartiles: segmentation covers the whole population',
    qMargins.length === 4 && qMargins.every((m) => Number.isFinite(m))
  );
  console.log(
    `  quartile trend Q4-Q1 = ${fmt(qMargins[3] - qMargins[0])} (printed, not asserted — the lead reads the shape)`
  );
}

// ---------- 3. Held-out transfer ----------
{
  const heldOutKeys = ['venue:bakery', 'trade:smithy', 'venue:mosque'];
  const base = {
    seed: SEED,
    citizenCount: POP,
    months: MONTHS,
    heldOutKeys,
    heldOutUntilMonth: 36,
  };
  const transferRun = runSimulation({ ...base, mode: 'learner', transfer: true });
  const noTransferRun = runSimulation({ ...base, mode: 'learner', transfer: false });
  const traitRun = runSimulation({ ...base, mode: 'trait' });
  console.log(
    `\nHELD-OUT (${heldOutKeys.join(', ')} withheld until month 36; mean on held-out decisions, months 37..${MONTHS}):`
  );
  console.log(`  transfer learner    = ${fmt(transferRun.heldOutMeanOutcome)}`);
  console.log(`  no-transfer learner = ${fmt(noTransferRun.heldOutMeanOutcome)}`);
  console.log(`  trait               = ${fmt(traitRun.heldOutMeanOutcome)}`);
  check(
    'held-out: all three modes actually visited held-out contexts after month 36',
    [transferRun, noTransferRun, traitRun].every(
      (r) => r.records.some((rec) => rec.month > 36 && heldOutKeys.includes(rec.action))
    )
  );
  console.log(
    `  transfer margin over no-transfer = ${fmt(transferRun.heldOutMeanOutcome - noTransferRun.heldOutMeanOutcome)} (printed, not asserted)`
  );
}

// ---------- 4. Determinism + replay ----------
{
  const again = runSimulation({ seed: SEED, citizenCount: POP, months: MONTHS, mode: 'learner' });
  const combined = (states: typeof learner.finalStates) =>
    hashSeedString(states.map((s) => fingerprintPriors(s.priors)).join(','));
  check(
    'determinism: two learner runs -> identical combined priors fingerprint',
    combined(learner.finalStates) === combined(again.finalStates),
    `${combined(learner.finalStates)} vs ${combined(again.finalStates)}`
  );

  const noDecay = runSimulation({
    seed: SEED,
    citizenCount: POP,
    months: MONTHS,
    mode: 'learner',
    monthlyDecay: false,
  });
  const pop = createPopulation(SEED, POP);
  for (const id of [0, 1, 2]) {
    const replayed = replayPriorsFromLog({}, noDecay.records, id, 30, pop[id].intelligence);
    check(
      `replay: citizen ${id} priors from log == simulated priors (no decay)`,
      fingerprintPriors(replayed) === fingerprintPriors(noDecay.finalStates[id].priors),
      `${fingerprintPriors(replayed)} vs ${fingerprintPriors(noDecay.finalStates[id].priors)}`
    );
  }
}

// ---------- 5. Performance ----------
{
  for (const count of [200, 1000]) {
    const t0 = performance.now();
    const run = runSimulation({ seed: SEED, citizenCount: count, months: MONTHS, mode: 'learner' });
    const ms = performance.now() - t0;
    const usPerDecision = (ms * 1000) / run.decisionsCount;
    console.log(
      `\nPERF ${count} citizens x ${MONTHS} months: ${ms.toFixed(1)} ms total, ${usPerDecision.toFixed(2)} µs per citizen-decision (${run.decisionsCount} decisions)`
    );
    check(`perf: ${count} citizens under 200 µs/decision`, usPerDecision < 200, `${usPerDecision.toFixed(2)} µs`);
  }
}

// ---------- 6. Drifting battery (Cycle 2, B49) ----------
// The world the model will actually serve MOVES (prices daily,
// seasons turn — Chain Step 3 closed with a living bourse), so the
// battery grows a drifting environment: context truth is re-drawn
// every DRIFT_EPOCH months. Cycle 2's hypothesis (asymmetric
// plasticity for above-neutral intelligence) was measured against
// this battery and REVERTED on its numbers (see the charter: the
// static margin fell on both seeds while the drifting gain was
// ~nil on seed 1). What STAYS is the instrument: the drifting
// battery now measures the model's robustness to a moving world
// every run. Honest caveat: a full re-draw each epoch is a STRESS
// test — harsher than the real game's gradual price movement — so
// the drift margins below read as robustness bounds, not as
// expected live performance. A gradual-drift variant is a future
// battery refinement.
const DRIFT_EPOCH = 20;
{
  check(
    'drift: epoch-0 table == static table (continuity)',
    SIM_CONTEXTS.every((x) =>
      [1, 5, 20].every((m) => contextQualityAt(SEED, x.key, m, DRIFT_EPOCH) === contextQuality(SEED, x.key))
    )
  );
  check(
    'drift: the truth actually moves across epochs',
    SIM_CONTEXTS.some((x) => contextQualityAt(SEED, x.key, 25, DRIFT_EPOCH) !== contextQuality(SEED, x.key)) &&
      SIM_CONTEXTS.some(
        (x) => contextQualityAt(SEED, x.key, 45, DRIFT_EPOCH) !== contextQualityAt(SEED, x.key, 25, DRIFT_EPOCH)
      )
  );
  check(
    'drift: quality stays in [-30,30] in every epoch',
    SIM_CONTEXTS.every((x) =>
      [1, 21, 41, 60].every((m) => Math.abs(contextQualityAt(SEED, x.key, m, DRIFT_EPOCH)) <= 30)
    )
  );

  // Intelligence-quartile helper: paired learner-trait margins by
  // the citizen's own intelligence (the philosopher's lens).
  const intelQuartiles = (learnerRun: SimulationResult, traitRun: SimulationResult, seed: number) => {
    const pop = createPopulation(seed, POP);
    const intelById = new Map(pop.map((c) => [c.id, c.intelligence]));
    const traitById = new Map(traitRun.perCitizen.map((p) => [p.id, p.meanOutcome]));
    const paired = learnerRun.perCitizen
      .map((p) => ({
        id: p.id,
        intel: intelById.get(p.id) ?? 50,
        margin: p.meanOutcome - (traitById.get(p.id) ?? 0),
      }))
      .sort((a, b) => a.intel - b.intel || a.id - b.id);
    const qSize = Math.floor(paired.length / 4);
    const out: { range: string; margin: number }[] = [];
    for (let q = 0; q < 4; q++) {
      const slice = paired.slice(q * qSize, q === 3 ? paired.length : (q + 1) * qSize);
      out.push({
        range: `${slice[0].intel}..${slice[slice.length - 1].intel}`,
        margin: slice.reduce((s, p) => s + p.margin, 0) / slice.length,
      });
    }
    return out;
  };

  for (const s of [SEED, 20261202]) {
    const driftBase = { seed: s, citizenCount: POP, months: MONTHS, driftEpochMonths: DRIFT_EPOCH };
    const traitD = runSimulation({ ...driftBase, mode: 'trait' });
    const learnD = runSimulation({ ...driftBase, mode: 'learner' });
    const randomD = runSimulation({ ...driftBase, mode: 'random' });
    const qD = intelQuartiles(learnD, traitD, s);

    console.log(`\nDRIFT (seed ${s}, epoch ${DRIFT_EPOCH}mo, mean outcome months 13..${MONTHS}):`);
    console.log(
      `  drift: learner = ${fmt(learnD.meanOutcome)} · trait = ${fmt(traitD.meanOutcome)} · random = ${fmt(randomD.meanOutcome)}`
    );
    console.log(`  drift margin (learner-trait) = ${fmt(learnD.meanOutcome - traitD.meanOutcome)}`);
    console.log(
      `  drift intelligence quartiles (margin): ` +
        qD.map((q, i) => `Q${i + 1}(${q.range}) ${fmt(q.margin)}`).join(' · ')
    );

    check(`drift seed ${s}: learner beats trait`, learnD.meanOutcome > traitD.meanOutcome);
    check(`drift seed ${s}: determinism — two learner runs, identical priors fingerprint`, (() => {
      const again = runSimulation({ ...driftBase, mode: 'learner' });
      const fp = (states: SimulationResult['finalStates']) =>
        hashSeedString(states.map((st) => fingerprintPriors(st.priors)).join(','));
      return fp(learnD.finalStates) === fp(again.finalStates);
    })());
  }

  // Perf on the drifting path (one extra hash per outcome).
  {
    const t0 = performance.now();
    const run = runSimulation({
      seed: SEED,
      citizenCount: 1000,
      months: MONTHS,
      mode: 'learner',
      driftEpochMonths: DRIFT_EPOCH,
    });
    const usPerDecision = ((performance.now() - t0) * 1000) / run.decisionsCount;
    console.log(`\nPERF drift 1000 citizens x ${MONTHS} months: ${usPerDecision.toFixed(2)} µs per citizen-decision`);
    check('perf: drifting run under 200 µs/decision @1000', usPerDecision < 200, `${usPerDecision.toFixed(2)} µs`);
  }
}

// ---------- 7. Wage-pressure representation (Cycle 8, B49) ----------
// m4 is live on main (381b369): a monthly labor-market signal on a
// 3-month loop. Until this cycle the signal was HIDDEN state for the
// learner — inferable only from outcomes (a POMDP: Sutton & Barto's
// state must contain everything relevant; Kaelbling et al. 1998;
// Singh, Jaakkola & Jordan 1994). This arm makes it OBSERVED: the
// learner reads the live signal into craft decisions, 1:1. The
// verdict is paired, same world, same seed: view-learner vs the
// SAME learner without the view. Quality is static here (drift 0)
// so the wage dimension is isolated; a drift+wage combined arm is
// printed as robustness info, not a verdict leg.
{
  // Representational truth first: the live view the model reads
  // IS the environment's own signal at the same month — 0
  // unsourced wage claims, by construction, proven per month.
  for (const s of [SEED, 20261202]) {
    check(
      `wage truth seed ${s}: live view == environment signal, months 1..60 (0 unsourced claims)`,
      Array.from({ length: MONTHS }, (_, i) => i + 1).every(
        (m) => wageViewFor(s, m).craft === wagePressureAt(s, 'craft', m)
      )
    );
  }
  check(
    'wage truth: the signal moves (distinct loop values across 60 months)',
    new Set(Array.from({ length: MONTHS }, (_, i) => wagePressureAt(SEED, 'craft', i + 1))).size > 1
  );

  const intelQuartilesView = (viewRun: SimulationResult, baseRun: SimulationResult, seed: number) => {
    const pop = createPopulation(seed, POP);
    const intelById = new Map(pop.map((c) => [c.id, c.intelligence]));
    const baseById = new Map(baseRun.perCitizen.map((p) => [p.id, p.meanOutcome]));
    const paired = viewRun.perCitizen
      .map((p) => ({
        id: p.id,
        intel: intelById.get(p.id) ?? 50,
        margin: p.meanOutcome - (baseById.get(p.id) ?? 0),
      }))
      .sort((a, b) => a.intel - b.intel || a.id - b.id);
    const qSize = Math.floor(paired.length / 4);
    const out: { range: string; margin: number }[] = [];
    for (let q = 0; q < 4; q++) {
      const slice = paired.slice(q * qSize, q === 3 ? paired.length : (q + 1) * qSize);
      out.push({
        range: `${slice[0].intel}..${slice[slice.length - 1].intel}`,
        margin: slice.reduce((s, p) => s + p.margin, 0) / slice.length,
      });
    }
    return out;
  };

  for (const s of [SEED, 20261202]) {
    const wageBase = { seed: s, citizenCount: POP, months: MONTHS, wagePressure: true };
    const traitW = runSimulation({ ...wageBase, mode: 'trait' });
    const learnW = runSimulation({ ...wageBase, mode: 'learner' });
    const viewW = runSimulation({ ...wageBase, mode: 'learner', wageView: true });
    const qW = intelQuartilesView(viewW, learnW, s);

    console.log(`\nWAGE (seed ${s}, 3-month loop, static quality, mean outcome months 13..${MONTHS}):`);
    console.log(
      `  wage: view-learner = ${fmt(viewW.meanOutcome)} · baseline learner = ${fmt(learnW.meanOutcome)} · trait = ${fmt(traitW.meanOutcome)}`
    );
    console.log(`  wage margin (view - baseline learner) = ${fmt(viewW.meanOutcome - learnW.meanOutcome)}`);
    console.log(
      `  wage intelligence quartiles (view - baseline): ` +
        qW.map((q, i) => `Q${i + 1}(${q.range}) ${fmt(q.margin)}`).join(' · ')
    );

    check(`wage seed ${s}: view-learner beats baseline learner`, viewW.meanOutcome > learnW.meanOutcome);
    check(`wage seed ${s}: view-learner beats trait`, viewW.meanOutcome > traitW.meanOutcome);
    check(`wage seed ${s}: determinism — two view runs, identical priors fingerprint`, (() => {
      const again = runSimulation({ ...wageBase, mode: 'learner', wageView: true });
      const fp = (states: SimulationResult['finalStates']) =>
        hashSeedString(states.map((st) => fingerprintPriors(st.priors)).join(','));
      return fp(viewW.finalStates) === fp(again.finalStates);
    })());

    // Combined movement (robustness info, not a verdict leg): the
    // wage loop on top of the 20-month quality drift.
    const driftWageBase = { ...wageBase, driftEpochMonths: DRIFT_EPOCH };
    const learnDW = runSimulation({ ...driftWageBase, mode: 'learner' });
    const viewDW = runSimulation({ ...driftWageBase, mode: 'learner', wageView: true });
    console.log(
      `  wage+drift: view-learner = ${fmt(viewDW.meanOutcome)} · baseline learner = ${fmt(learnDW.meanOutcome)} ` +
        `(view - baseline = ${fmt(viewDW.meanOutcome - learnDW.meanOutcome)}, printed, not asserted)`
    );
  }

  // Perf on the wage path (one extra hash per craft outcome + one
  // live view read per learner decision).
  {
    const t0 = performance.now();
    const run = runSimulation({
      seed: SEED,
      citizenCount: 1000,
      months: MONTHS,
      mode: 'learner',
      wagePressure: true,
      wageView: true,
    });
    const usPerDecision = ((performance.now() - t0) * 1000) / run.decisionsCount;
    console.log(`\nPERF wage 1000 citizens x ${MONTHS} months: ${usPerDecision.toFixed(2)} µs per citizen-decision`);
    check('perf: wage run under 200 µs/decision @1000', usPerDecision < 200, `${usPerDecision.toFixed(2)} µs`);
  }
}

console.log(`\n==== AI BENCHMARK RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
