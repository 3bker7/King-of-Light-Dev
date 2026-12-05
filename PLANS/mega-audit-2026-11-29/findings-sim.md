# Workstream 1 — FIVE-KINGDOM MEGA SIMULATION — Findings

Repo: `~/workspace/king-of-light-review/repo` @ `f5c90f1`. No game source file was modified.
Harnesses (new files only): `tests/audit/sim-mega.ts`, `tests/audit/sim-crisis.ts`, `tests/audit/sim-difficulty.ts`, `tests/audit/sim-extract.py`.
Raw difficulty log: `~/workspace/goals/noor-al-shaab-game-design/hidden_files/sim-difficulty-raw.log`.

## Method / drive path

- A game month is driven exactly the way the game's own offline path drives it (same idiom as `tests/family-test.ts` §10): `serializeGameState(state, t)` → `simulateOfflineProgress(persisted, t + 30 game days)` → `hydrateGameState(restored)`. 1 game day = 3,600 real seconds (`TICKS_PER_DAY`, constants.ts); a month = 30 days (`MONTH_DAYS`).
- The live TICK path was NOT used for the long runs: one month would be 30 × 3,600 = 108,000 reducer TICKs. It WAS used for the day-level difficulty probe (106,800 ticks = 30 days).
- Persona policy is applied between months through REAL reducer actions only.

### Persona levers — real vs approximated

REAL (reducer actions, `src/game/gameState.ts` GameAction union, lines 954+):
- Taxes/grants: `SET_TAX_POLICY` (gameState.ts:2366; modes none/grant/take, 0–50% in steps of 5, taxPolicy.ts).
- Building: `PLACE_THEME` (gameState.ts:1742) on owned empty cubes, persona priority list, one attempt per priority per month.
- Land: `BUY_CUBES_BULK` (gameState.ts:2001) on wild cubes Chebyshev-adjacent to owned land.
- Materials: `BUY_MATERIALS` (gameState.ts:2142). Bourse: `TRADE_RESOURCE` (gameState.ts:2063) sell surplus crops / buy crops when food is low.

APPROXIMATED / ABSENT:
- No direct "grant to the poor" action exists; KIND's generosity is expressed only via `SET_TAX_POLICY mode:'grant'` (wage bonus) — there is no targeted welfare transfer lever in the action surface.
- No bourse price-manipulation lever exists for DECEITFUL beyond tax swinging (take 50% × 3 months ↔ grant 30% × 3 months) and aggressive surplus selling.
- Building placement is first-empty-cube, not player-chosen plots; placement refusals (cost/material/level/slot) silently no-op, exactly as in the UI reducer.
- Starting circumstances are legitimate state construction on `createFreshGameState(seedNow)` + documented edits (below), not actions.

### Starting circumstances (the "luck" element), per kingdom

All kingdoms: 10 citizens, 9 owned cubes (3×3, rows/cols 9–11), satisfaction 85, level 1.

| Kingdom | Persona | Seed `now` | Start gold | Start crops/water | Citizen wealth × | Reputation | Extra land |
|---|---|---|---|---|---|---|---|
| GREEDY (جشع) | take 50%, minimal building (farm/sea/well/house), no material buys, sell food >40 | 1001 | 200 | 20/10 | 0.5 | 50 | — |
| HONEST (صادق) | take 15%, balanced building, buys materials + food | 2002 | 500 | 20/10 | 1.0 | 50 | — |
| DECEITFUL (مخادع) | tax swings 50% take ↔ 30% grant every 3 months, shop/grand_market/theater | 3003 | 800 | 60/30 | 1.5 | 60 | — |
| KIND (طيب) | grant 25%, house/clinic/mosque/garden/school first, buys food <50 | 4004 | 300 | 40/20 | 0.8 | 55 | — |
| FIRM (حازم) | take 30%, infrastructure first, buys 4 land/month | 5005 | 1500 | 20/10 | 1.0 | 50 | distant 3×4 blob rows 0–2, cols 0–3 set `owner:'player'` (province-seed geometry) |

Note: initial citizens all start with wealth 0 (`citizenWealth: 0` in every start snapshot), so the wealth multiplier changed nothing — recorded honestly.

## Pilot + scale

Pilot (HONEST, 24 months): 36.4 s wall, avg 1,515 ms/month, last month 1,397 ms, pop 10 → 36. Extrapolation: ~1.5–3 s/month at the population the engine actually sustains (~35), so 167 months ≈ 4–7 min per kingdom. That held: full run walls were 245–422 s per kingdom.

