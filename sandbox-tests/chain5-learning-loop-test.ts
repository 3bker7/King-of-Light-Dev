// Noor Al-Shaab — Chain Step 5, D2: closing the dormant learning loop.
// Run: bun sandbox-tests/chain5-learning-loop-test.ts
//
// Proves:
//  - priors.decayCitizenPriors (the §0.3 hook extension) mirrors the
//    engine's decayPriors semantics exactly: fades |weight| toward 0
//    past the grace window, NEVER touches evidence/lastMonth, never
//    crosses zero, same object back when disabled / nothing fades.
//  - modelWiring.foldMonthlyLearning joins the month's decision
//    records to THEIR citizen (decision-id -> outcome, generalized)
//    and updates each citizen's weights from HIS OWN outcomes only,
//    through the planted hooks (hookApplyOutcome), plus monthly decay
//    for every citizen. Unknown actions teach nothing; infants learn
//    nothing; the calibration switch makes the fold a no-op.
//  - The citizenLearningEnabled flag is wired in the 3 places: state
//    creation (createFreshGameState opt-in), save (serialize: present
//    only when on — absent when off, so off-saves stay byte-identical
//    to pre-wiring saves), load (hydrateGameState restores it).
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import {
  decayCitizenPriors,
  getPrior,
  isLearningEnabled,
  setLearningEnabled,
} from '../src/game/priors';
import { decayPriors } from '../src/game/localModel/engine';
import { hookApplyOutcome } from '../src/game/localModel/adapters';
import { foldMonthlyLearning } from '../src/game/modelWiring';
import { ageYears } from '../src/game/citizens';
import { serializeGameState } from '../src/game/save';
import type { Citizen, CitizenPriors, DecisionRecord } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const NOW = 1_700_000_000_000;
const base = createFreshGameState(NOW, 4242);
const adult: Citizen = base.citizens.find((c) => ageYears(c, 40) >= 20) ?? base.citizens[0];

// ── decayCitizenPriors: engine parity on identical maps ─────────────
{
  const priors: CitizenPriors = {
    stale: { weight: -37, evidence: 9, lastMonth: 10 },
    fresh: { weight: 22, evidence: 3, lastMonth: 39 },
    zero: { weight: 0, evidence: 5, lastMonth: 1 },
  };
  const citizen: Citizen = { ...adult, priors };
  const viaHook = decayCitizenPriors(citizen, 40, 3, 1);
  const viaEngine = decayPriors(priors, 40);
  check(
    'decay: hook result == engine decayPriors on identical map',
    JSON.stringify(viaHook.priors) === JSON.stringify(viaEngine),
    JSON.stringify(viaHook.priors)
  );
  check(
    'decay: evidence and lastMonth are NEVER touched',
    viaHook.priors?.stale.evidence === 9 && viaHook.priors?.stale.lastMonth === 10
  );
  check(
    'decay: never crosses zero (weight -37, 27 stale months -> -10)',
    viaHook.priors?.stale.weight === -10,
    `got ${viaHook.priors?.stale.weight}`
  );
  const freshOnly: Citizen = {
    ...adult,
    priors: { fresh: { weight: 22, evidence: 3, lastMonth: 39 } },
  };
  check(
    'decay: nothing stale -> SAME citizen object back',
    decayCitizenPriors(freshOnly, 40, 3, 1) === freshOnly
  );
  const noPriors: Citizen = { ...adult, priors: undefined };
  check(
    'decay: no priors -> SAME citizen object back',
    decayCitizenPriors(noPriors, 40, 3, 1) === noPriors
  );
  setLearningEnabled(false);
  check(
    'decay: calibration switch off -> SAME citizen object back',
    decayCitizenPriors(citizen, 40, 3, 1) === citizen
  );
  setLearningEnabled(true);
  check('decay: calibration switch restored', isLearningEnabled());
}

