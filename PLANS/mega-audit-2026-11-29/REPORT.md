# MEGA AUDIT — Noor Al-Shaab — Internal Report

**Date:** 2026-11-29 · **Tree audited:** `~/workspace/king-of-light-review/repo` @ `f5c90f1` (v5 12/20 + graphics rounds 1–3 integrated; 19 suites / 743 checks green at audit start)
**Commission:** `../mega-audit-brief-2026-11-29.md` — every section binding.
**Method:** 4 parallel workstreams; all tooling preserved as a reusable inspection box in `~/workspace/king-of-light-review/tests/audit/` (see its README). No game source was modified. No rendering is possible in this environment — every visual claim below is from construction (geometry/material/code), never from a screenshot.
**Detail files:** `findings-sim.md` (five kingdoms) · `findings-systems.md` (visibility / visual critic / character depth / bourse) · `findings-text.md` (text & names) · `findings-redteam.md` (penetration test).

---

## 0. Executive summary — the audit in one page

The engine's **accounting spine is excellent** and its **lived game is broken**. Over 5 kingdoms × 167 months (5,010 game days each):

- **Gold drift = 0** in all five kingdoms; **population-cause identity residual = 0** in all five. `transferGold` repelled 10/10 abuse attempts. The offline cap held to the second. This is the most truthful simulation core this project has ever had, and the audit proves it with numbers, not impressions.
- **But the five kingdoms — ruled by five opposite kings (greedy, honest, deceitful, kind, firm) from different starting luck — ended nearly identical.** All 10 pairwise similarity scores **fail the owner's 69% cap** (range **75.2%–91.0%**). Population stagnates at ~35 for 14 years under every policy; satisfaction is pinned at exactly **50** under every policy; every treasury ends at **0**; classes never rise above `working` (middle/rich/investor = 0 everywhere); citizens hold 0–30 gold *in total* per kingdom.
- **The difficulty curve is inverted**: a cliff at **day 3** (a fresh kingdom holds exactly 2 days of food and no food-producing building; a careless player's satisfaction falls 85 → 20 and half the village emigrates by day 5), then a **flat line for 14 years** — no ramp, no mid-game, the first province reached by only 1 of 5 kingdoms and only via a seeded land gift.
- **Scale target split verdict:** 5,000 days ✔ reached by all five (nothing broke). **50 provinces ✘ impossible by construction** — `MAX_PROVINCES = 6` is a hard cap (`provinces.ts:14`) on a 144-cube board with a 10-cube province minimum (144/10 = 14 even uncapped). Max actually reached: **2**.
- **Visibility (the owner's #1 lens):** of 24 systems, **11 visible-in-world, 12 panel-only, 1 nonexistent** (the minister — 0 grep hits in the entire codebase). Everything about a citizen's inner life — personality, needs, class, health, family, marriage, mood — is text in one card. Sick citizens are never sent home or to the clinic (`peopleAgents.ts` illness references = 0).
- **Character depth (the owner's most important item):** skills system = **zero** (1 label string in the whole repo); influence = **zero** (0 grep hits); relationships = kin only, no graph anywhere; the eternal record is a **17-field death certificate** that carries no memories, traits, or class — the citizen's inner life dies with the living object. Of 181 pooled citizens, **62% share an identical trait vector** with another citizen, **178/181 share their full name** (name pool = 40 first names, no surnames), and only **29 distinct appearances** exist — because no citizen in 14 years could afford an outfit (price 15 vs typical wealth 0–2).
- **Text/names:** **36 verified defects** (5 stale, 9 jargon leaks, 11 name divergences, 7 label/number mismatches, 4 monotony evidence rows). Worst: developer Firebase setup instructions (with source-file paths) shown to every player in the default local mode.
- **Red team:** **15 vulnerabilities (2 Critical, 5 High, 4 Medium, 4 Low)** — visa arrivals mint cross-kingdom wealth (+10,000,000,000 measured) and treasury gold is uncapped/unchecked at hydrate (1e12 accepted; Infinity via JSON `1e999`). Against that, **17 defenses genuinely held**, including the entire transfer layer and the offline cap.
- **Determinism gate (owner-authorized acceleration): FAILED → acceleration abandoned.** The offline monthly path runs on unseeded `Math.random` with no seed hook (`save.ts` passes no `rng`; `citizens.ts:562`, `mortality.ts:309/426`, `health.ts:716`), so identical saves do not reproduce identical histories. All trusted numbers in this report come from single sequential runs; parallel outputs were discarded. Measured parallel speedup was 1.04× anyway (1.5 shared CPUs).

---

## 1. Internal review — where the project actually stands

**What was promised vs what exists.** The v5 plan's built half (prompts 1–12) delivered real, verified systems: clock, prayer, gold audit, mortality/eternal record, personality/memory, needs, two production chains, wardrobe, classes, family, inheritance/cemetery, health/disease — plus graphics rounds 1–3 (palace/terrain/citizens, named theme packages, skins store + ممتلكاتي). The audit confirms these systems are *real*: they compute from state, conserve gold, and reconcile population exactly.

**The three structural gaps between the plan's intent and the build:**

1. **The unbuilt half is the visible half.** Prompts 13–20 (refugees, hierarchy, politics, the minister, trade ministry, bourse life, profile/graph, realism pass) are precisely the systems that would put bodies, events, and faces on the existing mathematics. The minister — the owner's corrected flagship design (autonomous cunning AI agent) — has **zero** presence in code (`grep -i minister|وزير src/` = 0). The game today is a truthful engine room with the stage mostly dark.
2. **Dynamics were never balance-tested at life scale.** Every prior harness verified *rules* (conservation, truthfulness, idempotence) over weeks/months. Nobody had run 14 years. At life scale the economy settles into a poverty equilibrium (citizens ~0 gold, treasury 0, gold sequestered in palace/bank sinks), demography settles into a revolving door (~80 arrivals replacing ~80 deaths; births a minor cause), and satisfaction saturates at its 50 plateau where no policy can move it. None of this violates any single rule — it emerges from their composition.
3. **The world is too small for the design's ambitions.** A 144-cube board caps provinces at 6 by construction and plausibly contributes to the ~35-citizen stagnation (11 owned cubes after 167 months under 4 of 5 personas). The post-20 "kingdom width grows, map expands by insertion" design is not an enhancement — it is a precondition for provinces, population growth, and kingdom dissimilarity to be possible at all.

**Locked decisions compliance check (AI-LOG/DECISIONS.md):** day = 1 real hour ✔ (no stale 8-hour string exists anywhere — verified by the text audit); offline = survival not growth ✔ *on the live path* — ✘ **violated on the offline path in famine** (population driven to 0, below the level-1 floor of 5, §3.5); every shown number has a real cause — mostly ✔, with three named violations (ticker invents supply causes, §5 D3; CitizenCard mood is global satisfaction wearing a personal label, §5 D6; warehouse summary promises a nonexistent aura, §5 A3); no war content ✔; bodies do what design says — ✘ for illness (bodies never react), ✔ for prayer/entry/transport; UI not a SaaS dashboard — mixed (Inspector is building-anchored; the TopBar is a global KPI strip that opens bourse/bank/advisor from anywhere, §2).

---

## 2. Visibility classification — «what does the player SEE?»

Full evidence per system: `findings-systems.md` Part A. Summary (24 systems):

| Class | Count | Systems |
|---|---|---|
| **VISIBLE-IN-WORLD** | 11 | Clock/prayer (sky + mosque walks), mortality (bodies removed, graves), production chains (transport sacks walk real routes), wardrobe (partial — 8 of 13 roles excluded from rendering their outfit), inheritance/cemetery (graves + kin visits; the estate transfer itself is panel-only), provinces (dressing, banners, roads), arrivals (camp tents/fire), housing (homes entered/slept in), police (uniformed patrol bodies), private land (owner pennants), theme packages (full reskins) |
| **PANEL-ONLY** | 12 | Gold ledger, personality/memory, needs, classes, family, health/disease, taxes, bank, bourse, advisor, decrees, marriage |
| **INVISIBLE / NONEXISTENT** | 1 | **Minister — does not exist in code at all** |

**The pattern is the finding:** places and things are in the world; persons are in panels. The owner's stated #1 concern — citizens as living people — is exactly the half that never reaches the scene:

- **Sick bodies never move** (Prompt 12's admission, still true): `grep -c illness src/world3d/peopleAgents.ts` = 0. A stage-3 critical patient walks to work pixel-identical to a healthy man; only his output silently drops (`health.ts:511-520`).
- **Mood is invisible**: computed from memories (`decisions.ts:108-121`), shown as two text labels in CitizenCard; mourning and celebrating citizens are pixel-identical; its only behavioural traces are invisible monthly arithmetic.
- **Class is text**: the body wears the *purchase-time wardrobe band* (`types.ts:392-400`), not the current class — a ruined rich man still dresses rich (`wealthClass` in `src/world3d/` = 0 hits).
- **Family is a name list**: no co-walking, no grouping, no marker says whose child a child is.
- **Marriage has no event**: no wedding, no world moment, spouses never visibly interact.
- **The one model to copy exists**: chain transport sacks — colour-coded, route-true, amount-true (`transportVisuals.ts`). The engine already knows how to make a system visible; most systems simply never got that pass.

---

## 3. The five kingdoms — dissimilarity item («عدم التشابه بين الممالك»)

Full data: `findings-sim.md`. Method in one line: five king personas as deterministic monthly policies over **real reducer actions only** (`SET_TAX_POLICY`, `PLACE_THEME`, `BUY_CUBES_BULK`, `BUY_MATERIALS`, `TRADE_RESOURCE`), different starting circumstances per kingdom (starting gold 200–1,500, starting stocks, one seeded distant land blob for FIRM), driven through the game's own offline monthly path. Approximations, stated honestly: no targeted welfare-grant action exists (KIND's generosity = tax `grant` mode only); no bourse-manipulation lever exists for DECEITFUL beyond tax swings; initial citizens all start with wealth 0 in the engine, so the planned citizen-wealth variation changed nothing.

### 3.1 Scale reached vs the owner's targets

| Target | Result |
|---|---|
| ≥ 5,000 game days per kingdom | ✔ **5,010 days (167 months) in all five.** Nothing broke: no exception, no NaN, `citizens.length === population` every month. Cost: ~1.5 s/month at the sustained population (~35) → 245–422 s wall per kingdom. |
| ≥ 50 provinces per kingdom | ✘ **Impossible by construction.** `MAX_PROVINCES = 6` hard cap (`src/game/provinces.ts:14`), province needs ≥10 connected land cubes (`:12`) at Chebyshev ≥4 from existing centres (`:13`), board = 144 cubes (`constants.ts:14-15`). Even uncapped: 144/10 = 14. **Max reached: 2** (FIRM, via its seeded blob); the other four kingdoms never left 1 province and ended with 11 owned cubes (+2 over 14 years). |

### 3.2 End states after 167 months

| Kingdom (persona) | Pop | Treasury | Citizens' gold | Palace | Bank | World gold drift | Satisfaction | Classes (of ~36) |
|---|---|---|---|---|---|---|---|---|
| GREEDY جشع (tax 50%) | 36 | **0** | 16 | 4,174 | 2,010 | **0** | 50 | 29–34 unemployed |
| HONEST صادق (tax 15%) | 34 | **0** | 30 | 5,080 | 1,390 | **0** | 50 | ″ |
| DECEITFUL مخادع (tax swings) | 36 | **0** | 0 | 5,470 | 1,330 | **0** | 50 | ″ |
| KIND طيب (grant 25%) | 36 | **0** | 17 | 5,263 | 1,020 | **0** | 50 | ″ |
| FIRM حازم (tax 30%, builder) | 39 | **0** | 27 | 5,563 | 1,910 | **0** | 50 | ″ |

`middle` / `rich` / `investor` classes = **0 in all five kingdoms**. Population causes over 167 months per kingdom: births 18–25, arrivals 75–92, deaths 70–86, emigrated **0** (outside collapse probes). Reputation did diverge (62–100) — the one number that listened to policy.

### 3.3 Similarity matrix — cap 69%: **ALL 10 PAIRS FAIL**

Composite = unweighted mean of 7 dimensions (class mix, building mix, housing occupancy, economy quintile shares, satisfaction trajectory, culture per-capita, trait means); per-dimension similarity = 1 − normalized L1 distance (formulae in `findings-sim.md`).

| | GREEDY | HONEST | DECEITFUL | KIND | FIRM |
|---|---|---|---|---|---|
| GREEDY | — | **.902** | **.850** | **.910** | **.811** |
| HONEST | | — | **.814** | **.852** | **.805** |
| DECEITFUL | | | — | **.789** | **.770** |
| KIND | | | | — | **.752** |
| FIRM | | | | | — |

Least-similar pair (KIND–FIRM) is still **75.2%** — above the cap. Drivers: class-mix similarity .86–1.00 (everyone unemployed), satisfaction-trajectory .96–1.00 (everyone pinned at 50), culture 1.00 for all pairs except FIRM's. **Opposite tax regimes (50% take vs 25% grant) produce near-identical societies.** The dissimilarity item FAILS — not because personas were weak, but because the systems they steer saturate: satisfaction can't move, classes can't form, land can't expand, population can't grow.

### 3.4 Housing occupancy — the owner's «why is every house 5?»

**Measured answer: no house is at exactly 5 — and one is at 7.** End-state histograms {residents: #houses}: GREEDY {2:1, 3:1, 4:2} · HONEST {1:1, 3:2, 4:1} · DECEITFUL {2:1, 3:1, 4:1, **7:1**} · KIND {2:1, 4:3} · FIRM {1:1, 2:2, 3:2}. Cause: `HOUSE_CAPACITY = 5` (`constants.ts:71`) gates *assignment* of citizens to houses, but births into a household are not capped the same way, so a house drifts past capacity (7 residents) while most houses sit at 1–4 because households are small and houses are plentiful relative to the stagnant population. The owner's *perception* of uniformity is nonetheless understandable: occupancy is an emergent accident of assignment + births, not a designed distribution — nothing in the game *decides* household size by family, wealth, or class, and nothing in the world shows who lives in a house (residents are inspectable only via each citizen's card, not from the house).

### 3.5 Character dossiers — 15 tracked lives (3 per kingdom)

Full tracked data in `findings-sim.md`. The pattern across all 15:

- **All 15 died before month 167** (13 of old age, ages 63–104; 3 of disease). Eternal record, estate and grave records exist for every death (counts match exactly: e.g. HONEST 86/86/86).
- **Job churn**: jobs flip `farm ↔ none` almost every sampling point (one citizen: 16 alternating job entries); class oscillates `working ↔ unemployed` in lockstep. Nobody holds a job steadily, so no career, no seniority, no story accumulates.
- **Wealth**: nearly everyone dies with 0–4 gold. The single real rise in 15 lives: KIND's **دلال** — 0 → peak 156 (month 24) → dies month 65, age 76, estate **39 gold, 100% to her husband**. DECEITFUL's **بدر** rose 0 → 100 by month 6, then collapsed to 0 and died month 45, estate 0 split 7 ways.
- **Wardrobe: empty for every sampled citizen in every kingdom** (`outfits: [], current: -1`) — in 14 years, nobody ever owned an outfit. Appearance collapses accordingly (§3.6).
- **Graves: all 15 dossier graves are UNBURIED** (`cubeId: null`) — no persona ever built a cemetery (it was in no priority list and nothing in the game ever prompted one), leaving **70–86 unburied dead per kingdom** in the registry.
- **Inheritance works mechanically**: shares follow relations with the documented weights, minors' shares go `inTrust: true`, heirless estates go to the palace. The machinery is right; the estates are empty because the lives were poor.
- When sampled mid-life, the truth layer works: e.g. زينب — flu by contagion month 23, mood −5, why-line «البحث عن عمل — لا وظيفة له حاليًا» exactly matching her state. The seeds of character are real; they just never grow into distinguishable lives.

### 3.6 Character diversity (pooled, 181 citizens)

- **Names**: pool = first names only, 24 male + 16 female = **40** (`names.ts:1/28`); no surnames exist. **178 of 181 citizens share their full name with someone**; آمنة ×11, حليمة ×10, ياسمين ×10.
- **Traits**: 5 axes × 3 values = 243 possible vectors; 109 distinct among 181; **113 citizens (62%) have a trait vector identical to another citizen's**.
- **Appearance**: **29 distinct appearance keys among 181 citizens** — because wardrobes are empty everywhere, appearance collapses to default renders.

### 3.7 Crisis probes

- **90-day offline return** (mature kingdom): population 36 → 35 (one old-age death; 0 births, 0 arrivals), gold and satisfaction unchanged — **«offline = survival, not growth» HELD**. But the return also brought arrears +120, 17 sick, and **+64,800 resources produced** — production during absence is anything but survival-level.
- **Famine** (6 months, food production stripped, stocks zeroed): population **36 → 0** — deaths only 2, **emigration 34** at the −6/month offline cap, satisfaction pinned at the hunger cap while anyone remained. The offline path drove population **through `LEVEL_1_POPULATION_FLOOR = 5` to exactly 0** — the forgiveness floor that protects live play does not exist offline.
- **Food bimodality** (the crisis behind both): a mature kingdom held **312,852 food for 36 people**, growing +13,310/month — offline production has no storage cap and no relation to the mouths it feeds; while a *fresh* kingdom is 2 days from starvation (§4). The food system has no middle state.
- **Instrumentation defect**: `lastMonthStats.newIllnessCases` is never populated on the offline path (read 0 across 6 kingdoms × 60 months) despite disease deaths at months 12/16/36 and an away report stating 9 new cases — the stat lies by silence.

### 3.8 Determinism proof (owner-authorized acceleration)

Gate result: **FAILED → acceleration abandoned.** Parallel 5-process batch vs sequential, 120 months, canonical-JSON deep compare: **mismatch on all 5 kingdoms** (e.g. HONEST @120: pop 36 vs 35; births equal, arrivals/deaths differ). Root cause is engine nondeterminism, not parallelism: `simulateOfflineProgress` calls `runMonthlyProcessor` with **no `rng`** (`save.ts` ~:910); the monthly path defaults to unseeded `Math.random` (`citizens.ts:562` `input.rng ?? Math.random`; `mortality.ts:309,426`; `health.ts:716`). The offline entry exposes no seed hook, so it **cannot be controlled harness-side**. Two sequential runs of the same kingdom diverge the same way. Speedup was 1.04× regardless (837 s vs 872 s on 1.5 shared CPUs). **Every number in §3 comes from single sequential runs; parallel outputs were discarded.**

---

## 4. Difficulty curve — measured (owner's question; verdict also in §7.1)

Method: `tests/audit/sim-difficulty.ts` — five personas + CARELESS (fresh kingdom, **no player actions at all**) for 60 months, plus a day-level real-TICK probe of a fresh careless kingdom.

**The opening, day by day (CARELESS):** Day 1: satisfaction 85, food 20, pop 10 → Day 2: 73 / 10 / 10 → **Day 3: satisfaction 20, food 0, pop 8** → Day 5: pop **5** (level-1 floor) → Days 6–30: frozen at 20/0/5. Mechanism, exactly: starting food = **20 crops**; consumption = `FOOD_PER_PERSON_PER_DAY` 1 × 10 citizens = 10/day → **the entire stock lasts exactly 2 days**, and a fresh kingdom has **no food-producing building** (palace + houses only). Unless the player's first-ever acts — inside 2 game days — build *and staff* a farm/sea plot, starvation is the default outcome of inaction.

**First pressure, by month (all six kingdoms):** unmet food need — **month 1 in every kingdom** (11–15 citizens unmet, incl. KIND and HONEST); upkeep > income — **month 1 in 5 of 6**; satisfaction <70 — month 1–9; treasury = 0 — months 1–12 (KIND: month 1); arrears — months 2–9; first death — months 12–36; first defection in normal play — **never in 167 months** (defection exists only in collapse probes, where it is instant and total).

**Verdict vs the design intent (easy, forgiving, teaching until level 3): the curve is a cliff at day 3 / month 1, then a flat line — the inverse of the intent.** Too early: the wall arrives before any teaching can land. A cliff, not a ramp: 85 → 20 in one day. Then nothing: no persona kingdom ever emigrated anyone in 167 months, satisfaction never leaves 50, and the mid-game milestone (first province) was reached by 1 of 5 kingdoms via a gifted land blob. The one genuinely forgiving element — the level-1 population floor of 5 — works on the live path and is **absent on the offline path** (§3.7), so forgiveness depends on how the player happens to leave the game. **A new player can starve the village in 2 days by doing nothing, and bankrupt the treasury in 1–3 months by building ordinarily — while a player who does everything right gets the same satisfaction (50), same classes (all unemployed), and same population (~35) as one who does everything wrong.**

---

## 5. Text / name audit — 36 verified defects

Full table with exact strings and fixes: `findings-text.md`. Counts: **A stale 5 · B jargon leaks 9 · C name divergences 11 · D label/number mismatches 7 · E monotony evidence 4.** `console.*` in `src/` = 0 (nothing can leak via logs). Verified negatives: **no stale «8 ساعات» claim exists** (TopBar correctly says 1 real hour); kingdom/ruler names are properly dynamic; BuildDock/Inspector/panels share the single `STRINGS.themes` registry.

**The 10 worst:**

| # | Location | Defect |
|---|---|---|
| B1 | `SharedWorldOverlay.tsx:184-197` | Developer setup instructions — «أضف إعدادات Firebase في ملف `src/net/firebaseConfig.ts` وطبّق `FIRESTORE_RULES.md`» — shown to **every** player, because `firebaseConfig` is null in the shipped build and local mode is the default. |
| B2 | `worldAuth.ts:100,121,139` → `SharedWorldOverlay.tsx:270-272,335-337` | Raw Firebase SDK `err.message` (English, e.g. `auth/wrong-password`) rendered verbatim in the Arabic UI. |
| A3 | `strings.ts:151-153` | Warehouse summary promises it "supports storage and supply of neighbouring districts" — the mechanic does not exist; `WAREHOUSE_AURA_RANGE`/`WAREHOUSE_GOLD_BONUS` (`constants.ts:63-64`) are dead constants referenced nowhere else. A promise the player will plan around and never receive. |
| D6 | `CitizenCard.tsx:358` vs `peopleAgents.ts:3246,459-472` | The card's "personal mood" is computed from **kingdom-global satisfaction** — every citizen shows the identical mood line at any moment. Only 4 mood strings exist. |
| D3 | `strings.ts:342-346` vs `economy.ts:95-125` | Bourse tickers assert price moves happened «بسبب قلة/وفرة المعروض» — no supply cause is ever computed; moves are mean-reversion + capped pressure + noise up to ±7%. A stated cause that is false (golden-rule violation). |
| A2 | `strings.ts:387-389` | Level-3 modal says rival rulers and the full loyalty system "will appear in the next phase" — both already shipped (world kingdoms, embassies, visas/defection). |
| C5 | `peopleAgents.ts:287,391` | Citizens "prepare/drink coffee" in the café — **no coffee exists in the game**; the product is a generic «مشروب» from crops + water (`chains.ts:292-294`). |
| C1 | `strings.ts:36,67` vs `strings.ts:100`, `chains.ts:293-294,813` | `crops` is «الخضروات» in the registry but «محاصيل» in café texts — the blocker literally tells the player «ازرع المحاصيل», a crop no build button is named after. |
| D5 | `MarketOverlay.tsx:512,541` vs `worldBourse.ts:25-29` | Listings last "30 يوم عالم" — a world day is a real UTC 24h; every other «يوم» in the game is 1 real hour. Actual duration: 720 game days. «يوم عالم» is never explained. |
| B5 | `PalaceOfficesOverlay.tsx:1258-1259` | Visa history falls back to rendering the raw Firebase **UID** as if it were a kingdom's name. |

**Structural note:** every Category-C divergence traces to **one** second hardcoded name table — the speech tables in `peopleAgents.ts` (grand_market «السوق الكبير» vs registry «سوق المدينة», oil «نفط» vs «بترول», jeweler, etc.). Generating speech from the registry closes most of C in one fix. Also C11: the store UI calls the feature «الأسكنات» (a misspelled transliteration of the dev word "skins") while its own registry calls it «حزم المظهر».

---

## 6. Red-hat penetration test — 15 vulnerabilities, 17 defenses held

Full reproductions: `findings-redteam.md` (harnesses `tests/audit/red-01…red-05`). Baseline world gold 6,500.

| ID | Severity | Vulnerability (evidence) |
|---|---|---|
| RED-02 | **Critical** | Visa arrivals mint cross-kingdom wealth: 10 forged snapshots × 1e9 → **+10,000,000,000 world gold** via a legitimate action; `sanitizeCitizenSnapshot` (`visas.ts:59`) caps wealth only at ≥0, and the sender's own client authors the snapshot. |
| RED-01 | **Critical** | Treasury gold uncapped/unchecked at hydrate: `1e12` accepted verbatim; `Infinity` (JSON `1e999` passes both load guards), `NaN`, string gold all survive — `gameState.ts:699` is only `Math.max(0, saved.gold)`. Same pattern: arrears, dailyShopGold, inflationIndex. |
| RED-04 | High | Forged cubes fully trusted: all 144 cubes `owner:'player'` + grand_market ×2 → **144/144 owned, 144 grand markets** post-hydrate; bank cubes at ask-price 1; cube id 99999/row 999 accepted. No cube sanitizer exists. |
| RED-03 | High | Cloud-sync actions mint on payload trust: `COLLECT_MARKET_CLAIMS` ×5 → **+500,000**; `RETURN_MARKET_STOCK` created **100,000 fish from nothing** (no escrow field exists); `APPLY_MARKET_PURCHASE` grants full qty for `buyerPays: 0`, underpayment silently clamped. |
| RED-07 | High | Population forgery DoS: `population = Infinity` → **hydrate never returns** (killed at 240 s); `population = 10000` → 8,006 ms (quadratic — `findEligibleBirthCouple` rebuilds full maps per added citizen, `citizens.ts:685/464`) and invents 9,990 citizens. |
| RED-05 | High | Warehouse unsanitized at hydrate: negative / Infinity / 1e12 / **string** quantities survive (`gameState.ts:698` verbatim passthrough). |
| RED-06 | High | Citizen duplication ×50 multiplies wealth ×50 (dedup reassigns ids, keeps each copy's wealth); single-citizen wealth `1e308` accepted — no per-citizen cap. |
| RED-08 | Medium* | Package ownership forgeable in save; applied `packageId` is never re-checked against ownership at hydrate/render (guards exist only at dispatch, `gameState.ts:2534/2553`) — outfit palette unlocks without owning. *Medium only because `TESTING_FREE = true`, prices 0 — **latent Critical the day paid packages ship.** |
| RED-09 | Medium | `day`/`totalMonths` forgery bypasses the offline cap for all month-derived systems (ages, mortality, trusts, loans): `totalMonths = 1e9` kept verbatim; never cross-checked against `lastSavedAt`. |
| RED-10 | Medium | Prices unvalidated at hydrate and in `SYNC_WORLD_BOURSE` (fish = 1, 1e9, goldOre = −5 all survive); `inflationIndex` trusted, not recomputed. |
| RED-11 | Medium | Forged palace gold + heldEstates (1e12 both) defeats the trust cap → a 5e8 inheritance trust survives — a laundering path from forged palace gold into legitimate-looking citizen wealth. |
| RED-12 | Low | `BUY_MATERIALS` accepts fractional quantities → fractional stock (no mint; drift 0). |
| RED-13 | Low | `hydrateGameState` **throws** on `warehouse: null` / `cubes: "x"` instead of degrading (storage entry points are guarded; the `APPLY_CLOUD_SAVE` reducer path is not). |
| RED-14 | Low | Uncapped inert fields: `villagesJoined: 999`, `nextCitizenId: 1e12`, ledger `amount: 1e12`, forged bank-loan records — integrity noise, no payout path found. |
| RED-15 | Low | Offline cap is per-session and keyed to forgeable `lastSavedAt`: 12 chained calls → day 1 → 1,081 (each call individually legal). |

**Defenses that held (17, all measured)** — the strongest part of the codebase: `transferGold` **10/10 abuses repelled** (negative/NaN/Infinity/fractional/self/over-balance/forged shares; world gold 6,500 constant throughout); offline elapsed cap **exact** (`MAX_OFFLINE_SECONDS = 324,000`, `constants.ts:47`; 10 years → 90 days, gold unchanged); clock rollback yields nothing; **bourse arbitrage does not exist** (sell = 0.7× buy; 50 round-trips → drift exactly 0); satisfaction is recomputed, never trusted (forged 999 → honest 85); estate double-settlement failed (forged estates are inert history; duplicates deduped); trust guards sound on honest inputs; chain stores capped at 40/good and key-validated; no prototype pollution; 100k junk arrays handled in ms; visa replay deduped; private-owner forgery stripped. **Pattern: the per-field sanitizers for citizens/inheritance/clock are genuinely well-built — the holes are the account-level fields nobody wrote a sanitizer for (gold, warehouse, prices, bank, cubes, population) and the reducer's trust of cloud-sync amounts.**

---

## 7. Persona verdicts — six separate judgments on the same evidence

### 7.1 THE PLAYER — «did I love it?»

I wanted to. The premise — rule people, not armies; watch a village become a kingdom — is genuinely fresh, and the parts that are *in the world* are the parts I remember: sacks walking real routes from farm to mill, graves appearing with names on them, the palace at golden hour, switching my whole kingdom Pharaonic from the store. When the game shows me something, it works.

But my honest session log is this: I founded my village, admired it, built a house — and by day 3 my people were starving (85 → 20 satisfaction) because the game gave me 2 days of food and no farm, and never told me that was the real first mission. **The beginning is not easy; it is the hardest moment in the game, and it arrives before the teaching does** (full measurement in §4). If I survive the opening, the game then stops pushing back entirely: for 14 years my satisfaction never left 50, my treasury sat at 0 no matter what I did, my people stayed poor and unemployed whether I taxed them at 50% or granted them 25%, and nobody ever left, rebelled, got rich, or dressed differently. I played five different kings in the simulation and got the same kingdom five times.

What I would actually use repeatedly: building production chains and watching them run; the packages/store (real, visible, mine); checking who died and what they left. What I would stop opening: the bourse (a random walk with 1 day of memory and a ticker that lies to me about why prices moved), the citizen card's mood line (the same sentence on every face), and the class panel (a label for a ladder nobody climbs). **Verdict: I did not love the game I played — I loved the game it keeps almost becoming. The engine respects my intelligence; the experience does not yet respect my time.** Fun is not missing because systems are missing; it is missing because my choices stop mattering after month 1.

### 7.2 THE VISUAL CRITIC — «what do the eyes get?» (construction evidence; §2 + `findings-systems.md` Part B)

Judgeable from construction, and I settle these: the palace is built like a landmark (~900–1,400 triangles, god-ray rig, animated night windows) while the house is a 6-mesh box assembly (~100 triangles) — the most-seen building in the game got the least geometry. Buildings are fully procedurally textured (36/36 library materials carry maps); **citizens are flat colour** (72 materials, 1 map) — the people are the least-rendered objects in their own game. The famous scale complaint has a precise address: citizen:house-apex is a healthy ≈1:1.85, but the **door top reaches only 66% of an adult's height** and the Pharaonic house silhouette ratio collapses to ≈1:1.27 — citizens don't look too big for the house; they look too big for its *door and eaves*, and they enter by shrinking to 5%, which reads as a cartoon trick in a game that wants Stronghold gravity. The lighting rig is complete on paper (ACES, PCFSoft shadows, PMREM, shader sky dome, continuous sun/moon cycle) and the no-grid rule is structurally enforced — the terrain code *cannot* draw a tile border. The Pharaonic package is one coherent material language (sandstone/lapis/turquoise/gold, shared ornaments) — but its coherence is bought by suppressing every citizen's individual wardrobe while active, so a themed kingdom's people become uniform. The TopBar is measurably a dashboard: 341 lines, 8 buttons, a dozen simultaneous readouts — the single most SaaS-like surface, violating the owner's own rule in the same build where the Inspector honours it.

What I **cannot** judge from here and will not pretend to: whether citizens read as too big *in motion* at the real camera framing; whether flat-colour people against textured buildings read as charming or cheap at play distance; whether the god-ray crown reads as majesty or as a pasted effect; night readability; terrain blend quality at borders; walk-cycle stiffness. Those seven things need the owner's eyes in the preview — they are listed, not guessed.

### 7.3 THE EXPLOIT HUNTER — «where does it break?»

I broke it in the places nobody wrote a sanitizer for, and failed to break it in the places somebody did. My two Criticals are not exotic: type `1e12` into the save's gold field (or `1e999`, which JSON parses to Infinity and both load guards wave through on a `typeof` check) and the treasury is yours; send yourself ten visa arrivals carrying 1e9 each — a *legitimate* action, no save editing — and ten billion gold walks into the world economy, because the snapshot's wealth is capped only at "not negative" and the sender's client is its author. The map is forgeable wholesale (144 grand markets by morning), the warehouse takes negative and string quantities, `population = Infinity` hangs the game forever, and the cloud-sync actions pay out whatever amounts the payload claims — the market has no escrow, so returned stock is created from nothing. And yet: I could not mint a single coin through `transferGold` in ten attempts, could not arbitrage the bourse in fifty round-trips, could not double-settle an estate, could not pollute a prototype, and the offline cap is exact to the second. **This codebase is not careless — it is uneven: a bank vault door on the transfer path, and the account ledger left in an open drawer.** Fix order is in §8; the visa hole is first because it is the only one that injects value into *other players* through the front door, today.

### 7.4 THE MATHEMATICAL ACCOUNTANT — «do the numbers cohere?»

The ledger spine is the best-audited part of this game and I certify it: world gold conserved to the coin over 5 × 167 months (drift 0), population identity exact (residual 0), every transfer path I attacked balanced. But conservation is not the same as an economy. Three structural defects: **(1) Sequestration.** Gold migrates one-way into the palace (4,174–5,563) and bank (1,020–2,010) sinks while citizens hold ~0 and treasuries sit at 0 — the circulating medium stops circulating, so prices, wages, and classes have nothing to work with; citizens cannot buy a 15-gold outfit in 14 years. **(2) Unbounded production against bounded mouths.** Offline production has no storage cap and no demand coupling: 312,852 food for 36 people, +13,310/month — while the same system gives a *new* kingdom exactly 2 days of food. Supply is either famine or infinity; there is no inventory economics in between. **(3) The bourse is noise wearing a suit.** Prices follow `next = prev + (base−prev)×10% + prev×(clamp(−netSold×0.004, ±6%) + noise ±3.5–7%)` (`economy.ts:93-100`): the only deterministic force is 10%/day mean-reversion to base; the noise is the same size as the maximum real signal; volume is tracked for exactly one day and displayed nowhere; price history is exactly **1 day** deep. No honest advice can be built on a 1-day horizon — which is why the ticker's invented supply stories (§5 D3) are not a wording bug but a mathematical one.

**Price-advice rule (proposal, grounded in the actual formula — `findings-systems.md` Part D.3):** add a 7-day price ring buffer per resource (the only new state needed; daily volumes already exist). At each rollover compute `D = price / base` (the engine's own anchor) and the 7-day stock trend `ΔS`. **D ≤ 0.90 and ΔS ≥ 0 → advise buy/hold** (reversion makes a rise the mechanical expectation); **D ≥ 1.10 and price up >5% over 7 days and ΔS > 0 → advise sell into strength**; **ΔS rising 3 straight rollovers while price falls → advise gradual sell, never max** (your own selling feeds the −6% pressure term); **otherwise → hold, and say why**: within ±10% of base, noise (±7%) exceeds any signal. The advisor must print that honesty note with the advice — a rule that claims more precision than the formula contains would violate this game's own truth law.

### 7.5 THE PHILOSOPHER — «is it just? does it cohere?»

The game's founding law — *nothing happens without a cause* — is honoured in its accounting and violated in its meanings. Three incoherences, in ascending order of depth. **First, false attribution:** the ticker states causes that were never computed (dice reported as supply), and every citizen's card states a personal mood that is the kingdom's average — small lies, but they are lies *in the player's face*, in a game whose entire identity is that shown words are true. **Second, consequence collapse:** the kind king and the greedy king produce the same satisfaction, the same classes, the same poverty. A simulation where opposite choices converge is not neutral — it teaches the player that his moral character is decoration. The owner's dissimilarity demand is, at root, a fairness demand: outcomes must be *caused* by the ruler he chose to be. **Third, the erased person:** a citizen lives with traits, memories, opinions, and a family — and at death the game keeps 17 fields: name, dates, cause, estate. His memories are deleted with his body; his "book" cannot be written because nothing of his life was kept. A game about ruling *people* currently treats a person as fully real only while he is economically active. That is the deepest incoherence, and it is also the owner's own stated fear — citizens as numbers — confirmed in the data model. On justice inside the mechanics: inheritance weights are documented and applied consistently; trusts protect minors honestly; the level-1 floor forgives the new player *live* but abandons him *offline* — the same act (closing the game) is judged by two different mercies depending on the code path, which is the definition of an incoherent rule.

### 7.6 THE STRATEGIST — «what should exist next?»

The asset here is rare: a truthful, conserved, cause-tracked simulation core that most management games never build. The strategy is to spend it on *legibility and divergence*, in this order. **(1) Make the core reproducible:** give the offline/monthly path a seeded RNG hook. Today identical saves diverge — that blocks balance testing, bug reports, support, and every future audit (this one had to discard its parallel runs). It is a small change with compounding returns. **(2) Build the character spine before more systems:** per-profession skills that grow with practice and multiply production (the tools reference already defines skill × tool quality — only the skill half is missing), per-citizen influence aggregated into reputation (reputation today ignores the citizens it claims to summarize), peer relationships beyond kin, and an eternal record that keeps a life summary. Prompts 19's profile/graph then becomes a *display* of existing truth instead of new invention. **(3) Turn the advisor into the AI chief-of-staff the owner wants:** he already computes upkeep, shortages, and deaths — give him the price-advice rule (§7.4), a treasury forecast ("at this burn rate the treasury empties in month N"), and a divergence diagnostic ("your people are poor because wages pool in the palace — here is the valve"). Every advisor sentence must cite the number it came from, per the truth law. **(4) Fix divergence at the saturating systems, not at the personas:** satisfaction's 50-plateau, wage circulation, and land expansion are the three valves that decide whether different kings get different kingdoms; the 69% cap is un-meetable until they move. **(5) Treat world size as a roadmap gate:** provinces (cap 6), population (~35), and dissimilarity all hit the 144-cube ceiling — the post-20 map-expansion design should be pulled *forward* in priority, because three headline systems are waiting on it. **(6) Sequence the minister (Prompt 16) after skills/influence exist** — an autonomous minister needs citizens with measurable skills and influence to reason about, or he will be another panel with opinions. And protect the testing era: RED-08 must be closed *before* any priced package ships, while it is still one `if` in a sanitizer.

---

## 8. Prioritized fix list

Ordered by the owner's priorities: **visibility first, dissimilarity second, exploits third** — then difficulty/dynamics, text quick wins, and foundations. Size: S ≤1 day · M ≈2–4 days · L ≈1–2 weeks of build-prompt work.

### Tier 1 — VISIBILITY (make the inner life reach the scene)

| # | Fix | Where | Why | Risk | Size |
|---|---|---|---|---|---|
| V1 | Sick citizens go home / to the clinic in the agent layer; visible illness state (pace, posture, clinic queue) | `world3d/peopleAgents.ts` (illness refs today: 0) driven by `game/health.ts` illness state | Health is a 1,253-line system no player can see; bodies currently contradict the data (stage-3 patient walks to work) | Agent state-machine churn — follow the Prompt 7 transport precedent (data-first, sack-style markers first) | L |
| V2 | CitizenCard mood = the citizen's own mood; mood visible in world (icon/posture/pace tint) | `CitizenCard.tsx:358`, `peopleAgents.ts:3246,459-472` → use `decisions.ts computeCitizenMood` | Fixes text defect D6 (a false personal label) and the invisible-mood gap in one move | Low — the true value already exists | S |
| V3 | Body wears *current* class, not purchase-time band (re-render wardrobe on class change) | `world3d/peopleAgents.ts:922-948`, `types.ts:392-400` | A fallen rich man dressing rich is a visible lie; class becomes readable at a glance | Rebuild-wave cost on class flips — classes change monthly at most | M |
| V4 | Family presence in the world: household members share home hours visibly, children identifiable with parents (home grouping, surname — see S1) | `peopleAgents.ts` routing + `game/family.ts` view | Family is currently a name list; the scene must show whose child a child is | Routing complexity at home time | M |
| V5 | Inheritance moment in the world: settlement staged (heirs at the house, pennant/ownership change visible), not only card text | `game/inheritance.ts` events → `world3d` (pennant system exists, `WorldEngine.ts:1879-1900`) | The estate transfer is the game's most dramatic legal act and currently happens invisibly | Event-queue plumbing | M |
| V6 | Eternal record keeps a life: at death, snapshot traits, top memories, class history, opinion into `DeceasedRecord` + a readable «book» view at the grave/record | `game/types.ts:593-620`, mortality pass, `PalaceOfficesOverlay` eternal tab | The owner's «his book» is impossible today — memories are deleted with the body (§7.5) | Save size grows modestly (bounded: top-N memories) | M |
| V7 | Advisor presence + decrees made visible (advisor figure at the palace; decree effects shown on the world they change) | `components/AdvisorOverlay.tsx`, `game/decrees.ts` | Advisor is a modal, decrees are a tab; both should live in the palace scene per the natural-building rule | Scope creep — keep to presence + one visible effect per decree | M |
| V8 | Door/eaves scale pass: raise house door to ≥85% of adult height, lift eaves; Pharaonic house silhouette ratio toward 1:1.85 | `world3d/buildings.ts:2023-2027,1260-1280` | The measured root of «citizens too big» (door = 66% of height); kills the shrink-to-5% entry trick's cartoon feel | Touching every house variant; visual verdict is the owner's | S |

### Tier 2 — DISSIMILARITY (different kings → different kingdoms; cap 69%)

| # | Fix | Where | Why | Risk | Size |
|---|---|---|---|---|---|
| S1 | Surnames + widened name pool (family names inherited via Prompt 10 links; pool 40 → hundreds combinatorially) | `game/names.ts`, citizens/family | 178/181 citizens share a full name; no fix to "different people" survives a 40-name pool | Name-genesis for existing saves (assign on hydrate) | S |
| S2 | Trait generation variance: widen axes (continuous or 5-step traits) for *new* citizens; keep 3-step display bands | `game/personality.ts`, `citizens.ts` genesis | 62% of citizens share an identical trait vector — the vector space (243) is smaller than a mature population | Balance of every trait consumer must be re-checked | M |
| S3 | Unsaturate satisfaction: find and fix why satisfaction pins at 50 under all policies (audit the satisfaction composition + caps) | `game/people.ts` satisfaction path | Satisfaction-trajectory similarity .96–1.00 is the single biggest similarity driver; until it moves, no persona can matter | Economy-wide rebalance; anchor 85 must survive | L |
| S4 | Citizen money circulation: wages/spending valves so citizens can hold wealth, buy outfits, and form classes (palace/bank sequestration release valves) | `game/spending.ts`, `payroll.ts`, bank/palace sinks | Classes = 0 above `working` in 14 years; wardrobe economy dead (0 outfits ever bought); dossiers are all poverty stories | Inflation risk — conservation harness must stay green | L |
| S5 | Job stability: hiring persistence so jobs stop flipping farm↔none monthly (tenure, firing cost/cooldown in labor matching) | `game/laborOffice.ts` / monthly matching | Job churn erases careers — a precondition for skills (F1) and for any life story | Labor-market responsiveness to real closures | M |
| S6 | Province ceiling decision: raise `MAX_PROVINCES` and/or pull the post-20 map-expansion design forward; state honestly that 50 provinces needs a bigger board | `game/provinces.ts:14`, `constants.ts:14` | 50 provinces is impossible by construction today (cap 6; board 144); three headline systems wait on world size | Board growth touches pathing, camera, saves | L |
| S7 | Starting-circumstance variance as a designed new-game feature (luck in endowments/events, never rigged outcomes) | new-game genesis | The brief's luck element currently exists only in this audit's harness, not in the shipped game | Fairness perception — variance in circumstances only | M |

### Tier 3 — EXPLOITS (red-team order)

| # | Fix | Where | Why | Risk | Size |
|---|---|---|---|---|---|
| E1 | **RED-02**: cap carried wealth in `sanitizeCitizenSnapshot` + bind snapshot wealth server-side to the departure record | `game/visas.ts:59`, Firestore rules | Critical — mints into *other players'* economies through a legitimate action (+1e10 measured) | Multiplayer compat | M |
| E2 | **RED-01/05/11**: one `cleanAmount` pass (finite → floor → cap) over gold, arrears, warehouse, palace, bank, prices at hydrate + offline restore | `game/gameState.ts:698-711`, `save.ts` | Kills 1 Critical + 2 High + 1 Medium at one choke point | Must not break honest saves — suite sweep + roundtrip tests | S |
| E3 | **RED-04**: real `sanitizeCubesOnHydrate` (owner/theme whitelists, id/row/col forced from index, palace uniqueness) | hydrate pipeline (new), `bank.ts:116` | Forged map (144 grand markets) poisons every derived system | Legacy saves with legit odd states — whitelist from THEMES registry | M |
| E4 | **RED-07**: population finite-check + cap by real housing capacity; hoist `findEligibleBirthCouple` maps out of the growth loop | `gameState.ts:467`, `citizens.ts:464,683-685` | `Infinity` hangs the game forever; quadratic reconcile is also a *legit* large-kingdom cost | Cap must exceed any honest population | S |
| E5 | **RED-03**: market escrow in state (`reservedByResource`); purchase rejects when cost > gold instead of clamping | `gameState.ts:2608-2753` region | Cloud-sync actions currently pay payload claims with no local proof (100k fish from nothing) | World-market flow changes — test against Firestore contract | M |
| E6 | **RED-06**: wealth-conservation invariant in citizen sanitize (sum ≤ save's declared total; clones of a duplicated id keep first copy's wealth only) + per-citizen cap | `game/citizens.ts` sanitize | Duplication ×50 = wealth ×50 today | Edge: honest saves whose declared total is stale | S |
| E7 | **RED-08**: sanitizer drops applied package/overrides not in sanitized `ownedPackages` | `themePackages.ts` sanitize | One `if` today; a payment bypass the day paid packages ship | None while TESTING_FREE | S |
| E8 | **RED-09/10/12/13/14/15** batch: cross-validate `day`/`totalMonths` vs elapsed; clamp prices to `PRICE_BANDS` + recompute inflation; floor BUY_MATERIALS quantities; make `hydrateGameState` total (never throws); clamp inert fields; bound `advanceClock` | cited locations in `findings-redteam.md` | Medium/Low hygiene; several are one-liners at known locations | Low | M |

### Tier 4 — DIFFICULTY & DYNAMICS

| # | Fix | Where | Why | Risk | Size |
|---|---|---|---|---|---|
| D1 | Forgiving opening: starting food ≈ 10 days (or a staffed farm/sea plot in the founding layout) + first-session teaching that names food as mission one | genesis constants, founding layout, objectives | The day-3 starvation cliff (§4) is the first experience of the game; intent says easy + teaching to level 3 | Must not remove early agency — keep consumption pressure from ~day 10 | S |
| D2 | Offline path respects `LEVEL_1_POPULATION_FLOOR` | offline monthly path | Famine offline → pop 0 while live play floors at 5; forgiveness must not depend on the exit path | None — aligns two paths to one rule | S |
| D3 | Offline production/storage sanity: warehouse caps per good (or production coupled to population demand) | offline production, warehouse | 312,852 food for 36 people destroys scarcity, prices, and the famine mechanic itself | Legit stockpiling must remain possible within caps | M |
| D4 | Treasury dynamics: month-1 upkeep > income under every policy (upkeep 22–26 vs income 0–10) — rebalance A2 ramp (grace/scale-in by kingdom age) | upkeep (Prompt 9 A2), tax/income | Bankruptcy in months 1–3 by ordinary building is the second wall of the inverted curve | Rebalance must keep late-game upkeep meaningful | M |
| D5 | Populate `lastMonthStats.newIllnessCases` on the offline path | offline monthly path | A shown stat that is silently always 0 is a truth-law violation | None | S |
| D6 | Cemetery prompt: advisor line + objective when unburied dead accumulate (e.g. >10) | `game/advisor.ts`, objectives | 70–86 unburied dead per kingdom; no system ever suggests the building that exists for them | None | S |

### Tier 5 — TEXT / NAME QUICK WINS (from §5; full table in `findings-text.md`)

| # | Fix | Where | Size |
|---|---|---|---|
| T1 | B1: replace Firebase setup instructions with a player sentence; move file paths to a comment | `SharedWorldOverlay.tsx:184-197` | S |
| T2 | B2: map SDK error codes to Arabic player messages; never render `err.message` | `net/worldAuth.ts` | S |
| T3 | A3: warehouse summary — implement the aura or rewrite the summary to the truth; delete dead constants | `strings.ts:151-153`, `constants.ts:63-64` | S |
| T4 | D3: ticker drops invented supply causes (or computes from the pressure term only when it dominates) | `strings.ts:342-346`, `economy.ts:36-47` | S |
| T5 | Generate citizen speech building-names from `STRINGS.themes`/`STRINGS.resources` (closes C1–C5, C10: coffee, السوق الكبير, محاصيل…) | `world3d/peopleAgents.ts:237-397` | M |
| T6 | C11: rename «الأسكنات» → «حزم المظهر» in store/possessions UI | `PalaceOfficesOverlay.tsx`, `Inspector.tsx:1328` | S |
| T7 | A1/A2: delete «قادم/قريباً» promises for shipped/absent systems (hotel guests, level-3 modal) | `strings.ts:176,387-389`, `Inspector.tsx:406` | S |
| T8 | D1/D2/D4/D5/D7 label corrections (food 45%, variety rule, 70% floor caveat, «يوم حقيقي», mosque +30 wording) | `strings.ts` + cited panels | S |

### Tier 6 — FOUNDATIONS (the character spine + reproducibility)

| # | Fix | Where | Why | Risk | Size |
|---|---|---|---|---|---|
| F1 | Skills system: per-profession skill per citizen, grows with months worked, multiplies pace via the existing `combinedPaceFactorForWorkers` (skill × tool quality per the tools reference) | new `game/skills.ts` + `health.ts:539-549` composition, CitizenCard section | The owner's most important item; today day 1 = day 500 at the mill (§C.1) | Pace rebalance across both engines | L |
| F2 | Influence + reputation aggregation: per-citizen influence (class, office, wealth, family size, memories of note) summed into kingdom reputation alongside satisfaction drift | new computation in `people.ts:270-300` path | Reputation currently never reads a single citizen; the owner's «influence → kingdom reputation in the world» has no substrate | Reputation gates (visas, joins) must be re-tuned | L |
| F3 | Peer relationships: friend/rival affinities between citizens (from shared work/venue/prayer contact), displayed as the profile's relationship circle | `game/personality.ts` extension, CitizenCard | Only kin links exist today; no circle can be drawn from spouse/parents alone | Data growth per citizen — cap affinities | L |
| F4 | Seeded RNG hook for the offline/monthly path (thread `rng` through `simulateOfflineProgress` → `runMonthlyProcessor`) | `game/save.ts`, `monthlyProcessor.ts`, `citizens.ts:562`, `mortality.ts`, `health.ts` | Determinism gate failed (§3.8): identical saves diverge; blocks balance testing, support, and all future audits | Must default to current behaviour for live play | M |
| F5 | Bourse memory: 7-day price ring buffer + volume display + the §7.4 advice rule in the advisor | `game/economy.ts`, `BoursePanel.tsx`, `advisor.ts` | The bourse is untradeable as shown (1-day memory, hidden volume, lying ticker) | Advice must carry its honesty note | M |

---

## 9. What this audit could NOT verify — stated plainly

1. **Nothing visual was rendered.** All graphics judgments are from construction (geometry counts, material tables, code paths). The seven preview-only questions are listed in §7.2 — perceived scale in motion, flat-colour citizens at play distance, god-ray readability, night balance, terrain blending, package feel, walk-cycle believability. The owner's eyes in the preview are the only instrument for these.
2. **Human fun was not measured.** The player verdict (§7.1) is an evidence-based judgment from simulation behaviour and system inspection, not from human playtesters. No stranger has played this build for this audit.
3. **Real-device performance is unknown.** Sim timings are VM timings on 1.5 shared CPUs (and the population the engine sustains, ~35, is far below the "thousands of citizens" stress the brief imagined — the engine never produced a population large enough to stress; that absence is itself reported in §3).
4. **Multiplayer was tested at the trust boundary, not at scale.** RED-02/RED-03 were proven with reducer-level reproductions against the shipped client logic and the Firestore rules as documented in-repo; no live two-account Firebase session was run.
5. **The 5,000-day runs are single sequential samples.** Because the offline path is nondeterministic (§3.8), the similarity matrix and end states are one honest sample per kingdom, not a distribution. Invariants (gold drift 0, identity residual 0) held in every run including the discarded parallel batch; citizen-level outcomes vary run to run.
6. **Prompts 13–20 do not exist yet** — findings about the minister, politics, hierarchy, and the full bourse/profile systems are findings of *absence*, measured against the owner's locked designs, not defects in built code.

*End of report. Detail evidence: `findings-sim.md` · `findings-systems.md` · `findings-text.md` · `findings-redteam.md` · harnesses: `~/workspace/king-of-light-review/tests/audit/`.*
