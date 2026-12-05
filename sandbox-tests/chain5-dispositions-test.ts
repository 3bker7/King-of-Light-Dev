// Noor Al-Shaab — Chain Step 5, NB-032 (E8): six seeded
// dispositions (NoorBrain Self.ts dispositionsOf + seeded,
// commit eaaeec6). COPIED derivation + seeded residual,
// ADAPTED trait mapping + world seed (see below).
//
// TRAIT MAP (verified first, per the commission — every axis has
// a counterpart, none refused): NoorBrain's Mind.traits are the
// SAME five axes as our CitizenTraits, by name — ambition,
// generosity, honesty, piety, sociability. Their scale is -1..1;
// our model's contract is TraitSteps -2..+2 per axis
// (adapters.traitStepsOf: 2 - stepIndex). The mapping is the
// linear one, x = step / 2, so n(x) = (x+1)/2 = (step+2)/4 —
// exact, no invented numbers. The six formulas are copied
// verbatim from dispositionsOf:
//   fear     = n(-ambition)   x 0.5  + 0.25 + res(11)
//   greed    = n(-generosity) x 0.85 + 0.10 + res(23)
//   loyalty  = n(honesty) x 0.5 + n(piety) x 0.35 + 0.10 + res(37)
//   pride    = n(ambition)    x 0.8  + 0.10 + res(41)
//   patience = 0.5 + res(53) + n(piety) x 0.1
//   anger    = 0.5 + res(67) - n(sociability) x 0.15
// res(salt) = (seeded(id, seed, salt) - 0.5) x 0.3, i.e. each
// disposition is moved from its trait-derived base by AT MOST
// 0.15. (Two citizens with identical traits can therefore differ
// from EACH OTHER by up to 0.30 — the bound is from the base, not
// pairwise; the suite asserts the precise version.)
//
// WORLD SEED (adaptation, recorded): the live state carries NO
// stored world seed — the genesis seed is consumed at creation
// (gameState.createFreshGameState) and never kept, and adding a
// field to GameState would break OFF≡ON. dispositionsOf therefore
// takes an explicit worldSeed (default 0); the live wiring passes
// 0, so the residual is per-id only and stable across sessions
// (the same man is himself in every session). Two kingdoms'
// same-id/same-traits citizens would share dispositions — a
// declared limitation, not a silent one; if GameState ever gains
// a stored world seed, the wiring passes it. The seed parameter
// itself is proven to work (check 5).
//
// THE LAW ("disposition measures stance, it doesn't replace it"):
// dispositionsOf is PURE and READ-ONLY — it returns six bounded
// numbers and never a decision, never mutates its input. No
// consumer may let a disposition override a decision; the first
// consumer (NB-034) is bound by it (closeness/rank pass through).
// Run: bun sandbox-tests/chain5-dispositions-test.ts

import { dispositionsOf, seeded01 } from '../src/game/localModel/adapters';
import type { TraitSteps } from '../src/game/localModel/snapshots';
import type { Dispositions } from '../src/game/localModel/snapshots';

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

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const n = (x: number) => clamp01((x + 1) / 2);
// The trait-derived BASE (no residual) for a step vector, by the
// copied formulas — an independent re-derivation in the test.
function baseOf(s: TraitSteps): Dispositions {
  const a = s.ambition / 2, g = s.generosity / 2, h = s.honesty / 2, p = s.piety / 2, so = s.sociability / 2;
  return {
    fear: clamp01(n(-a) * 0.5 + 0.25),
    greed: clamp01(n(-g) * 0.85 + 0.1),
    loyalty: clamp01(n(h) * 0.5 + n(p) * 0.35 + 0.1),
    pride: clamp01(n(a) * 0.8 + 0.1),
    patience: clamp01(0.5 + n(p) * 0.1),
    anger: clamp01(0.5 - n(so) * 0.15),
  };
}
const STEPS = (over: Partial<TraitSteps> = {}): TraitSteps => ({
  ambition: 0, generosity: 0, honesty: 0, piety: 0, sociability: 0, ...over,
});
const AXES: (keyof Dispositions)[] = ['fear', 'greed', 'loyalty', 'pride', 'patience', 'anger'];
const SALTS: Record<keyof Dispositions, number> = { fear: 11, greed: 23, loyalty: 37, pride: 41, patience: 53, anger: 67 };

{
  // 1. Same traits + id + seed => the same man in every session.
  const a = dispositionsOf(STEPS({ ambition: 2, piety: -1 }), 11, 4242);
  const b = dispositionsOf(STEPS({ ambition: 2, piety: -1 }), 11, 4242);
  check('NB-032: same traits+id+seed => identical dispositions across sessions', JSON.stringify(a) === JSON.stringify(b));
  check('NB-032: the default world seed is 0', JSON.stringify(dispositionsOf(STEPS(), 11)) === JSON.stringify(dispositionsOf(STEPS(), 11, 0)));
  check('NB-032: the return carries exactly the six numeric dispositions', AXES.every((k) => typeof a[k] === 'number') && Object.keys(a).length === 6);
}

{
  // 2. The formulas, exactly — expected value recomputed from the
  // base + the seeded residual (the hash itself is the oracle).
  const id = 11, seed = 4242;
  const got = dispositionsOf(STEPS({ ambition: 2, generosity: -2, honesty: 1, piety: 2, sociability: -1 }), id, seed);
  const base = baseOf(STEPS({ ambition: 2, generosity: -2, honesty: 1, piety: 2, sociability: -1 }));
  let exact = true;
  for (const k of AXES) {
    const expected = clamp01(base[k] + (seeded01(id, seed, SALTS[k]) - 0.5) * 0.3);
    if (Math.abs(got[k] - expected) > 1e-12) { exact = false; console.log(`  (mismatch ${k}: got ${got[k]} expected ${expected})`); }
  }
  check('NB-032: the six formulas reproduce exactly (base + seeded residual)', exact);
}