// ── foldMonthlyLearning: the decision -> outcome join ───────────────
{
  const month = 40;
  const c1: Citizen = { ...adult, priors: undefined };
  // c2 is a NON-kin citizen (own household): the fold's NB-019 kin
  // seeding must not touch a record-less citizen, so the
  // "untouched (same object)" check below stays meaningful.
  const c2: Citizen = { ...adult, id: adult.id + 100000, householdId: 999001, priors: undefined };
  const records: DecisionRecord[] = [
    { citizenId: c1.id, month, action: 'mood_opinion', factors: [{ key: 'mood', weight: 30 }], outcome: 12 },
    { citizenId: c1.id, month, action: 'leisure_visit', factors: [{ key: 'cafe', weight: 4 }], outcome: 1 },
    { citizenId: c1.id, month, action: 'some_unknown_action', factors: [], outcome: 15 },
  ];
  const out = foldMonthlyLearning([c1, c2], records, month);
  const f1 = out.find((c) => c.id === c1.id)!;
  const f2 = out.find((c) => c.id === c2.id)!;

  // Parity with the adapter applied by hand, in record order.
  let expected = hookApplyOutcome(c1, 'king_opinion', 12, month, ageYears(c1, month));
  expected = hookApplyOutcome(expected, 'leisure:cafe', 1, month, ageYears(c1, month));
  check(
    'fold: weights move exactly as hookApplyOutcome by hand (own outcomes only)',
    JSON.stringify(f1.priors) === JSON.stringify(expected.priors),
    `fold=${JSON.stringify(f1.priors)} expected=${JSON.stringify(expected.priors)}`
  );
  check(
    'fold: mood_opinion teaches the king_opinion context',
    (getPrior(f1, 'king_opinion')?.evidence ?? 0) === 1
  );
  check(
    'fold: leisure_visit teaches leisure:<theme> from the record factor',
    (getPrior(f1, 'leisure:cafe')?.evidence ?? 0) === 1
  );
  check(
    'fold: unknown actions teach nothing (no extra contexts)',
    Object.keys(f1.priors ?? {}).length === 2,
    Object.keys(f1.priors ?? {}).join(',')
  );
  check('fold: a citizen with no records is untouched (same object)', f2 === c2);

  // Determinism: same inputs -> deep-identical outputs.
  const out2 = foldMonthlyLearning([c1, c2], records, month);
  check(
    'fold: deterministic (two runs deep-identical)',
    JSON.stringify(out2) === JSON.stringify(out)
  );

  // Decay rides the fold even with no new records.
  const stale: Citizen = {
    ...adult,
    id: adult.id + 200000,
    priors: { leisure: { weight: 30, evidence: 6, lastMonth: 10 } },
  };
  const decayed = foldMonthlyLearning([stale], [], month);
  check(
    'fold: monthly decay applies to record-less citizens too',
    decayed[0].priors?.leisure.weight === 30 - (40 - 10 - 3) * 1,
    `got ${decayed[0].priors?.leisure.weight}`
  );

  // Infants learn nothing of their own (committee growth stages):
  // a 1-year-old writes no evidence. (ageYears in this codebase is
  // totalMonths - birthMonth, in years by the genesis convention.)
  const infant: Citizen = { ...adult, id: adult.id + 300000, birthMonth: month - 1, priors: undefined };
  const outI = foldMonthlyLearning(
    [infant],
    [{ citizenId: infant.id, month, action: 'mood_opinion', factors: [], outcome: 15 }],
    month
  );
  check('fold: infant writes no evidence of his own', outI[0] === infant);

  // Calibration switch: the whole fold is a no-op.
  setLearningEnabled(false);
  const off = foldMonthlyLearning([c1], records, month);
  check('fold: calibration off -> SAME array back', off[0] === c1);
  setLearningEnabled(true);
}

// ── The flag in 3 places ─────────────────────────────────────────────
{
  const onState = createFreshGameState(NOW, 4242, undefined, true);
  check('flag: createFreshGameState opt-in sets it', onState.citizenLearningEnabled === true);
  const offState = createFreshGameState(NOW, 4242);
  check('flag: default creation leaves it absent (off)', offState.citizenLearningEnabled === undefined);

  const savedOn = serializeGameState(onState, NOW);
  check('flag: serialize keeps it when on', (savedOn as unknown as Record<string, unknown>).citizenLearningEnabled === true);
  const savedOff = serializeGameState(offState, NOW);
  check(
    'flag: serialize OMITS it when off (pre-wiring save shape)',
    !('citizenLearningEnabled' in (savedOff as unknown as Record<string, unknown>))
  );

  const hydratedOn = hydrateGameState(savedOn);
  check('flag: hydrate restores it', hydratedOn.citizenLearningEnabled === true);
  const hydratedOff = hydrateGameState(savedOff);
  check('flag: hydrate leaves it absent when the save lacks it', hydratedOff.citizenLearningEnabled === undefined);

  // Learned priors survive the same round trip.
  const learned: Citizen = {
    ...hydratedOn.citizens[0],
    priors: { 'leisure:cafe': { weight: 42, evidence: 9, lastMonth: 7 } },
  };
  const withLearned = {
    ...hydratedOn,
    citizens: hydratedOn.citizens.map((c) => (c.id === learned.id ? learned : c)),
  };
  const roundTripped = hydrateGameState(serializeGameState(withLearned, NOW));
  const rt = roundTripped.citizens.find((c) => c.id === learned.id);
  check(
    'flag: learned priors survive save/load round trip',
    getPrior(rt!, 'leisure:cafe')?.weight === 42 && getPrior(rt!, 'leisure:cafe')?.evidence === 9
  );
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