**All five kingdoms completed the full target: 167 months = 5,010 game days each. Nothing broke** — no exception, no NaN, no invariant violation (`citizens.length === population` held every month), no population explosion or collapse in the persona runs.

## End states (167 months / 5,010 days)

| Kingdom | Pop | Treasury gold | Citizen gold | Palace gold | Bank gold | World gold (start → end) | Drift | Sat | Rep | Level | Owned cubes | Provinces |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| GREEDY | 36 | 0 | 16 | 4,174 | 2,010 | 6,200 → 6,200 | **0** | 50 | 62.0 | 2 | 11 | 1 |
| HONEST | 34 | 0 | 30 | 5,080 | 1,390 | 6,500 → 6,500 | **0** | 50 | 83.0 | 2 | 11 | 1 |
| DECEITFUL | 36 | 0 | 0 | 5,470 | 1,330 | 6,800 → 6,800 | **0** | 50 | 80.0 | 2 | 11 | 1 |
| KIND | 36 | 0 | 17 | 5,263 | 1,020 | 6,300 → 6,300 | **0** | 50 | 100.0 | 2 | 11 | 1 |
| FIRM | 39 | 0 | 27 | 5,563 | 1,910 | 7,500 → 7,500 | **0** | 50 | 76.0 | 2 | 31 | **2** |

Headline structural facts:

1. **Gold is perfectly conserved** (drift 0 in all five kingdoms over 167 months) — but it *migrates*: every treasury ends at exactly 0 and the gold sits in the Palace of the People (4,174–5,563) and the People's Bank (1,020–2,010). Citizens hold 0–30 gold *in total*.
2. **Population stagnates at ~35 for 14 game-years under every persona.** Trajectories (every 12 months) never leave 31–41. Causes over 167 months: GREEDY births 21 / arrivals 85 / deaths 80; HONEST 18/92/86; DECEITFUL 21/75/70; KIND 21/83/78; FIRM 25/81/77. The kingdom is a revolving door: ~80 arrivals replace ~80 deaths; births are a minor cause (18–25 in 14 years).
3. **Satisfaction is pinned at exactly 50** in every kingdom at nearly every 12-month snapshot (DECEITFUL: 45–46 mid-run, 50 at end). Five opposite policies produce the same satisfaction.
4. **Class mix is a monoculture**: end distributions are 29–34 `unemployed` + 2–7 `working` out of 34–39 citizens; `middle`/`rich`/`investor` = 0 in all five kingdoms at end (computeClassDistribution, classes.ts:281).
5. **Land barely expands under 4 of 5 personas** (11 owned cubes after 167 months — only +2 over the starting 9). Only FIRM (bulk-buy policy + big treasury) reached 31.

### Provinces — ceiling math

`GRID_SIZE = 12`, `TOTAL_CUBES = 144` (constants.ts:14–15). But `computeProvinces` (provinces.ts) hard-caps provinces at **`MAX_PROVINCES = 6`** (provinces.ts:14, "palace + 5"), each additional province needing a 4-connected land region of ≥ `PROVINCE_MIN_LAND_CUBES = 10` land cubes (provinces.ts:12) whose farthest cube is at Chebyshev distance ≥ `PROVINCE_MIN_CHEBYSHEV_DIST = 4` (provinces.ts:13) from every existing centre, sea cubes excluded from land. **Theoretical ceiling is therefore 6 provinces, not 50** — 50 provinces is impossible by construction on a 144-cube board with a 10-land-cube minimum (144/10 = 14 even without the cap). **Maximum actually reached: 2** (FIRM, from month ≤12, thanks to its seeded distant blob; the other four kingdoms never left 1).

## Housing occupancy — is every house exactly 5?

No. `HOUSE_CAPACITY = 5` (constants.ts:71). End-state per-cube resident histograms (residents counted by `homeCubeId` per house cube):

