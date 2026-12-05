# SANDBOX-REPORT — Chain Step 5 (branch `sandbox/chain5`)

**Tip:** 795487c (E19 tsc fix) on top of b0865cd (S2 convergence),
f12f68d (S4), 778042c (S2+S3), 21631c4 (S1), 14377d1 (E22), b52bc21 (E21).
**Base:** local main 10a6acc. **Status:** prepped for senior review.
Nothing merged, nothing pushed (review-gated line).

## What this branch carries

- **D1+D2** (61caf7a): the citizen decision layer — priors, the
  monthly learning fold behind `citizenLearningEnabled`, the world
  snapshot (E4), the conversation adapter (E5).
- **E5–E21**: the NoorBrain harvest links NB-010…NB-060 (loss
  aversion, the speech-gate family, closeness, dispositions,
  deference, culture vector, town places, the far-ahead test) —
  each behind the verify-first gates, each with its own suite.
- **E22**: culture evidence recorded at real movement sites
  (§0.4.3 second half) — one `recordCultureEvidence` unit per real
  birth/arrival/death/emigration on two descriptive currents
  (renewal, attraction), gated on the learning flag. 13/13.
- **S1–S4** (NoorBrain link study, movement first): the
  MovementView seam (`movementView.ts`, the single movement
  adapter; `movementLayerEnabled` flag mirrored on the learning
  flag's full footprint), NB-057 place decisions with reasons,
  Life.ts want formation (crowding cut), and move PROPOSALS
  (Life.ts reasonToMove over our provinces + curiosity/boredom
  journeys) — proposals only; our systems execute and record.
- **S2 convergence** (owner priority, 2026-12-05 14:05):
  `townPlaces.ts` is the single source of place decisions —
  `roundOf` reads the formed want first; the citizen-life
  round-2 builder routes destinations/venues through the same
  `roundOf`/`placeOfNeeds`, so the two lines converge on one seam.

## Regression verdict (E7–E21): NO REGRESSION

Full sweep recreated after /tmp loss (runner + manifests survive
in `~/workspace/king-of-light-chain5-crew/harness/`): 58 shared
suites on chain5 (b52bc21) vs a pristine worktree at 10a6acc,
plus the 29 sandbox suites on chain5.

- Exit codes: 55/58 identical. The exit-1 set is IDENTICAL on
  both trees (7 suites: entry-screen, inheritance, kings-coin,
  move-log-l1, shadow-test, shadow-battery, shadow-integration —
  all fail on missing modules that exist in NEITHER tree, or
  pre-existing failures; inheritance is 197 passed / 2 failed
  (B4b) byte-identical on both trees).
- Outputs: 49/58 byte-identical; 6 differ only in the tree path
  inside the missing-module error line; difficulty is identical
  after solo re-run.
- 3 cap asymmetries (difficulty, family, trace-recorder) were
  150s-cap hits on pristine ONLY, caused by CPU contention from
  parallel crews; solo 300s re-runs: all exit 0 on both trees
  (difficulty output identical; family + trace-recorder diffs
  proven nondeterministic — the family 36-month line varies
  run-to-run on the same tree, the trace diff is wall-clock
  perf lines only).
- probe-offline-year caps at 150s on BOTH trees (known).
- Sandbox suites on b52bc21: 29/29 exit 0. On the final tip
  (with E22 + S1–S4): **34/34 exit 0**.
- Anchor: exploits-test exit 0 on both trees (anchor exactly 85).
- Faraid: `git diff 10a6acc..b52bc21 -- src/game/faraid.ts
  src/game/inheritance.ts` = 0 lines.
- tsc: E19's "tsc 0" claim did NOT reproduce — exactly 2 errors
  (TS2365) in `chain5-scale-weather-test.ts:236-237`
  (`!(x) > 0` precedence). Runtime-benign (JS coercion), so the
  30/30 pass was real. Fixed in 795487c; **tsc is now 0** on the
  final tip (src + sandbox-tests).

### The 57-vs-53 question (answered)

The E5 runner's set was never the `*-test.ts` glob. Proof from
the E4 CREW-LOG entry's own exit-1 arithmetic: the harness
included the runnable script-suites `probe-offline-year.ts`,
`shadow-battery.ts`, `shadow-integration.ts`. At E5 run time
`*-test.ts` numbered 53 (`entry-screen-test.ts` entered the
shared tests dir 57 seconds AFTER the E5 commit). 53 + 3
scripts = 56 proven; the 57th is most plausibly
`market-check.ts` (a runnable PASS/FAIL check script) —
residual uncertainty declared. The shared tests dir is SHARED
and mutating (54 `*-test.ts` exist now), which is the root
cause of the confusion — the same measurement-layer family as
E4's note. The pinned manifest for this run (58 suites) is in
the harness.

## Phase-3 gates

| Gate | Result |
| --- | --- |
| 60-month soak | OFF hash **7e6948a7 on chain5 == pristine** (bit-for-bit); ON hash ca62e8ee, priors present (6 citizens, 47 evidence) |
| Conservation (60m) | totalWorldSilver delta **exactly 0** in both arms (783500 → 783500) |
| Perf @200 citizens | fold **35µs/decision** (ceiling 200µs) ✓; snapshot 0.23µs/citizen |
| Perf @1000 citizens | fold **250–260µs/decision — BREACHES the 200µs ceiling** (see below); monthlyProcessor ~0.8–1.0 s/month on a cloned-1000 kingdom |
| Culture evidence (E22) | 13/13; identities hold on all 360 kingdom-months; 12m soak hashes unchanged (OFF 7ba9a1ab / ON 96d03d9a) |

**Perf breach, honestly scoped:** the fold
(`foldMonthlyLearning`, D2 code — untouched by E5–S4) scans
records per citizen, so its per-decision cost grows
superlinearly (0.07 ms/citizen-month at 200 → 0.52 at 1000).
At the game's real scale (~200 citizens) it is 6× under the
ceiling; at 1000 it breaches. This is a pre-existing scale
property surfaced by the re-measure, not an E7–E21 delta.
Recommendation to the panel: index the fold's records by
citizen before any 1000-citizen launch target.

## §5 «نتأكد» battery (movement steps S1–S4)

- **§5.1** His tests re-run green in our harness (bun, mirrored
  module): town-meetings 9/9, quarrel 15/15, reputation 12/12,
  life 28/28, self-town 10/10, movement 14/14.
- **§5.2** Town shape on a synthetic town of 300 distinct men
  (genesis founders repeat across seeds — measured — so they
  cannot evidence a town shape): every place inhabited, largest
  place 35.7% (cap 60%). 7/7.
- **§5.3** Anti-herding: largest want 22.6% (yr1) / 21.0%
  (yr20-aged), drift −1.6 pts (his own check: ≤ +5). Largest
  repeated life-pattern 6.3% vs the study's 5% synthesis —
  **recorded miss** (one kingdom; his towns split patterns
  across six villages; no district read exists on this branch).
- **§5.4** Reason-truth: 221/221 place decisions trace to the
  recorded want; S1 adds 210/210 on genesis adults. The
  geometry half (paths) belongs to the visual citizen-life
  branch — no paths exist here.
- **§5.5** Move sanity (20-year simulation, 4,420
  citizen-years): zero moves without a recorded reason; the
  5-year lock respected without exception; journeys never move
  the village; 76.5% of man-years settled. Moves/citizen-year
  **0.031 vs the [0.05, 0.30] band — recorded miss** (reasons
  self-remove by design; trouble needs standing < 0.12, which
  only our unemployed meet; a 4-vs-15 themes/province density
  check moved the rate < 0.002 — not a map artefact, not tuned).
- **§5.6** Determinism + conservation: identical rounds built
  twice; OFF ≡ pristine bit-for-bit at 60 months; anchor 85;
  faraid zero diff; the movement layer moves no gold
  (conservation delta 0 with the layer built; the flag-off
  default path is untouched).

## Known honest partials (not re-litigated)

- NB-052 TraitBook has no live writers yet (by design — no
  trait-change mechanic exists).
- NB-059's wealth floor is 10 (measured p90 of genesis wealth
  0..12); their 60 refused. The progress floor is inert (no
  dream-progress field — mapping refused).
- Price-level and warehouse-food levers are MEASURED DEAD in
  monthly driving (scale suite header).
- E5 battery finding: the seed conversation selection's age
  gate reads the month-span as years while every other system
  reads it as years over the same span — no living citizen
  satisfies both readings, so monthly books stay empty in real
  play; the adapter mirrors it (parity proven), the fix is the
  seed's owner's call, not E5's.
- An idle kingdom dies out by month 120 (measured: 10 → 0) —
  no births replace deaths without a player; year-20 bands are
  therefore measured on aged fixtures, not driven kingdoms.
- S5–S12 of the link study and the NB-062…071 batch remain in
  the crew queue after this report (movement first, per the
  owner's priority).
