# Wiring the new growth rule into the model's own kingdom: what was tried, what it measured

16 December 2026. This note records a change that is tested locally and **not yet committed to `Kingdom.ts`**, because the
file is 34,741 bytes and the tool used to write files into the repository cannot edit a file that large safely. The exact
diff is at the end of this note, and the adapter it calls is committed:
`src/ai/noor-brain/economy/EconomyKingdomGrowth.ts`.

## What was done

`Kingdom.ts` grows households with `mayHaveChildIn`: six months of keep in the purse, one and a third times the
household's living cost, at most three children. The adapter puts the two new stages in its place for one household - the
per-person fertility rate (`EconomyFertility`) and the kingdom's authorisation (`EconomyBirthAuthorisation`) - and is
switched by a new option, `growth: 'fertility'`. The default is the old rule, and a run with the option absent is
unchanged: seed 7 still ends at 0 people with 14 births, exactly as before the patch.

## What it measured

`runKingdom`, forty people, a hundred years, six runs:

| hardship | seed | old rule | new rule |
|---|---|---|---|
| yes | 7 | 40 -> 0, 14 births | 40 -> 0, 4 births, 174 of 178 births refused |
| yes | 3 | 40 -> 30, 66 births | 40 -> 0, 7 births, 430 of 437 refused |
| yes | 11 | 40 -> 0, 2 births | 40 -> 0, 0 births, 34 of 34 refused |
| no | 3 | 40 -> 22, 62 births | 40 -> 1, 8 births, 440 of 448 refused |
| no | 7 | 40 -> 1, 17 births | 40 -> 0, 4 births, 174 of 178 refused |

## What that means

The new rule is stricter than the old one in this kingdom, not looser, and the reason is not the rule: it is that these
households have almost nothing. Their purse sits at zero for most of the year, so a rule that asks for food and a reserve
before a child is born refuses almost every birth. The old rule let fourteen to sixty-six births through because it only
asked for six months of keep at the moment of the birth and nothing about the year around it.

So the honest answer to "does growth compound in the model's own kingdom" is: **not yet, and the fertility rule is not what
is missing.** A kingdom whose households cannot feed themselves will not grow under any birth rule. This is exactly the
warning the outside review gave, and the measurement confirms it: capacity - work that pays, food that reaches the
household, housing that follows people - has to come before births are switched on at scale.

The next build is therefore the capacity side: `EconomyHousingSupply` and `EconomyEmploymentSupply`, and the household's
income against its keep, before the growth rule is wired into a run anyone reads as the model's behaviour.

## The diff (Kingdom.ts, uncommitted)

