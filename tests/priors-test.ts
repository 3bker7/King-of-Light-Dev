// Noor Al-Shaab — Chain Step 3 harness: the STEP-5 HOOKS
// (Citizen-Intelligence Committee §4 demands on this step).
// Run: bun tests/priors-test.ts
//
// Proves the six hooks exist, behave, and are fenced:
//  1. decision log — single write point, FIFO cap, sanitized; the
//     monthly processor threads it and appends mood-pull records.
//  2. priors interface — the ONLY read/write path for Citizen.priors
//     (fs-scan), evidence = confidence, weights clamped.
//  3. culture vector storage + hydrate sanitizer — descriptive only:
//     NO decision system reads it (fs-scan over decisions/spending).
//  4. learning determinism — no Math.random in priors.ts (fs-scan);
//     identical inputs give identical outputs.
//  5. calibration — learning disabled makes evidence application a
//     no-op (learner x random comparison seam).
//  6. cache-rebuild gate — the culture vector rebuilds EXACTLY from
//     its evidence ledger alone, even after checkpoint folding.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  createFreshGameState,
  hydrateGameState,
} from '../repo/src/game/gameState';
import {
  appendDecisionLog,
  applyPriorEvidence,
  createEmptyCultureLedger,
  cultureValue,
  getPrior,
  isLearningEnabled,
  priorWeight,
  rebuildCultureFromEvidence,
  recordCultureEvidence,
  sanitizeCultureOnHydrate,
  sanitizeDecisionLogOnHydrate,
  sanitizePriorsOnHydrate,
  setLearningEnabled,
  DECISION_LOG_CAP,
  CULTURE_LEDGER_CAP,
} from '../repo/src/game/priors';
import { runMonthlyProcessor } from '../repo/src/game/monthlyProcessor';
import { serializeGameState } from '../repo/src/game/save';
import type { Citizen, CultureVector, DecisionRecord } from '../repo/src/game/types';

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

// ── Hook 2: the priors interface ────────────────────────────────────
{
  const c1 = applyPriorEvidence(baseCitizen, 'market:fish', 30, 10);
  check('H2: evidence creates a prior (weight 30, evidence 1)',
    getPrior(c1, 'market:fish')?.weight === 30 &&
    getPrior(c1, 'market:fish')?.evidence === 1 &&
    getPrior(c1, 'market:fish')?.lastMonth === 10);
  check('H2: the original citizen is untouched (immutable write)',
    baseCitizen.priors === undefined);
  const c2 = applyPriorEvidence(c1, 'market:fish', 25, 11);
  check('H2: evidence accumulates — weight adds, evidence counts',
    getPrior(c2, 'market:fish')?.weight === 55 &&
    getPrior(c2, 'market:fish')?.evidence === 2);
  const c3 = applyPriorEvidence(c2, 'market:fish', 90, 12);
  check('H2: weight clamps at +100', getPrior(c3, 'market:fish')?.weight === 100);
  // One evidence unit moves the weight by at most 100 (delta clamp):
  // 100 - 100 = 0, then another full unit reaches the -100 floor.
  const c4a = applyPriorEvidence(c3, 'market:fish', -250, 13);
  check('H2: one evidence unit moves at most 100 (delta clamp)',
    getPrior(c4a, 'market:fish')?.weight === 0);
  const c4 = applyPriorEvidence(c4a, 'market:fish', -250, 14);
  check('H2: weight clamps at -100', getPrior(c4, 'market:fish')?.weight === -100);
  check('H2: priorWeight of an unknown context is 0',
    priorWeight(c4, 'never:seen') === 0 && getPrior(c4, 'never:seen') === null);
  let capped: Citizen = baseCitizen;
  for (let i = 0; i < 30; i++) {
    capped = applyPriorEvidence(capped, `ctx:${i}`, 5, 1);
  }
  check('H2: context map is capped (24) — new contexts cannot evict learned ones',
    Object.keys(capped.priors ?? {}).length === 24 &&
    priorWeight(capped, 'ctx:29') === 0 && priorWeight(capped, 'ctx:0') === 5);
  const dirty = sanitizePriorsOnHydrate({
    'a:b': { weight: 9999, evidence: -3, lastMonth: -1 },
    'c:d': { weight: 12.7, evidence: 4, lastMonth: 9 },
    'e:f': 'junk',
  });
  check('H2: hydrate sanitizer clamps and drops junk',
    dirty?.['a:b']?.weight === 100 && dirty?.['a:b']?.evidence === 0 &&
    dirty?.['c:d']?.weight === 12 && dirty?.['e:f'] === undefined);
}