{
  // 3. The residual bound, precisely: each disposition sits within
  // 0.15 of its trait-derived base; two identical-traits citizens
  // therefore differ by at most 0.30 (the true pairwise bound).
  let within = true;
  let maxPair = 0;
  for (const id of [1, 2, 3, 11, 99, 1001]) {
    const got = dispositionsOf(STEPS({ ambition: 1, generosity: -1, honesty: 2, piety: 0, sociability: -2 }), id, 4242);
    const base = baseOf(STEPS({ ambition: 1, generosity: -1, honesty: 2, piety: 0, sociability: -2 }));
    for (const k of AXES) if (Math.abs(got[k] - base[k]) > 0.15 + 1e-12) within = false;
    const other = dispositionsOf(STEPS({ ambition: 1, generosity: -1, honesty: 2, piety: 0, sociability: -2 }), id + 5000, 4242);
    for (const k of AXES) maxPair = Math.max(maxPair, Math.abs(got[k] - other[k]));
  }
  check('NB-032: every disposition is within 0.15 of its trait-derived base', within);
  check('NB-032: two identical-traits citizens differ by at most 0.30 (pairwise bound)', maxPair <= 0.30 + 1e-12, `max observed ${maxPair.toFixed(3)}`);
  check('NB-032: identical traits still give different men (the residual separates)', maxPair > 0.001, `max observed ${maxPair.toFixed(3)}`);
}

{
  // 4. Every value stays 0..1 across the whole trait cube.
  let ok = true;
  let worst = 0;
  for (let a = -2; a <= 2; a++)
    for (let g = -2; g <= 2; g++)
      for (let h = -2; h <= 2; h++)
        for (const id of [1, 7, 42]) {
          const d = dispositionsOf(STEPS({ ambition: a, generosity: g, honesty: h, piety: -a, sociability: g }), id, 777);
          for (const k of AXES) {
            if (d[k] < 0 || d[k] > 1 || !Number.isFinite(d[k])) ok = false;
            worst = Math.max(worst, Math.abs(d[k] - clamp01(d[k])));
          }
        }
  check('NB-032: every value stays 0..1 across the trait cube (5x5x5 x ids)', ok, `worst clamp distance ${worst}`);
}

{
  // 5. The world seed matters: the same man in another world differs.
  const a = dispositionsOf(STEPS({ ambition: 2 }), 11, 4242);
  const b = dispositionsOf(STEPS({ ambition: 2 }), 11, 777);
  check('NB-032: a different world seed gives different dispositions', AXES.some((k) => a[k] !== b[k]));
  // 6. The seeded hash itself is a stable 0..1 number.
  check('NB-032: seeded01 is stable and in 0..1', seeded01(11, 4242, 11) === seeded01(11, 4242, 11) && seeded01(11, 4242, 11) >= 0 && seeded01(11, 4242, 11) <= 1);
  check('NB-032: seeded01 differs by salt (each axis has its own residual)', seeded01(11, 4242, 11) !== seeded01(11, 4242, 23));
}

{
  // 7. Each trait axis is really read (no dead mapping): varying
  // one axis moves the disposition it feeds, and only those.
  const mid = dispositionsOf(STEPS(), 11, 4242);
  const amb = dispositionsOf(STEPS({ ambition: 2 }), 11, 4242);
  check('NB-032 mapping: ambition moves fear down and pride up', amb.fear < mid.fear && amb.pride > mid.pride);
  const gen = dispositionsOf(STEPS({ generosity: 2 }), 11, 4242);
  check('NB-032 mapping: generosity moves greed down', gen.greed < mid.greed);
  const hon = dispositionsOf(STEPS({ honesty: 2 }), 11, 4242);
  check('NB-032 mapping: honesty moves loyalty up', hon.loyalty > mid.loyalty);
  const pie = dispositionsOf(STEPS({ piety: 2 }), 11, 4242);
  check('NB-032 mapping: piety moves loyalty and patience up', pie.loyalty > mid.loyalty && pie.patience > mid.patience);
  const soc = dispositionsOf(STEPS({ sociability: 2 }), 11, 4242);
  check('NB-032 mapping: sociability moves anger down', soc.anger < mid.anger);
  check('NB-032 mapping: generosity touches nothing but greed', gen.fear === mid.fear && gen.loyalty === mid.loyalty && gen.pride === mid.pride && gen.patience === mid.patience && gen.anger === mid.anger);
}

{
  // 8. The law: read-only, no decision. A frozen input must not
  // throw (nothing is written back), and the input is unchanged.
  const steps = STEPS({ ambition: 1, piety: -2 });
  const before = JSON.stringify(steps);
  const frozen = Object.freeze({ ...steps });
  const d = dispositionsOf(frozen, 11, 4242);
  check('NB-032 law: the input traits are untouched (read-only)', JSON.stringify(steps) === before && JSON.stringify(frozen) === before);
  check('NB-032 law: the result is six bounded numbers, never a decision', AXES.every((k) => d[k] >= 0 && d[k] <= 1) && !('act' in d) && !('decision' in d));
}

console.log(`\n==== NB-032 DISPOSITIONS RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