| Kingdom | Histogram {residents: #house-cubes} |
|---|---|
| GREEDY | {2:1, 3:1, 4:2} |
| HONEST | {1:1, 3:2, 4:1} |
| DECEITFUL | {2:1, 3:1, 4:1, **7:1**} |
| KIND | {2:1, 4:3} |
| FIRM | {1:1, 2:2, 3:2} |

No house sits at exactly 5 in any kingdom at end; most sit at 1–4, and DECEITFUL has a house with **7 residents — above HOUSE_CAPACITY**. Cause: capacity gates *assignment*, not *births* — the family harness (tests/family-test.ts §3) documents the engine rule that a 5-member household may still have "the one over-capacity newborn"; repeated births into the same home push past 5. (Building-mix house counts of 7–8 vs 4–5 histogram cubes: a half-footprint house can share a cube as `secondThemeId`, and the histogram counts cubes, not slots.)

## Population identity + gold conservation

Population-cause identity `start + births + arrivals − deaths − emigrated == end pop`: **residual = 0 in all five kingdoms** (and 0 in both proof-path runs). Gold drift = 0 everywhere (table above). The ledger spine is exact; what fails is not accounting but *dynamics* (stagnation, migration of gold to palace/bank, citizen poverty).

## Similarity matrix — owner's cap 69%: ALL 10 PAIRS FAIL

Formulae (stated precisely): each dimension is a vector per kingdom; per-dimension similarity = `1 − L1 distance / 2` over share vectors (class mix over 5 classes; building mix over 15 building keys; housing occupancy over resident-count bins 0–6; economy = citizen-wealth quintile shares). Satisfaction trajectory similarity = `1 − mean |aᵢ − bᵢ|` over the 12-month snapshots (satisfaction/100). Culture (mosque/clinic/theater per-capita ×100) and trait means (5 axes, 0–1) use `1 − mean(min(1, |aᵢ − bᵢ|))`. Composite = unweighted mean of the 7 dimensions.

|  | GREEDY | HONEST | DECEITFUL | KIND | FIRM |
|---|---|---|---|---|---|
| GREEDY | 1.000 | **0.902 FAIL** | **0.850 FAIL** | **0.910 FAIL** | **0.811 FAIL** |
| HONEST | 0.902 | 1.000 | **0.814 FAIL** | **0.852 FAIL** | **0.805 FAIL** |
| DECEITFUL | 0.850 | 0.814 | 1.000 | **0.789 FAIL** | **0.770 FAIL** |
| KIND | 0.910 | 0.852 | 0.789 | 1.000 | **0.752 FAIL** |
| FIRM | 0.811 | 0.805 | 0.770 | 0.752 | 1.000 |

**Every pair exceeds the 69% cap; the *least* similar pair (KIND–FIRM) is still 75.2%.** Why: the dimensions that should differentiate kingdoms are saturated — classMix similarity 0.86–1.00 (everyone is unemployed), satisfactionTraj 0.96–1.00 (everyone pinned at 50), culture 1.00 for all pairs except those involving FIRM (0.667 — only FIRM built a clinic/school; nobody built a mosque or theater that survived in the end mix except DECEITFUL's grand_market). Opposite tax regimes (50% take vs 25% grant) produce near-identical societies.

## Character dossiers (3 per kingdom, tracked from month ≤1; ALL 15 were dead by month 167)

Full tracked data is in the harness output; the pattern across all 15 dossiers:

- **Job churn**: jobs flip `farm ↔ none` (or `shop/grand_market/warehouse_bldg/clinic/school ↔ none`) almost every sampling point — e.g. DECEITFUL دلال: 16 job entries alternating farm/none; classes oscillate `working ↔ unemployed` in lockstep. Nobody holds a job steadily.
- **Wealth**: nearly everyone dies with 0–4 gold. The single real "rise" in 15 dossiers: KIND's دلال — wealth 0 → 24 (m6) → 108 → 132 → peak 156 (m24) → declines 147/111/99/123/87/63, dies month 65 age 76, estate **39 gold, 100% to her husband** (shares: الزوج 39). The single "rise-then-collapse": DECEITFUL's بدر — 15 (m1) → **100 (m6)** → 33 → 0, dies month 45 with estate 0 split 7 ways (spouse + 6 children, all 0).
- **Deaths**: 13/15 `old_age` (ages 63–104 engine-years), 3 disease deaths across dossiers (HONEST دلال, age 36, month 25; KIND بدر, 79; FIRM مريم, 72). Eternal record, estates and graves exist for every death (167-month totals: eternal = graves = estates = deaths, e.g. HONEST 86/86/86).
- **Graves: every dossier grave is UNBURIED** — `{cubeId: null, slot: null, buriedMonth: null, visits: 0}` for all 15. No persona ever built a cemetery (it was in no priority list), so 70–86 dead per kingdom sit in the registry unburied.
- **Inheritance works mechanically**: shares follow relations with weights (spouse 4, son 2, daughter 1 in the pilot's ليلى estate), minors' shares `inTrust: true`; when no heirs exist the estate goes to the palace (DECEITFUL دلال: shares [], toPalace 2).
- **Wardrobe**: every sampled living citizen had `outfits: [], current: -1` — nobody ever owned an outfit in any kingdom (citizens are too poor: clothing price 15 vs typical wealth 0–2).
- **Why-lines/mood/illness are real when sampled** (pilot): e.g. زينب — flu contracted month 23 (origin contagion), mood −5, why-line "البحث عن عمل — لا وظيفة له حاليًا" matching her unemployed state; دلال (pilot HONEST) rose to `middle` class on a farm job with why-line naming the farm.

### Pooled character diversity (181 living citizens across 5 kingdoms)

- **Names**: the pool is FIRST NAMES ONLY — `MALE_NAMES` 24 + `FEMALE_NAMES` 16 = **40** (names.ts:1/28; `pickCitizenName`, names.ts:48; there is no surname system). 39 of 40 names used; **178 of 181 citizens share their full name with at least one other citizen**; the most common name (آمنة) is carried by **11** citizens; حليمة and ياسمين by 10 each.
- **Trait vectors**: 5 axes × 3 values = 243 possible vectors; 109 distinct among 181 citizens; **113 citizens (62%) have a trait vector identical to at least one other citizen's**.
- **Appearance**: only **29 distinct appearance keys** (`gender | wardrobeRenderKey`, wardrobe.ts) among 181 citizens — because wardrobes are empty, appearance collapses to a handful of default renders.

## Crisis probes (separate runs, HONEST month-24 mature state: pop 36, sat 50, treasury 0, world gold 6,500)

### (a) 90-day offline return — "offline = survival, not growth": HELD, barely

One `simulateOfflineProgress` call at +90 days (the `MAX_OFFLINE_GAME_DAYS` cap, save.ts/constants.ts): population 36 → 35 (1 death, old_age age 89; **0 births, 0 arrivals**), treasury gold 0 → 0, world gold 6,500 → 6,500, satisfaction 50 → 50, totalMonths 24 → 27. No growth — the rule holds. But: arrears +120 appeared, 9 new illness cases / 17 sick at return, camp_full province events ×3, and production was anything but survival-level: the away report credits **+21,600 fish, +21,600 crops, +43,200 water in 90 days**, taking warehouse food from 312,852 to 352,812 (see §Difficulty/§Overflow: the mature kingdom already held ~313k food for 36 people).

### (b) Famine — 6 months with all food production stripped and food stocks zeroed

Population **36 → 0**. The kingdom does not starve to death — it *walks away*: totals over 6 months = deaths 2, **emigrated 34**, births 0, arrivals 0. Monthly: pop 30 → 22 → 16 → 10 → 4 → 0, a steady −6/month (the `MAX_OFFLINE_POP_DELTA = 6` cap, constants.ts) of pure emigration; satisfaction pinned at the hunger cap 30 (`HUNGER_SATISFACTION_CAP`) while anyone remained, then back to 50 at pop 0. Note: the offline path drove population **below `LEVEL_1_POPULATION_FLOOR = 5` to exactly 0** — the floor that protects the live path (CARELESS TICK probe stops at 5) does not protect the offline path.

## DIFFICULTY CURVE

Method: `tests/audit/sim-difficulty.ts` — the five personas + **CARELESS** (fresh kingdom, default taxes, *no player actions at all*) for 60 monthly steps, recording the first month each pressure fires, plus a day-level TICK probe of a fresh careless kingdom for 30 days. Stage at each first = (level, provinces, owned cubes, pop).

### The opening, day by day (CARELESS, real TICK path, fresh kingdom)

| Day | Satisfaction | Food | Pop | Note |
|---|---|---|---|---|
| 1 | 85 | 20 | 10 | start |
| 2 | 73 | 10 | 10 | food halves |
| 3 | **20** | **0** | 8 | food gone; satisfaction collapses 73 → 20 |
| 4 | 20 | 0 | 6 | hungerFlag on |
| 5 | 20 | 0 | **5** | half the village gone (emigration), floor 5 reached |
| 6–30 | 20 | 0 | 5 | frozen at the floor; treasury still 500 (nothing spends it) |

Mechanism, exactly: a fresh kingdom starts with **20 crops and 0 of every other food, and NO food-producing building** (only palace + houses). Consumption is `FOOD_PER_PERSON_PER_DAY = 1` (constants.ts) × 10 citizens = 10/day, so the entire food stock lasts **exactly 2 days**. Unless the player's first-ever actions — within 2 game days, i.e. 2 real hours — include building a farm/sea AND staffing it, the village starves on day 3, satisfaction falls off a cliff (85 → 20, capped by `HUNGER_SATISFACTION_CAP = 30`… measured 20), and citizens emigrate until the level-1 floor of 5 stops the bleeding.

### First-pressure table (month of first occurrence; "—" = never in 60 months)

| Pressure | GREEDY | HONEST | DECEITFUL | KIND | FIRM | CARELESS |
|---|---|---|---|---|---|---|
| Unmet food need (lastMonthStats.unmetFood > 0) | **1** (14 unmet) | **1** (11) | **1** (1) | **1** (12) | **1** (15) | **1** (5) |
| Any food stock = 0 / total food = 0 | — | — | crops+water 0 at **1** | — | — | **1** (all food + water 0, hungerFlag on) |
| Upkeep due > month's income | **1** (22 vs 10) | **1** (22 vs 3) | 9 (30 vs 26) | **1** (26 vs 0) | **1** (24 vs 6) | **1** (5 vs 0) |
| Satisfaction < 70 | **1** (62) | 9 (50) | **1** (46) | 2 (50) | 3 (50) | **1** (20) |
| Satisfaction ≤ 50 | 6 | 9 | **1** (46, also first <50) | 2 | 3 | **1** (20) |
| Treasury gold = 0 | 12 | 8 | 9 | **1** | 3 | — (never spends) |
| Arrears > 0 (treasury would be negative) | 6 (5) | 9 (20) | 5 (56) | 2 (34) | 3 (48) | — |
| Upkeep partly unpaid | 6 (30 due, 16 paid) | 9 (30/2) | 9 (30/26) | **1** (26/0) | 2 (39/31) |
| First death | 27 (old_age, 63) | 19 (old_age, 83) | 16 (**disease, 38**) | 29 (old_age, 93) | 12 (**disease, age 11**) | 36 (disease, 49) |
| First illness case | n/a* | n/a* | n/a* | n/a* | n/a* | n/a* |
| First emigration / defection | — | — | — | — | — | **1** (5 emigrated) |
| First loyalty/province event | 1 (village_joined ×2) | 1 (×2) | 1 (×2) | 1 (×2) | 1 (×2) | — |

\* Instrumentation caveat: `lastMonthStats.newIllnessCases` read 0/absent for all 6 kingdoms × 60 months on the offline path, yet illness demonstrably occurs on this path — disease deaths at months 12/16/36 above, citizens sampled with active flu, and the 90-day away report states `health.newCases: 9, sickNow: 17`. The stat field is not populated by the offline monthly path; the first-case month therefore cannot be dated from it. First *disease death* (the hard lower bound for first cluster) is month 12 (FIRM).

Other curve facts:
- **No persona kingdom ever emigrated anyone in 60 months** (and `emigrated = 0` over the full 167 months in all five) — defection pressure exists only in the careless/famine collapse path, where it fires instantly and totally.
- The first province event in every played kingdom is *positive* (two villages join in month 1); the first *negative* loyalty signal in normal play never arrived in 167 months.
- After the opening, the curve flatlines: satisfaction sits at its effective 50 plateau for years, treasuries sit at 0 with recurring arrears, and food *over*-production explodes (GREEDY difficulty run: food 6,402 at month 1 → 153,000 at month 12 → +13,310/month flat — offline production has no storage cap and no relation to the 36 mouths it feeds).

### Verdict vs the design intent ("beginning easy and forgiving, teaching until level 3")

**The built game's difficulty curve is a cliff at the very start, then a flat line — the inverse of the intent.**

- **Too early, and a cliff, not a ramp:** the first wall is at **day 3 / month 1**, before any teaching can plausibly land. A new player who spends their first session admiring the world, building a house, or reading panels loses half their village by day 5 (TICK probe: pop 10 → 5, satisfaction 85 → 20). This is not a mistake-punishing mechanic with recovery: it is the *default* outcome of doing nothing, and near-default even for active play — **every** persona, including the food-focused KIND and the balanced HONEST, recorded unmet food need in month 1 (11–15 citizens unmet) and upkeep exceeding income in month 1. The cause is arithmetic, not malice: 20 starting food ÷ 10 citizens × 1/day = 2 days of food, and zero starting production.
- **Bankruptcy is a month-1–3 event, not a mid-game one:** treasuries hit 0 between month 1 (KIND) and month 12 (GREEDY) under *every* active policy, with arrears from month 2–9. Gold doesn't vanish — it drains to palace/bank (conservation holds) — but the player's spendable treasury is empty for essentially the whole 14-year run, so the "economy" the player experiences is permanent insolvency from the first months.
- **Then nothing:** once past the opening, no difficulty ramp exists. Satisfaction never moves off 50, nobody defects, classes never form, population never grows past ~40, and the first province (the mid-game milestone) was reached by only 1 of 5 kingdoms in 167 months — via a seeded land gift, not organic expansion. Death and disease, intended as later pressures, arrive at months 12–29 as background noise, not as a curve.
- Where it *matches* intent: the level-1 population floor (5) genuinely forgives on the live path — a careless kingdom cannot fully die at level 1 in live play. But the same floor is **absent on the offline path** (famine probe: pop → 0), so the forgiveness depends on how the player leaves the game, not on the game's design.

**Headline: a new player can starve the village in the first 2 game days through pure inaction, and can bankrupt the treasury within 1–3 months through ordinary building — while a player who does everything right gets the same satisfaction (50), the same class mix (all unemployed), and the same population (~35) as one who does everything wrong.**

## Acceleration + determinism proof (owner-authorized)

Method: harness-side only — the five kingdoms run as five separate `bun` processes (`SIM_ONLY=<kingdom>`), same `sim-mega.ts` code path, no game logic forked, reimplemented, or approximated; the drive path itself was already headless (no rendering anywhere in the harness).

Proof gate (120 months, all five kingdoms, sequential single-process runs vs parallel-process runs, canonical JSON compared after stripping only the three timing fields):

- **Result: MISMATCH for all 5 kingdoms.** Example HONEST @120: sequential pop 36 (births 19 / arrivals 55 / deaths 48) vs parallel pop 35 (19 / 51 / 45). FIRM @120: 39 (23/59/53) vs 40 (19/61/50). Invariants held in both (world gold identical — 6,500 / 7,500; population-identity residual 0 in both), but citizen-level outcomes diverge.
- **Root cause is engine nondeterminism, not parallelism:** `simulateOfflineProgress` (save.ts, the `runMonthlyProcessor({...})` call at ~line 910) passes **no `rng`**, and the monthly path defaults to unseeded `Math.random` — `citizens.ts:562` (`input.rng ?? Math.random`), `mortality.ts:309` and `mortality.ts:426`, `health.ts:716` (default parameters `rng = Math.random`). The offline entry point exposes no seed parameter, so the nondeterminism **cannot be controlled harness-side**. Two sequential runs of the same kingdom diverge the same way (the sequential 120-month HONEST run also differs from the 167-month run's month-120 snapshot: pop 36 vs 35).
- **Measured speedup (for the record):** sequential total for 5 × 120 months = **872 s** (172.8 + 167.0 + 170.5 + 168.1 + 191.9); parallel batch wall = **837 s** → **1.04×**, negligible on this VM's 1.5 shared CPUs (each parallel process slowed ~4.7×, avg ~6,700 ms/month vs ~1,450).
- **Decision per the gate: acceleration ABANDONED for all trusted results.** Every number in this file comes from single sequential runs (the 167-month run, the crisis runs, the difficulty runs). The parallel outputs were discarded after the compare.

## What BROKE / defects surfaced (summary)

1. Similarity cap: **all 10 kingdom pairs > 69%** (75.2–91.0%) — personas don't differentiate outcomes.
2. Population stagnation ~35 and satisfaction pinned at 50 under all policies for 167 months.
3. Treasury = 0 in all kingdoms; gold conserved but sequestered in palace/bank; citizens hold ~0; no outfits ever bought; classes never rise above `working`.
4. Food system is bimodal: 2 days from starvation at founding, then unbounded offline overproduction (warehouse food 312,852 for 36 people; +13,310/month).
5. Offline path ignores `LEVEL_1_POPULATION_FLOOR` (famine → pop 0) and the offline monthly path doesn't populate `lastMonthStats.newIllnessCases`.
6. Housing: a house can exceed `HOUSE_CAPACITY` (7 residents) via births; most houses sit at 1–4.
7. Provinces: hard ceiling 6 by construction (not 50); organic play reached at most 2, and only with a seeded distant land blob.
8. Engine nondeterminism on the offline path (unseeded `Math.random`, no seed hook) — identical saves do not reproduce identical histories.
9. Graves: 70–86 unburied dead per kingdom when no cemetery is built; nothing in any persona's incentives ever built one.