```diff
diff --git a/src/ai/noor-brain/Kingdom.ts b/src/ai/noor-brain/Kingdom.ts
index e7f7bf8..fbdb4ce 100644
--- a/src/ai/noor-brain/Kingdom.ts
+++ b/src/ai/noor-brain/Kingdom.ts
@@ -24,6 +24,7 @@ import { hardshipOf, seasonOf } from './Hardship';
 import { decideMove, SUBSISTENCE, MOVE_KINDS, type MoveKind, type OwnLife } from './Movement';
 import { enterHousehold, homeAfterWedding } from './Courtship';
 import { formHousehold, householdYear, mayHaveChildIn, purseOf, mouthsOf, monthlyCost, type Household } from './Household';
+import { householdWantsChild } from './economy/EconomyKingdomGrowth';
 
 export const rngOf = (seed: number): (() => number) => { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
 const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
@@ -162,7 +163,7 @@ export function classLock(seed: number, n: number, open: boolean): LockResult {
 }
 
 // ===================================================================== the whole town
-export interface Opts { seed: number; n: number; years: number; hardship: boolean; memory: boolean; kinAid: boolean; /** a man's own repeated failures may give him a reason to leave (default on) */ steer?: boolean }
+export interface Opts { seed: number; n: number; years: number; hardship: boolean; memory: boolean; kinAid: boolean; /** a man's own repeated failures may give him a reason to leave (default on) */ steer?: boolean; /** 'household' is the old purse rule; 'fertility' is the two-stage rule (EconomyFertility then EconomyBirthAuthorisation) */ growth?: 'household' | 'fertility' }
 interface P { rec: LifeRecord; m: Mind; female: boolean; mem: FailureMemory; craft: CraftState; hid: number | null; dad: Mind | null; mum: Mind | null; since: Record<MoveKind, number>; wealth: number; living: number; alive: boolean }
 export interface Year { year: number; pop: number; births: number; deaths: number; moves: number; entries: number; faded: number; journeys: number; vetoes: number; returnsAfterDecay: number; badFailures: number }
 /** The exposure audit: chances, then actions, then outcomes. A zero in 'chances' means the case went UNTESTED in this run, not that the mechanism failed. */
@@ -260,8 +261,33 @@ export function runKingdom(o: Opts): Kingdom {
       }
       if (purseOf(h) > purseBeforeAid) audit.aidGiven++;
       if (purseOf(h) < -monthlyCost(h) * 6) { audit.ruinedAfter++; houses.splice(houses.indexOf(h), 1); hOf.delete(h.id); hd.hid = null; hd.rec.married = false; if (h.wife !== null) { const w = byId.get(h.wife); if (w) { w.hid = null; w.rec.married = false; } } ruined++; continue; }
-      const c = mayHaveChildIn(h, hd.rec, hd.m, y);
-      if (c.take) { const w = h.wife !== null ? byId.get(h.wife) : null; const kid = add(eraRng(eraHash(nextId + 1, o.seed, y))() < 0.5, h.village, 0, hd.m, w ? w.m : null, y); kid.rec.village = h.village; kid.rec.kin = hd.rec.kin; kid.rec.father = hd.rec.id; kid.rec.curiosity = curiosityOf(kid.m, o.seed); h.children.push(kid.rec.id); hd.rec.children.push(kid.rec.id); births++; }
+      const growthRule = o.growth ?? 'household';
+      let takeChild: boolean;
+      if (growthRule === 'fertility') {
+        const wife = h.wife !== null ? byId.get(h.wife) : null;
+        const ages = new Array(91).fill(0);
+        for (const p2 of people) if (p2.alive && p2.m.age <= 90) ages[p2.m.age]++;
+        const aliveNow = people.filter((p2) => p2.alive).length;
+        const d = householdWantsChild('K', y, {
+          householdId: h.id,
+          wife: wife && wife.alive ? { personId: wife.rec.id, ageYears: wife.m.age } : null,
+          purse: purseOf(h),
+          monthlyCost: monthlyCost(h),
+          annualIncome: livelihoodOf(hd.rec) * 12,
+          mouths: mouthsOf(h),
+          workers: (h.wife !== null ? 1 : 0) + (hd.m.age >= 16 && hd.m.age <= 64 ? 1 : 0),
+          freeDwellings: null,
+          openJobs: aliveNow,
+          ageHistogram: ages,
+          population: aliveNow,
+        });
+        takeChild = d.take;
+        audit.fertilityDraws = (audit.fertilityDraws ?? 0) + 1;
+        if (!d.take) audit.fertilityRefused = (audit.fertilityRefused ?? 0) + 1;
+      } else {
+        takeChild = mayHaveChildIn(h, hd.rec, hd.m, y).take;
+      }
+      if (takeChild) { const w = h.wife !== null ? byId.get(h.wife) : null; const kid = add(eraRng(eraHash(nextId + 1, o.seed, y))() < 0.5, h.village, 0, hd.m, w ? w.m : null, y); kid.rec.village = h.village; kid.rec.kin = hd.rec.kin; kid.rec.father = hd.rec.id; kid.rec.curiosity = curiosityOf(kid.m, o.seed); h.children.push(kid.rec.id); hd.rec.children.push(kid.rec.id); births++; }
     }
     totalBirths += births; totalDeaths += deaths; entriesByVillageYear.push(vc);
     years.push({ year: y, pop: people.filter((p) => p.alive).length, births, deaths, moves, entries, faded, journeys, vetoes, returnsAfterDecay: returns, badFailures: badFail });
```