// ── Hook 5: calibration — disabled learning is a true no-op ────────
{
  setLearningEnabled(false);
  check('H5: switch reports disabled', isLearningEnabled() === false);
  const same = applyPriorEvidence(baseCitizen, 'x', 50, 1);
  check('H5: prior evidence application is a no-op when disabled', same === baseCitizen);
  const vec: CultureVector = {};
  const ledger = createEmptyCultureLedger();
  const out = recordCultureEvidence(vec, ledger, 'thrift', 40, 3);
  check('H5: culture evidence recording is a no-op when disabled',
    out.vector === vec && out.ledger === ledger && cultureValue(out.vector, 'thrift') === 0);
  setLearningEnabled(true);
  check('H5: switch re-enables', isLearningEnabled() === true);
}

// ── Hooks 3+6: culture vector, ledger, rebuild gate ────────────────
{
  let vector: CultureVector = {};
  let ledger = createEmptyCultureLedger();
  for (let i = 0; i < 5; i++) {
    const out = recordCultureEvidence(vector, ledger, 'thrift', 20, i);
    vector = out.vector; ledger = out.ledger;
  }
  check('H3: derived value = sum/evidence (20 after 5 x +20)',
    cultureValue(vector, 'thrift') === 20 && vector['thrift'].evidence === 5);
  const rebuilt = rebuildCultureFromEvidence(ledger);
  check('H6: rebuild from the ledger alone reproduces the vector exactly',
    JSON.stringify(rebuilt) === JSON.stringify(vector));
  // Push past the ledger cap: folding must keep the identity exact.
  for (let i = 0; i < CULTURE_LEDGER_CAP + 50; i++) {
    const out = recordCultureEvidence(vector, ledger, 'craft_pride', i % 7 - 3, 10 + i);
    vector = out.vector; ledger = out.ledger;
  }
  check('H6: ledger folds into its checkpoint past the cap',
    ledger.entries.length === CULTURE_LEDGER_CAP &&
    Object.keys(ledger.checkpoint).length > 0);
  const rebuilt2 = rebuildCultureFromEvidence(ledger);
  check('H6: rebuild STILL exact after folding',
    JSON.stringify(rebuilt2) === JSON.stringify(vector),
    `dims ${Object.keys(vector).length}`);
  const forged = sanitizeCultureOnHydrate(
    { thrift: { sum: 999999, evidence: 1 } },
    ledger
  );
  check('H3: at hydrate the LEDGER wins over a forged stored vector',
    JSON.stringify(forged.vector) === JSON.stringify(vector));
  const empty = sanitizeCultureOnHydrate(undefined, undefined);
  check('H3: absent culture hydrates to empty, never invented',
    Object.keys(empty.vector).length === 0 && empty.ledger.entries.length === 0);
}

// ── Hook 1: the decision log ────────────────────────────────────────
{
  const rec = (id: number): DecisionRecord => ({
    citizenId: id, month: 7, action: 'mood_opinion',
    factors: [{ key: 'mood', weight: -50 }], outcome: -3,
  });
  let log = appendDecisionLog([], rec(1));
  log = appendDecisionLog(log, [rec(2), rec(3)]);
  check('H1: appends through the single write point, order preserved',
    log.length === 3 && log[0].citizenId === 1 && log[2].citizenId === 3);
  const big: DecisionRecord[] = [];
  for (let i = 0; i < DECISION_LOG_CAP + 25; i++) big.push(rec(i));
  const capped = appendDecisionLog([], big);
  check('H1: FIFO cap holds at 600, oldest fall off',
    capped.length === DECISION_LOG_CAP && capped[0].citizenId === 25);
  const cleaned = sanitizeDecisionLogOnHydrate([
    rec(9),
    { citizenId: 'x', action: 'mood_opinion', factors: [], outcome: 0 },
    { citizenId: 10, action: '', factors: [], outcome: 0 },
    null,
  ]);
  check('H1: hydrate sanitizer drops malformed records',
    cleaned.length === 1 && cleaned[0].citizenId === 9);
}

// ── Hook 4: determinism (same inputs -> identical outputs) ─────────
{
  const run = () => {
    let c: Citizen = baseCitizen;
    c = applyPriorEvidence(c, 'a', 10, 1);
    c = applyPriorEvidence(c, 'b', -5, 2);
    c = applyPriorEvidence(c, 'a', 3, 3);
    let v: CultureVector = {};
    let l = createEmptyCultureLedger();
    for (let i = 0; i < 10; i++) {
      const o = recordCultureEvidence(v, l, 'x', i - 5, i);
      v = o.vector; l = o.ledger;
    }
    return JSON.stringify({ p: c.priors, v, l });
  };
  check('H4: identical evidence sequences give identical state', run() === run());
}

// ── fs-scan gates ───────────────────────────────────────────────────
{
  const gameDir = join(process.cwd(), 'repo', 'src', 'game');
  const files = readdirSync(gameDir).filter((f) => f.endsWith('.ts'));
  const read = (f: string) => readFileSync(join(gameDir, f), 'utf8');

  const priorsTouchers = files.filter((f) => read(f).includes('.priors'));
  check('GATE: .priors is touched only by priors.ts, citizens.ts, types.ts',
    priorsTouchers.every((f) => ['priors.ts', 'citizens.ts', 'types.ts'].includes(f)),
    priorsTouchers.join(','));

  const cultureReaders = files.filter((f) => read(f).includes('cultureVector'));
  check('GATE: cultureVector appears only in plumbing (types/priors/gameState/save/monthlyProcessor)',
    cultureReaders.every((f) =>
      ['types.ts', 'priors.ts', 'gameState.ts', 'save.ts', 'monthlyProcessor.ts'].includes(f)),
    cultureReaders.join(','));
  check('GATE: decision systems never read the culture vector',
    !read('decisions.ts').includes('culture') && !read('spending.ts').includes('culture'));

  check('GATE: priors.ts contains no Math.random (learning determinism)',
    !read('priors.ts').includes('Math.random'));

  // Call sites only (documentation mentions in spending/types name
  // the write point in prose; the gate scans for the call syntax).
  const logWriters = files.filter((f) => read(f).includes('appendDecisionLog('));
  check('GATE: appendDecisionLog is CALLED only by priors.ts + monthlyProcessor.ts',
    logWriters.every((f) => ['priors.ts', 'monthlyProcessor.ts'].includes(f)),
    logWriters.join(','));
}

// ── Threading: genesis, round-trip, monthly echo ───────────────────
{
  check('T1: fresh state carries the hook fields',
    Array.isArray(fresh.decisionLog) && fresh.decisionLog.length === 0 &&
    Object.keys(fresh.cultureVector).length === 0 &&
    fresh.cultureLedger.entries.length === 0);

  const withHooks = {
    ...fresh,
    citizens: fresh.citizens.map((c, i) =>
      i === 0
        ? { ...c, priors: { 'market:fish': { weight: 42, evidence: 7, lastMonth: 3 } } }
        : c
    ),
    decisionLog: [{
      citizenId: fresh.citizens[0].id, month: 2, action: 'mood_opinion',
      factors: [{ key: 'mood', weight: 30 }], outcome: 2,
    }],
    cultureVector: { thrift: { sum: 60, evidence: 3 } },
    cultureLedger: {
      checkpoint: {},
      entries: [
        { dim: 'thrift', delta: 20, month: 1 },
        { dim: 'thrift', delta: 20, month: 2 },
        { dim: 'thrift', delta: 20, month: 3 },
      ],
    },
  };
  const restored = hydrateGameState(serializeGameState(withHooks));
  check('T2: citizen priors survive serialize -> hydrate',
    restored.citizens[0].priors?.['market:fish']?.weight === 42 &&
    restored.citizens[0].priors?.['market:fish']?.evidence === 7);
  check('T2: decision log survives the round-trip',
    restored.decisionLog.length === 1 && restored.decisionLog[0].action === 'mood_opinion');
  check('T2: culture vector rebuilds from its ledger on hydrate (value 20)',
    cultureValue(restored.cultureVector, 'thrift') === 20 &&
    restored.cultureLedger.entries.length === 3);

  const res = runMonthlyProcessor({ ...fresh, day: 30 } as never);
  check('T3: the monthly processor threads the hook state',
    Array.isArray(res.decisionLog) &&
    typeof res.cultureVector === 'object' &&
    typeof res.cultureLedger === 'object');
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
