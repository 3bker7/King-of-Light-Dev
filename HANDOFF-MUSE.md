# HANDOFF-MUSE.md — King of Light (نور الشعب / Noor Al-Shaab)

Written 2026-12-04 (night) for Muse, or any engineer or agent who has never seen this project. Ahmed asked for a full account of everything built and decided so work can continue without asking anyone. This file was assembled from the repository itself (all 60 remote branches, 167 commits, 44 pull requests, docs/, AI-LOG/, tests/) and from a fresh check run on 2026-12-04. Where something is not verified, it says so.

Repo: https://github.com/3bker7/King-of-Light (public). Default branch: `main`.

Read this first, because it is the biggest trap: **`main` is far behind the real work.** The latest development lives in a single stack of 44 open draft pull requests. The tip of the stack is branch `feat/king-revenue` (PR #44). `main` has the Chain Step 1-4 game plus an archive of plans, tests and logs. Nothing in the stack is merged. Ahmed's rule: branches and draft PRs only, never push to `main` for game work, no force push.

---

## 1. What the game is, and what Ahmed wants (his terms)

- Name: نور الشعب (Noor Al-Shaab), English "King of Light". Arabic-first, right-to-left UI.
- A continuous, persistent kingdom-economy building game on a desert cube map. The player is the king. He builds seas, farms, houses, mines, workshops, shops, and rules a living population of citizens. Citizens are people with traits, families, jobs, moods, memory and real decision logic, not numbers.
- Visual-first living world in 3D (three.js). The UI serves the scene. It must not feel like a SaaS dashboard.
- Conquest is by good governance. No war, no weapons, no army. Citizens defect to the better ruler. Enmity is economic only (sanctions, markup).
- Halal mechanics are a design law: qard hasan loans (no riba), exact faraid inheritance, zakat, shuf'a, no gharar in contracts.
- Offline = survival, not growth. Growth needs the king present and deciding.
- Every number shown must have a real cause. No decorative text, no fake numbers. Money is conserved exactly (silver and gold meters drift by zero in simulation). No minting from nothing.
- No pay-to-win.
- Ahmed's philosophy for the economy (docs/DESIGN_PHILOSOPHY.md): supply and demand and a relationship network drive everything, including characters. "No fixed predictable answers": decisions are sampled with logged reasons, not scripted. A mechanic that cannot be measured in the simulation does not ship.
- Ahmed's rules for working on it: branches and draft PRs only, never main, no force push, goldens only deliberately with a logged reason, minimal docs, always say measured versus inferred.

Naming warning for the reader: the earlier architect/verifier agent is called بيرو (Bero) and "Muse" in AI-LOG, and "Mouse" in the English docs written later (MOUSE_REVIEW_LOG.md, docs/MOUSE_BRIEFS.md). Ahmed writes it as موس. They are the same collaborator role. "Instinct Agent", "Instinct Assistant" and "Ahmed's assistant" in the git history are the agents that built the work after 2026-12-03.

## 2. Stack, run, build, test

- React 19 + TypeScript + Vite 8 + three.js 0.187 + Tailwind 4. Firebase 13 is installed for the optional online world. `package.json` also lists `@google/genai`, `express`, `dotenv`. Nothing in `src/` calls Gemini.
- Run: `bun install` (primary, `bun.lock`) or `npm install --legacy-peer-deps`. `bun run dev` serves on port 3000. Do not add a second lockfile (`package-lock.json` is gitignored on purpose).
- Typecheck: `npm run lint` (= `tsc --noEmit`). Build: `npm run build` (vite). Vite `base` comes from `VITE_BASE` (default `/`).
- Tests are not vitest-first. The real verification layer is ~84 `tests/*-test.ts` suites run with bun, each printing `RESULT: N passed, M failed`. They import `../repo/src/...`, so you must run `ln -sfn . repo` at the repo root first (the script `scripts/run-suites.sh` does that). Full run takes over 120 s: run in chunks. There is also `vitest.config.ts` and `tests/unit/*.test.ts` (4 files) for vitest.
- Simulation harness: `tests/audit/sim-mega.ts` (personas HONEST, KIND, GREEDY, DECEITFUL, FIRM; seeds; 36 or 48 months). Knobs are environment variables: `SIM_MONTHS`, `SIM_FOUNDER_SEED`, `SIM_BANKS`, `SIM_RECIRC=game`, `SIM_RESERVE`, `SIM_NPCMARKET`, `SIM_LANDLOAN`, `SIM_NET`, `SIM_BUYLAND`, `SIM_BOARD=sparse`, `SIM_TRAJ`, `SIM_SELLALL`, `SIM_TAX=<mode>:<pct>`, `SIM_SHOPSHARE`, `SIM_BUILDMIX`, `SIM_DECREES`, `SIM_KING`. 48 months times out near 110 s here, use 36.
- Preview deploy: `scripts/deploy-preview.sh <name> <remote>` builds with `VITE_BASE=/King-of-Light/<name>/` and pushes into the `gh-pages` branch folder `<name>/` (docs/PREVIEW.md). `netlify.toml` exists. CI is parked as `docs/ci.yml.example` because the push token lacks the `workflow` scope.
- Save keys take `VITE_SAVE_SUFFIX` so previews never share saves with the live game. `?sparse=1` turns on the sparse world in a preview.
- Offline by default: `src/net/firebaseConfig.ts` has `firebaseConfig = null`. `GEMINI_API_KEY` in `.env.example` is unused. Never ship a key in client code.

## 3. Live URLs and access (checked 2026-12-04)

- Repo is public. This document is readable signed out at https://github.com/3bker7/King-of-Light/blob/main/HANDOFF-MUSE.md and raw at https://raw.githubusercontent.com/3bker7/King-of-Light/main/HANDOFF-MUSE.md.
- A playable build exists on GitHub Pages: https://3bker7.github.io/King-of-Light/ (HTTP 200 when checked). The site root and `/latest/` come from the `preview/latest` combined branch. Also `/pr-1/`, `/pr-2/`, `/strip-world/`, `/profile-fix/`, index at `/previews/`. The `gh-pages` branch last deployed 2026-12-03 23:50 EET (`profile-fix`, from commit ab11b6b). I did not open the game in a browser in this pass, so I cannot say which feature set the root build contains. Treat the live link as an older snapshot, not the tip of the stack. It is not updated automatically; the assistant ran the deploy script by hand.
- 3D needs WebGL. Headless Chrome showed the page's own "3D not supported" panel.

## 4. Code map (what owns what)

Tip of the stack (`feat/king-revenue`) has about 100 files in `src/game`, 25 in `src/components`, 14 in `src/world3d`, 10 in `src/net`.

`src/game/` (simulation, pure TypeScript, reducer-driven):
- `gameState.ts` (~4,700 lines): `createFreshGameState`, `hydrateGameState`, `gameReducer`, and the `GameAction` union. It is the center. Splitting it is optional and must be done in small steps with suites green after each.
- `types.ts`: `GameState`, `PersistedSaveData`, `Cube`, `ThemeId`. `constants.ts`: THEMES, WAGE_BY_THEME, PRICE_BANDS, timing constants. `strings.ts`: Arabic text.
- `monthlyProcessor.ts`: `runMonthlyProcessor`, the month boundary: wages, upkeep, class pass, closure sale, private books snapshot, shop share, tool service. `save.ts`: `serializeGameState`, `simulateOfflineProgress` (offline catch-up, capped), second place that rebuilds state.
- Economy: `economy.ts`, `pricing.ts` (single price law, B22), `spending.ts`, `goldLedger.ts` (`transferGold`: every money move is audited through it), `silver.ts`, `cleanAmounts.ts`, `payroll.ts`, `laborOffice.ts`, `wageSettlement.ts`, `wagePressure.ts`, `taxPolicy.ts`, `bank.ts`, `bankingMonth.ts`, `insolvency.ts`, `classes.ts`.
- Chains: `chains.ts`, `production.ts`, `foodChannel.ts`, `wardrobe.ts`, `toolRecipes.ts` (134 tools), `toolService.ts`.
- People: `citizens.ts`, `family.ts`, `faraid.ts`, `inheritance.ts`, `assetShares.ts`, `health.ts`, `mortality.ts`, `aging.ts`, `needs.ts`, `personality.ts`, `decisions.ts`, `skills.ts`, `conversations.ts`, `marriageOffice.ts`, `visas.ts`.
- Private sector: `privateLand.ts`, `privateJobs.ts`, `privateBooks.ts`, `businessSignals.ts`, `closureSale.ts`.
- Added in the stack (2026-12-03/04): `judgment.ts` (sampled decision engine with logged reasons), `mind.ts` (persistent mind state, habits, heredity), `concessions.ts`, `dueDiligence.ts`, `econProfile.ts`, `econProfileView.ts`, `privateBanks.ts`, `centralBank.ts`, `consequences.ts`, `contracts.ts`, `demandShocks.ts`, `npcMarket.ts`, `netJudge.ts`, `llmJudge.ts`, `modelAdviser.ts`, `modelStorage.ts`, `webllmRuntime.ts`, `board.ts`, `crew.ts`, `kingShopShare.ts`.
- Mizan (balance scale): `mizanGauges.ts`, `mizanDetectors.ts`. Determinism: `rng.ts`. Save safety: `saveIntegrity.ts`, `goldenSave.ts`, `traceRecorder.ts`.
`src/components/`: React UI (TopBar, BuildDock, Inspector, CitizenCard, PalaceOfficesOverlay, BankOverlay, MarketOverlay, EmbassyOverlay, BoursePanel, SharesPanel, WorldCanvas...). `src/world3d/`: `WorldEngine.ts`, `buildings.ts`, `peopleAgents.ts`, `skyCycle.ts`, `weather.ts`, `streetPathing.ts`, `wilderness.ts`, `textures.ts`. `src/net/`: Firebase world features (market, embassies, bourse, visas, newsletter), all dormant while the config is null.
Other: `AI-LOG/` (LOG.md 210 KB, HANDOFF.md, WORKBOARD.md, DECISIONS.md, README.md protocol), `PLANS/` (MASTER priority list of 86 rows, amendments B8-B79 which are binding, fun consultation, chain designs, senior reviews), `sim-battery/` (calibration outputs), `traces/`, `docs/` (stack-only docs listed below), `FIRESTORE_RULES.md`, `scripts/`.

## 5. Locked design rules (AI-LOG/DECISIONS.md, owner, never override)

1. Game day = 1 real hour (1 game hour = 2.5 real minutes, a 30-day month = 30 real hours). Supersedes the 8-hour day.
2. The minister (Prompt 16) is highly intelligent and cunning, bounded only by the budget the king gives him. The phrase "imperfect by design" is cancelled.
3. Offline = survival, not growth.
4. Every shown word or number has real logic behind it.
5. No war, no weapons, no army. Conquest is economic.
6. Citizens enter buildings through the door and disappear for the session; they never stand outside service buildings except in an ordered queue at capacity.
7. UI is not a SaaS dashboard. Each feature lives in its natural building (prayer times in the mosque).
8. Prompts are built in numbered elements, each hardened (security, philosophy, math, programming, exploit hunt) with a self-review.
Plus: fresh-kingdom satisfaction anchor = exactly 85 and determinism are non-negotiable; a change that cannot keep both is redesigned. Do not contradict `PLANS/` amendments B8-B79.

## 6. Decisions and history, in the order they happened

Source for dates: git history of all branches plus AI-LOG and docs. "Ahmed" marks a decision he made himself.

**2026-11-23 to 11-27 (Ahmed, early builds, mostly with Gemini in AI Studio).** Initial project, 3D world in three.js, villages and economic expansion, building categories. Offline payroll and inflation gauge. People's Bank and loans, royal advisor, provinces and arrival camp. Firebase online world, world market and embassies, newsletter. Game clock, prayer system and mosque schedule, Palace of the People gold, registry office ("eternal record"). Citizen personality traits, need history, bulk land purchase. The 12x12 sand-cube board is the original design.

**2026-11-29 AI-LOG protocol (Ahmed).** Coordination channel `AI-LOG/` created: claim in WORKBOARD before work, one entry in LOG after, DECISIONS are law, HANDOFF stays current. Builder Bero/Muse added v5 prompts 7-12 in order: production chains 1-2 (food, clothing, wardrobe), class economy with upkeep scaling, complete family and decision layer, inheritance and cemetery, health and disease. Graphics rounds 1-3: palace remodel, god-ray crown, articulated citizens, named theme packages (base and Pharaohs), skins store and "My Possessions" (free during testing). Decision: game day = 1 real hour (patch 6-B).

**2026-11-30.** Mega-audit fix program Tiers 1-6: visibility, dissimilarity, crew payroll, exploits E1-E8, difficulty D1-D6 (forgiving opening, offline floor, storage caps), foundations F1-F5 (skills, seeded offline RNG, bourse 7-day memory). Board vote: salary repair V1 (wage floor 12 live at genesis, true 25% crew premium in silver, real daily settlement, advisor payroll warning). Bank became qard hasan (riba removed). Exact faraid inheritance engine and `AssetShare` ledger.

**2026-12-01.** Chain Step 3 elements 0-11: meat split (lamb/beef), B22 single price law, business-requests engine from named shortages, private ownership with frozen wholesale purchase orders and profit books, flax, leather to shoes, iron and 134 tool recipes, B23 food channel, Mizan gauges and panel. Owner ruling B54: battery completion deferred until the real citizen model drives it. Similarity element 8 declared FAILURE by its own pre-declared criteria (P-02 reopened). Sandbox branches backed up: B13 time-speed, QW3 treasury alert, QW4 golden save, AI local model, shadow kingdoms, Move Log L1, King's Coin S1, loading screen, Fish F1/F2, p16 flake fix. Chain Step 4 re-read and fixes, honest-text, causes UI, market bites, gold-meter fix, trace recorder, wage pressure m4 linked into main (snapshot c404b5f).

**2026-12-03 morning.** Ahmed decided the Instinct assistant takes over implementation. Release prep (PR #1): npm install fix, bun suites runner, README, preview deploy, review log. PRs #2-#4: royal budget statement tab (item 25), dissimilarity board with per-dimension caps (item 28), per-system snapshot suite (51st). Owner decision: the site root IS the combined game (`preview/latest`, PR #5).
**2026-12-03 economy directives (Ahmed, all in docs/ECONOMY_COHERENCE.md and ECONOMY_CHECKLIST.md).**
- Scope: everything economic, across player-player, player-character, character-character. Every idea is simulated first, ships behind gates.
- Concessions (امتيازات) are the bottom rung of the ownership ladder: a citizen pays a fee to run a crown slot and keeps a bounded revenue share. Price tied to the bourse basket index.
- King's levers: startup subsidy, co-financing, investment tax, approve/veto, concession terms. A high tax can kill an idea (viability test).
- National ID and persistent econ history per citizen, due-diligence score, fast advisor verdict with reason tags, intelligence view always present.
- Private banks may be founded by players and characters. The People's Bank acts as central bank. DECIDED 2:13 PM: when a private bank fails, depositors lose their money. The People's Bank may support them at its own discretion by a logged rule, never minted.
- Correction (Ahmed): قصر الشعب (Palace of the People) is a system-owned central bank, not the king's. The recirculation design follows from that.
- AI: the AI lives inside the game, offline, no hosted API. Decisions must have no fixed predictable answer. Own intelligence first (judgment engine, mind state, habits, heredity, small trained nets). Ready-made models (Qwen/WebLLM) postponed until after publishing, PRs #9 and #11 stay as branches (decision relayed 7:15 PM).
- New idea (7:18 PM): citizen-owned shops and an NPC market, flag-gated, default off, no merge to main.
- Board expansion: each player's world is a strip up to 50 plots wide with unbounded depth, kingdoms of different accounts side by side (needs accounts and Firebase, not built).
- Consequence hooks designed now (sanctions, embargo, enmity) so the later politics system plugs in. No weapons.

**2026-12-04, 1:17 AM work order (Ahmed).** Items: (1) king recurring income, (2) floor for unemployed, (3) crew wage split, (4) NPC king shop, (5) private businesses above 1, (6) sparse-world toggle in settings. Items 1-3 were built and measured (PR #44). Items 4-6 are not done.

**2026-12-04 ~02:00 EET.** Ahmed parked King of Light to start a new 3D card-battle game. Parking note: `docs/HANDOFF.md` on the stack tip. Resume only when he says. Tonight he asked for this complete account for Muse.

## 7. Code written, by area (what, why, where)

All of it is in the stack unless marked main. Names are real files and functions.

### 7.1 Release prep and tooling (PRs #1-#5)
- `scripts/run-suites.sh` runs every `tests/*-test.ts` with bun and counts failures. `scripts/deploy-preview.sh`, `netlify.toml`, `docs/PREVIEW.md`: preview deploys to `gh-pages`. `vite.config.ts` `VITE_BASE`. `vitest.config.ts`, `tests/unit/`. README, `MOUSE_REVIEW_LOG.md`, `docs/MOUSE_BRIEFS.md` (ten recommendations: similarity, wealth, frozen cheap prices, wage-pressure constants, cloud sync, world-market cap, server authority, tools workshops, split gameState.ts, Gemini proxy). CI moved to `docs/ci.yml.example`.
- Item 25: royal budget statement tab in `PalaceOfficesOverlay` (read-only). Item 28: `tests/audit/dissimilarity-board.ts`, each dimension judged alone (cap 0.90, staged composite 0.75, declared target 0.69). `tests/snapshot-systems-test.ts`: per-system simulation goldens. `wealthlessPct` metric in sim-mega.

### 7.2 Economy phase (PRs #6-#8)
- L1 advisor auto-approval of waiting business land requests at the month boundary (`advisor.ts`, `privateLand.ts`). Effect on poverty: inconclusive, single runs.
- `econProfile.ts`: unique national ID per character (checksum, kingdom tag inherited, backfill for old saves, forged-save cleaning) and capped `econHistory`. Suite `econ-profile-test.ts` 18 checks.
- `dueDiligence.ts`: score from reputation, track record, relations, intelligence report, and a 5-level advisor verdict with 2-4 reason tags. It gates the land auto-approval with logged reasons. Suite 14 checks. `econProfileView.ts` plus CitizenCard section and search box (checked by tsc, build, unit tests, not screenshots).
- `concessions.ts`: pure core (price law, king levers `SET_KING_LEVERS`, `GRANT_CONCESSION`, exact holder revenue split in the spending path). Suites concessions, concession-grant 22, concession-flow 9. Bourse-tied price: `smoothBasketIndex`, `marketCurve` (tanh, 1.0 at index 100, band 0.8-1.4), `concessionBasePriceSmooth`; later wired as the default quote path (PR #16). Suite concession-pricing 10.
- `judgment.ts`: stochastic judgment engine (`seededRng`, softmax picks). Land approval, concession grants, People's Bank loans and hiring are sampled with reasons, mood, risk and incomplete information. Suite judgment (18+).
- `privateBanks.ts`: private banks with exact ledger, reserve law, failure settlement, sampled People's Bank rescue, wired into monthly life (suites private-banks, banking-flow 14, bank-judgment). `sim-battery/king-variants/RESULT.md`: king policy variants SUBSIDIZER/TAXER/LAISSEZ gave tiny, non-significant effects because personas build no venues.

### 7.3 Mind and AI (PRs #9-#11, #24-#28)
- `mind.ts`: persistent mind per citizen (beliefs, goals, fears, grudges, weighted memories, relationship opinions, habits), heredity (children blend both parents' traits plus a seeded mutation), life events shape minds, bank deposit/run and lending decisions read mind and habits, concession holder uses king-fairness belief, hiring `opinionTilt`. Suite mind 22.
- `llmJudge.ts` and `modelAdviser.ts`: LLM adviser layer (validate, fallback to `judge()`, non-blocking, lazy), 20 Arabic cases in `tests/data-arabic-decision-cases.json`, stub-model tests. `webllmRuntime.ts`: WebLLM behind an opt-in toggle, WebGPU-gated, lazy chunk. `modelStorage.ts`: persist and quota guard. SHELVED by Ahmed (7:15 PM, 12-03): no more work on these branches. Real Qwen runtime, phone speed and Arabic quality were never measured. docs/AI_MODEL_PHASE.md lists candidates with sizes and licenses (read from vendor pages, Arabic quality NOT measured).
- Own-model path (docs/OWN_MODEL_ROADMAP.md): decision ids and outcome join for bank lending (PR #25); `netJudge.ts` net runtime in shadow mode, trained nets of ~5.5 KB, `scripts/train-net.ts` (PR #26); net advisor with default weight 0 and cap 0.5 plus `SIM_NET` (PR #27); `scripts/outcome-relabel.ts` study, `SIM_BANKS` (PR #28). Distillation: held-out MAE 0.087 vs 0.263 constant, agreement 0.885, one seed (`scripts/distill-experiment.ts`). Gate for promoting a net from shadow to advisor to decider (5 seeds, anchor 85, conservation, Gini/employment bands) was never run.

### 7.4 Consequences, contracts, shocks (PRs #13-#18)
Pure modules, tested, mostly NOT wired into the game: `consequences.ts` (sanction, embargo, enmity, conserving markup, sanitizer, `tradeVerdict`, `applyMarkup`; not wired into `src/net/worldMarket`, needs a decision on storing records online), `contracts.ts` (supply contracts, asset sales via `negotiateAssetSale`/`settleAssetSale`, traits-as-demand), `demandShocks.ts` (`demandWeights`, `propagateShock`, `shocksFromCover`), `employment-contracts` (`settleEmploymentMonth`, suite 8 checks). Only shock propagation into `rolloverBoursePrices` has an opt-in parameter; no caller passes it.

### 7.5 Central bank (PRs #19-#23)
- `centralBank.ts`: `planRecirculation`, `runCentralBankMonth`, `RECIRC_LIMITS`. Judged and sampled reserve floor 35-55% of world gold, releases 2-6% of the excess monthly through stipend, seed capital (score-weighted lottery) or bank liquidity. Flag `centralBankRecirc`, default off, `SET_CENTRAL_BANK_RECIRC`. Start-up stake (target 220) to one business-ready jobless citizen. `SIM_RECIRC=game`, `SIM_RESERVE`.
- Measured (48m, same founder seeds, flag off to on): HONEST seed 1 zero-wealth 71.4 to 47.1%, Gini 0.869 to 0.840; HONEST seed 2 58.8 to 34.3%, Gini 0.859 to 0.770. Employment 23% and private businesses 0 did not move. Two seeds, one persona.
- `landGapLoans` flag: private banks lend the gap between cash and a pending land price with the plot pledged (PR #23).

### 7.6 NPC market (PRs #29-#32)
`npcMarket.ts`: citizens price their own goods by judged offers with reasons, conserving settlement, `decideKingPurchase`. Flag `npcMarket`, default off, re-prices private businesses monthly; transport order price reads `cube.askMult`; king purchase wiring (PR #32). Suites npc-market, npc-market-wiring, npc-order-price (10 checks). The king-shop-by-price path for single player (work item 4) is not built.

### 7.7 Board and sparse world (PRs #33-#39)
`board.ts` owns geometry: `cellIndex`, `inBoard`, `materializeCell`, `expandWorldAround`, `applySavedBoard`. Default 12x12 unchanged. Sparse mode: columns 0..49, unbounded rows, ids stable, buying land creates neighbours. `SET_SPARSE_WORLD`, flag `sparseWorld`. 3D: `worldToCell`, `panLimit`, terrain plane growth, wilderness props scatter for far cells. `docs/BOARD_EXPANSION.md`. Not done: no UI toggle, production BFS and street pathing arrays are O(cells), provinces max 12 and tuned for 144 cubes, rendering of far cells never visually checked in a real browser, side-by-side kingdoms need accounts.

### 7.8 Online world plan (PR #40) design only. Nothing built. Parked until economy work is done.

### 7.9 Last stretch: king gold, crew, floor (PRs #41-#44)
- PR #41 `d66fb73`: `SIM_TRAJ` monthly gold flow and `SIM_SELLALL` surplus-selling persona. Finding: king gold is 0 from month 2 because the persona spends all start gold and there is no recurring income; 500+ fish and crops sit unsold; with SIM_SELLALL gold peaks ~1200-1500 then is gone by month 10, still 0 private businesses.
- PR #42: an attempt to bind drawn 3D workers to registry citizens was reverted (`c507232`). Replacement `ab11b6b`: an unmatched drawn worker is labeled temporary labor in the citizen card, never a borrowed profile; `0965115` labels the shift as the seat's. Cause was inferred from code, not reproduced in a browser.
- PR #43 `crew.ts`: `crewScaling` flag. `crewSizeFor(theme, cube, slot)`: heavy classes +1 (iron/copper/gold/gem mines, oil well, workshop, grand market, hotel, theater, blacksmith, jeweler), light classes -1 (cotton, flax, pasture), basic food farms and sea unchanged, 1-4 per building, plot total <= `PLOT_CREW_CAP` 5. Routed through production, payroll, laborOffice, citizens, privateJobs, privateLand, wagePressure and save. Partial staffing: a short-handed vacancy opens at its coverage (`9e87760`). Suite `tests/crew-test.ts` 12 checks. Default 48m hash `c34fe645` unchanged.
- PR #44 (tip `6f0dbff`):
  - `kingShopShare.ts`: `KING_SHOP_SHARE_PERCENT = 10`, `shopShareByOwner(cubes)`. In `monthlyProcessor.ts` `runMonthlyProcessor`, before private books roll, one audited `transferGold` (citizens to treasury, `citizenShares`, kind `shop`, ledger label Arabic "حصة الملك من مبيعات المحلات الخاصة"), only from owners with wealth > 0. Flag `kingShopShare`, action `SET_KING_SHOP_SHARE`.
  - `centralBank.ts` flag `unemployedFloor`: `RecircInput.unemployedFloor` widens the stipend pool to every poor adult (wealth < 60) whether employed or not. Variant: `RECIRC_LIMITS.minMeaningfulStipend = 5` with a score-weighted lottery (weights score squared, month-seeded rng so winners rotate) so the stipend is never diluted to 1-3 gold. Action `SET_UNEMPLOYED_FLOOR`.
  - `crew.ts` flag `crewWageSplit`: `setCrewWageSplit`, `crewWageSplitOn`, `splitWagePerWorker(wage, crewNeeded, crewPresent)`. If on and short-handed, the slot's whole bill (wage x crewNeeded) is divided by the present hands, floored; the sub-gold remainder stays unpaid (never minted). Used in `payroll.ts computeMonthlyPayroll` and `laborOffice.ts getStaffedWorkplaceSlots`. Action `SET_CREW_WAGE_SPLIT`. It is module-level state like `crewScaling`, reset in `createFreshGameState`, `hydrateGameState` and `simulateOfflineProgress`.
  - Persistence fix: experiment flags were being dropped at save/load. A flag must be handled in THREE places: `hydrateGameState` (gameState.ts), `serializeGameState` and the offline rebuild in `simulateOfflineProgress` (save.ts). kingShopShare and unemployedFloor hit this bug first and measured as "byte-identical, no effect" until fixed.
  - `tests/king-revenue-test.ts` (86 lines, **19 checks**): shop-share math (4), flag set/strip/serialize/hydrate for kingShopShare and unemployedFloor (5), unemployedFloor stipend pool over 600 seeds (2), crewWageSplit math and persistence (8). The "19 unit checks" belongs to the whole file; the 8 that cover crewWageSplit are the split math (flag off, short-handed, floor never minted, full crew, degenerate crews) and persistence (set, round trip, strip). `sim-mega.ts` gained `SIM_TAX`, `SIM_SHOPSHARE`, `SIM_BUILDMIX`, `SIM_DECREES`.

## 8. What is verified, with evidence

Re-checked on 2026-12-04 by me on tip `feat/king-revenue` (npm install, tsx, no bun available):
- `tsc --noEmit`: exit 0.
- `tests/king-revenue-test.ts`: `RESULT: 19 passed, 0 failed`.
- A first pass over 32 of the 84 suites under tsx: 29 exited 0 (939 checks reported passed in the lines my script could parse). Three did not: `business-signals-test`, `flax-test` (exit 1) and `class-test` (exit 124, my 90 s timeout). I did not investigate. They may be tsx-versus-bun differences or slowness, not regressions. The other 52 suites were not run by me.
- I did not run `npm run build` or open the game in a browser.

Evidence from the earlier work, claimed in logs and PR text, not re-run by me:
- AI-LOG at main close (2026-12-01): 41/41 suites, 2,143 checks, 0 failures, tsc 0, anchor 85, gold conserved. Later: 51 suites, then 54 suites (docs say anchor 85, determinism, tsc, build, bun and npm gates).
- PR #44 body: 82 suites green (28+28+26), tsc clean, npm build passes; flag-off behavior unchanged. PR #43: all 78 suites except gold-meter, default 48m hash `c34fe645` unchanged.
- Money conservation: `transferGold` is the single audited path; conservation suites catch violations; sim runs report world-gold drift (typically -6 to -11 over 48 months with recirculation, 0 for silver in the shadow-kingdom battery).
- Measured economy results at tip (HONEST persona, 36 months, founder seed 1, sparse board, `SIM_BANKS=1 SIM_RECIRC=game SIM_RESERVE=2 SIM_NPCMARKET=1 SIM_LANDLOAN=1 SIM_NET=0.3 SIM_BUYLAND=1`, single seed unless noted). Baseline: king gold 0 from month 2, pop 50, employed 18%, zero-wealth 60%, Gini 0.7989, citizens 2332, palace 3745, bank 1210, satisfaction 63, private businesses 0.
  1. Wage tax (already on at take:15 in HONEST): king gold 0 at none, 15%, 30%. At 30% citizens 1196, palace 4334, Gini 0.864, satisfaction 56. Fails as king income: the treasury is empty so wages fall to arrears and nothing is withheld.
  2. Shop share 10%: zero effect, the world has no private businesses with sales. Mechanism unit-verified only.
  3. Naive unemployed floor: worse. Gini 0.828, bottom-80 5.41, zero-wealth 64%. Dilution to 1-3 gold each.
  4. Floor variant (5-gold minimum, lottery, rotated): zero-wealth 60 to 54.9%, Gini 0.7947, bottom-80 12.75. First lever to move zero-wealth below 60%. Modest.
  5. Crew wage split: byte-identical on and off. Every crew was filled (18 workers, ~15 seats). Inert while the pool is at least the crew size. Partial staffing (#43): same.
  6. Crew scaling alone: concentrates wealth (Gini 0.7478 to 0.7902, zero-wealth 21 to 28 of 46). Needs a floor or split alongside.
  7. Building mix is the big lever: forcing a heavy/light mix (`SIM_BUILDMIX=1`) gave pop 29, employed 62.1%, zero-wealth 13.8%, Gini 0.5617. Healthier than any flag.
  8. Inequality driver, code-traced: the palace stipend targeted employed-poor only (wealth < 60 and employed); zero-wealth unemployed had no floor. Seed capital needs score >= 50.
- Realism diagnosis (docs/ECONOMY_CHECKLIST.md, measured on KIND/HONEST seeds 1-2, 48m): zero land requests in every run, 47 of 48 months exit at "no eligible target cube" because personas build on every empty owned plot and the king has 0 gold so no spare land is bought. SIM_RESERVE (keep 3 plots empty) made it worse (employed 11.4%, Gini 0.925, zero-wealth 88.6%). Fresh 48m poverty numbers: zero-wealth 54-83% by persona, Gini 0.79-0.92, employed 17-36%.

## 9. What is broken, unfinished, or risky (no softening)

- **Nothing is merged.** 44 draft PRs in one stack, `main` is behind. Merging bottom-up is Ahmed's review job. Each PR targets the previous branch, so merging out of order will break. Retarget carefully.
- **Economy is not healthy.** In every measured honest run the king has 0 gold from month 2, the palace holds most of the money, zero-wealth citizens are 54-83% (60% at the tip baseline), Gini 0.79-0.92, employment 17-36%, private businesses 0-1. No flag fixed it. Similarity between kingdoms FAILED its declared target (mean 0.83 vs <= 0.69, five dimensions above 0.90). P-02 (private ownership) is reopened.
- **The king has no recurring income.** The wage tax fails, shop share cannot be measured until private businesses exist. Waiting on Ahmed's pick (see section 11).
- **Private businesses stay at 0-1.** The sim personas never request or get land. Work item 5. The one that appeared at month 24 closed for no sales and no stock.
- **Single-seed measurements.** Most results are one seed and one persona. They show direction, not significance.
- **Sim hygiene.** `SIM_TAX` is needed because the persona (`policy()` in sim-mega.ts) resets taxPolicy every month, so a genesis `SET_TAX_POLICY` is overridden.
- **Unwired pure modules:** consequences, contracts, employment contracts, demand weights, shock propagation (except opt-in param), king levers' UI/veto/co-financing. Not used by spending.ts or the live game.
- **Nets and LLM:** shadow only or shelved. No on-device Arabic quality or phone speed measurement. The evaluation gate for promoting a net was never run. Risk: learning from outcomes can lock in a bad economy.
- **Online world:** Firebase config is null, everything in `src/net` is dormant. Client-only shared world is cheatable; needs server-side validation (FIRESTORE_RULES.md). Cloud market settlement uses a temporary 1e6 cap. Golden Save and Cloud Sync (`goldenSave.ts`, `cloudSync.ts`) are not wired. Opt-in training logs from real play are not built.
- **Gemini minister** (Prompt 16): nothing calls Gemini. Key must never go in client code; needs a small proxy.
- **Tool workshops** exist as data slots; the monthly tool service exists but parts of the production loop were flagged incomplete in MOUSE_BRIEFS.
- **Frozen cheap prices:** the hide stays at 3 because of integer rounding in the bourse rollover; low-priced goods can freeze (`cleanAmounts.ts`, price update path). Wage-pressure constants are marked provisional; there is an open labor-surplus issue during expansion. Flagged OBS-04 (FIRM surplus wobble) open.
- **Graphics/UX leftovers** (MASTER list): roads and caravans, street moments, graphics settings, the conversation system, UX redesign, zakat (B32) all still planned. Wave 2 (shared bourse, barter council, market duel, district identity) and the final calibration battery and launch path are still ahead.
- **Real-device testing never happened.** No real-phone test, no CI (token lacks `workflow` scope), headless Chrome cannot render WebGL. UI claims "checked by tsc, build, unit tests, not screenshot" are exactly that.
- **gameState.ts is ~4,700 lines**, hard to change safely. Flags are module-level in `crew.ts` and `board.ts`, which is easy to forget when adding a new load path.
- **My re-run:** three suites did not pass in my tsx pass (section 8). Unexplained.
- **Visibility:** the live GitHub Pages build is an older snapshot (last deploy 2026-12-03 23:50 EET). I did not verify it reflects the stack tip.
- AI-LOG says "Pushes happen only on the owner's word" and `AI-LOG/HANDOFF.md` on `main` is partly stale: it lists a count of ~95 build prompts, ~43 built and ~52 remaining as of 12-03 morning.

## 10. Plan from here, biggest risk first

1. **Get a baseline Muse can trust (risk: building on unverified ground).** Install bun, `ln -sfn . repo`, run `scripts/run-suites.sh` in chunks on `feat/king-revenue`, then `npm run lint` and `npm run build`. Triage the three suites that failed in my pass. Record the real number of suites and checks.
2. **Decide the merge strategy with Ahmed (risk: a 44-deep unmerged stack).** Either merge bottom-up one PR at a time with the gates, or collapse into fewer PRs. Do not merge anything without his review.
3. **Fix the economy at its root (risk: the game is not fun or believable).** Evidence says building mix and land access matter more than tax flags. Order: work item 5 (get private businesses above 1: find why the month-24 business closed, fix the demand side, not the plot cap); then re-measure shop share; adopt or reject `unemployedFloor` variant; keep `crewWageSplit` and `crewScaling` off unless a scarcity case appears; consider a heavy/light building mix incentive for the king.
4. **King income decision (blocked on Ahmed).** See section 11.
5. **Work item 4**: NPC king shop for single player (king buys from citizen shops by price). Open questions: negotiated or bourse-curve price, tax on NPC sales, demand sharing between competing shops.
6. **Work item 6**: sparse-world toggle as a settings option (needs a small experiment-flags section; product call), and a real browser check of far cells.
7. **Real-device pass**: phone performance, 3D, touch targets, Arabic UI. Wire CI once a token with `workflow` scope or a manual file add is available.
8. **Online/server**: only after the economy settles. Decide accounts, Firebase, server authority, then the strip world and side-by-side kingdoms (design in PR #40's doc).
9. **AI**: after publishing. Run the net evaluation gate (5 seeds, anchor 85, conservation, bands) before any net weights above 0; measure Arabic quality and phone speed before WebLLM.
10. Longer list is in `PLANS/plans/MASTER-priority-list-2026-11-30.md` (86 rows), politics, alliances, minister, newspaper, kingdom book, espionage plans in `PLANS/plans/`.

## 11. Constraints, gotchas, and what Ahmed has not answered

Open on Ahmed's side (each blocks work):
- **King recurring income.** Wage tax measured as failing at this scale. Shop share is built but needs private businesses. A third option is no tax. Blocks the king-economy design and PR #44's purpose.
- **Adopt the `unemployedFloor` variant as default?** Measured best of the floor options (zero-wealth 60 to 54.9%). Changing the default moves goldens and the anchor, so it needs his yes.
- **Merge review of the whole stack.** Nothing merges itself.
- **NPC king shop**: price rule and tax (section 10, item 5). **Sparse world** as a product setting.
- **Economy and release roadmap** he has not answered: target numbers for Gini, zero-wealth and employment ("realistic" is undefined); whether gold should flow back from the palace to the king or the citizens (changes the anchor-85 economy, deliberately not decided); the 18 decisions parked in `PLANS/board-full-fun-consultation-2026-12-01.md`; launch path, platform (web or APK, see `PLANS/apk-amendment-draft-2026-11-29.md`), monetization (no pay-to-win is the only rule), when to publish and when ready-made LLMs may return; cross-kingdom storage of consequence and asset-sale records online; opt-in anonymous play logs; accounts and Firebase.
- Whether the 3D card-battle project he started on 12-04 replaces this game or runs beside it. He parked King of Light for it.

Gotchas, learned the hard way:
- New flags die at save/load unless added in three places (section 7.9).
- Flags default off and are ABSENT from state when off. The reducer strips them. Keep that, so the default hash stays byte-identical (default 48m hash `c34fe645`). Prove flag-off identity with an A/B hash with identical normalization.
- Every money move goes through `transferGold`; new revenue or withholding must too, or the conservation suites fail.
- Fresh-kingdom satisfaction anchor must stay exactly 85. Goldens change only deliberately with a logged reason.
- Verify before every push: all suites, tsc, build; keep changes behind flags.
- Suites resolve `../repo/src`: use the `repo -> .` symlink (gitignored).
- Full suite run exceeds 120 s; 48-month sims time out at ~110 s here (use 36).
- Consumer price discounts for kin are forbidden by design (spending.ts). Trust may only move credit, hiring and B2B terms.
- The bourse is anonymous; identity-based terms are excluded.
- Push flow used by the earlier agent: GitHub token for King-of-Light was stored in the owner's vault; push uses a header with the token, never written into the repo. The `tools github` integration can comment and open PRs but cannot push or list branches. Never put the token in a file in the repo.
- Follow the AI-LOG protocol if Muse works in this repo: claim in WORKBOARD, log in LOG, never edit old entries, never contradict DECISIONS. The existing handoff material: `docs/HANDOFF.md` (stack tip), `AI-LOG/HANDOFF.md`, `AI-LOG/ASSISTANT_HANDOFF.md` (on `chore/release-prep-mouse-review`), `START-HERE.md`.
- Co-dev note in the parking handoff: Mouse works in `sandbox/*` and `MOUSE_REVIEW_LOG.md`, do not duplicate.

## 12. Experiment flag table (all default off, absent when off)

| flag | module | action | status |
|---|---|---|---|
| `taxPolicy` (take/grant %) | taxPolicy.ts | player-facing | not a hidden flag |
| `centralBankRecirc` | centralBank.ts | SET_CENTRAL_BANK_RECIRC | built, measured, 2 seeds |
| `npcMarket` | npcMarket.ts | SET_NPC_MARKET | built, wired (#30-32) |
| `landGapLoans` | privateBanks / bank | SET_LAND_GAP_LOANS | built (#23) |
| `sparseWorld` | board.ts | SET_SPARSE_WORLD | built, preview hook `?sparse=1` only |
| `crewScaling` | crew.ts | SET_CREW_SCALING | built, measured (#43), concentrates wealth |
| `kingShopShare` | kingShopShare.ts | SET_KING_SHOP_SHARE | built (#44), unit-verified, no sim effect |
| `unemployedFloor` | centralBank.ts | SET_UNEMPLOYED_FLOOR | built (#44), variant measured |
| `crewWageSplit` | crew.ts | SET_CREW_WAGE_SPLIT | built (#44), unit-verified, inert in sim |

## 13. Where the rest of the detail lives

- `docs/HANDOFF.md` (tip), `docs/ECONOMY_CHECKLIST.md`, `docs/ECONOMY_COHERENCE.md`, `docs/DESIGN_PHILOSOPHY.md`, `docs/OWN_MODEL_ROADMAP.md`, `docs/AI_MODEL_PHASE.md`, `docs/BOARD_EXPANSION.md`, `docs/PREVIEW.md`, `docs/MOUSE_BRIEFS.md` are on the stack branches, not on `main`: read them with `git show origin/feat/king-revenue:docs/<file>`.
- On `main`: `START-HERE.md`, `AI-LOG/*` (LOG.md is the step-by-step history), `PLANS/*`, `tests/`, `sim-battery/`, `traces/`.

## Appendix A. Pull requests (all open, none merged; base is the previous branch in the stack)

| PR | head | base | draft | title |
|---|---|---|---|---|
| #1 | chore/release-prep-mouse-review | main | true | Release prep: fix npm install, add tests, README, review log (no game logic changes) |
| #2 | feat/royal-budget-statement | chore/release-prep-mouse-review | false | Item 25: read-only royal budget statement tab (كشف الميزانية) |
| #3 | feat/dissimilarity-board | chore/release-prep-mouse-review | false | Item 28: dissimilarity board with per-dimension caps (لوحة التباعد) |
| #4 | feat/phase2-snapshot-tests | chore/release-prep-mouse-review | false | Phase 2: per-system simulation snapshot suite |
| #5 | preview/latest | main | true | COMBINED: release prep + budget tab + dissimilarity board + snapshot suite (PRs #1-#4) |
| #6 | feat/phase3-measurement | feat/dissimilarity-board | false | Phase 3 (part): fresh 48-month poverty measurement + wealthlessPct metric |
| #7 | feat/l1-advisor-autoapprove | preview/latest | false | L1: advisor auto-approval + phase-3 deliverables + AI phase plan |
| #8 | feat/wealth-measurement | feat/l1-advisor-autoapprove | true | Economy phase: judgment engine, concessions, due diligence, national ID, profile |
| #9 | feat/llm-judge-layer | feat/wealth-measurement | true | feat(llm): adviser layer (validate/fallback/non-blocking/lazy) + distillation sweep |
| #10 | feat/mind-wiring | feat/wealth-measurement | true | feat(mind): concession holder uses his own mind (stacked on #9) |
| #11 | feat/webllm-runtime | feat/mind-wiring | true | feat(llm): WebLLM runtime behind opt-in toggle (stacked on #10) |
| #12 | feat/business-financing | feat/webllm-runtime | true | feat(economy): business financing via private banks (stacked on #11) |
| #13 | feat/consequences | feat/business-financing | true | Consequence engine: sanctions, embargo, enmity (pure module) |
| #14 | feat/contracts | feat/consequences | true | Contracts, asset sales, traits-as-demand, shock propagation (pure modules) |
| #15 | feat/concession-pricing | feat/contracts | true | Realism diagnosis + bourse-tied concession pricing curve |
| #16 | feat/wire-quote | feat/concession-pricing | true | Concession quote uses the smoothed bourse curve (default path when history exists) |
| #17 | feat/shock-pricing | feat/wire-quote | true | Shock propagation into the bourse rollover (opt-in) |
| #18 | feat/employment-contracts | feat/shock-pricing | true | Employment contracts (pure module) |
| #19 | feat/central-bank-recirculation | feat/employment-contracts | true | Central bank recirculation policy (judged) + measured effect, sim flag off by default |
| #20 | feat/central-bank-wiring | feat/central-bank-recirculation | true | Central bank recirculation wired into the game (opt-in, default off) + server hosting research doc |
| #21 | feat/recirc-measure | feat/central-bank-wiring | true | sim-mega: real in-game recirculation path + reserve knob (measurement only) |
| #22 | feat/traits-filter-study | feat/recirc-measure | true | central bank: start-up stake for business-ready jobless citizens (flag-gated) |
| #23 | feat/land-loan-gap | feat/traits-filter-study | true | Land-gap loans: bank finances the gap between cash and the land price (flag-gated) |
| #24 | docs/own-model-roadmap | feat/land-loan-gap | true | docs: own-model roadmap and NPC market design (planning only) |
| #25 | feat/decision-outcome-join | docs/own-model-roadmap | true | Decision ids + outcome join for bank lending (training-data step 1) |
| #26 | feat/net-shadow | feat/decision-outcome-join | true | Own-model net runtime, shadow mode only (lending kinds) |
| #27 | feat/net-advisor | feat/net-shadow | true | Own-model net as small-weight advisor + evaluation gate (default off) |
| #28 | feat/outcome-relabel | feat/net-advisor | true | Outcome-relabel study script + sim-mega SIM_BANKS (harness only) |
| #29 | feat/npc-market | feat/outcome-relabel | true | NPC market module: citizens price their own goods, king can buy (not wired, flag later) |
| #30 | feat/npc-market-wiring | feat/npc-market | true | NPC market wired behind flag npcMarket (default off) |
| #31 | feat/npc-market-order-test | feat/npc-market-wiring | true | test: NPC market ask price on transport orders |
| #32 | feat/king-purchase-wiring | feat/npc-market-order-test | true | King purchase wiring (npcMarket flag) |
| #33 | feat/board-dims | feat/king-purchase-wiring | true | Board geometry module (step 1 of the map expansion) |
| #34 | feat/board-fresh | feat/board-dims | true | Sparse board: 50 wide, unbounded depth (step 2) |
| #35 | feat/land-expansion | feat/board-fresh | true | Sparse world switch + sim land-buying fix (step 3) |
| #36 | feat/board-3d | feat/land-expansion | true | 3D math follows the board (step 4, partial) |
| #37 | feat/preview-strip | feat/board-3d | true | Preview hooks: save-key suffix and ?sparse=1 |
| #38 | feat/terrain-extents | feat/preview-strip | true | Terrain plane grows with sparse-world extents |
| #39 | feat/sparse-props | feat/terrain-extents | true | Sparse world: wilderness props around far cells |
| #40 | docs/online-world | feat/sparse-props | true | Docs: online shared world plan (later item) |
| #41 | feat/king-gold-diag | feat/sparse-props | true | Sim: monthly gold flow (SIM_TRAJ) and surplus-selling persona (SIM_SELLALL) |
| #42 | fix/unemployed-profile | feat/sparse-props | true | Fix: employed citizens open the full profile |
| #43 | feat/worker-cap | feat/king-gold-diag | true | Crew scaling flag: crew size by difficulty and economics, plot cap 5 |
| #44 | feat/king-revenue | feat/worker-cap | true | King revenue options: shop-share flag + wage-tax measurement (item 1) |

## Appendix B. Every commit across all branches (oldest first: hash, date, author, subject)

- ac4d9f7 2026-11-23 (Ahmed Nasr) Initial commit
- 0a0f2c3 2026-11-23 (Ahmed Nasr) feat: initialize project structure and base UI
- cd1fb78 2026-11-23 (Ahmed Nasr) feat(map): migrate to 3D world rendering with Three.js
- f660a87 2026-11-23 (Ahmed Nasr) feat: implement economic expansion and villages
- b5bdc3c 2026-11-23 (Ahmed Nasr) feat: expand building categories and iconography
- ee7b8b6 2026-11-24 (Ahmed Nasr) refactor: enhance UI layout and component modularity
- 36f3336 2026-11-24 (Ahmed Nasr) feat: add offline payroll, inflation gauge, and building mechanics
- f969faf 2026-11-25 (Ahmed Nasr) refactor: remove land requests and private sector ads
- 0f8502d 2026-11-25 (Ahmed Nasr) feat: add bank system and loan management
- 55a100a 2026-11-25 (Ahmed Nasr) feat(game): overhaul PeoplesBank and BankLoan models
- abc669f 2026-11-25 (Ahmed Nasr) feat: add royal advisor system
- a2ea06d 2026-11-25 (Ahmed Nasr) feat: add province management and reporting
- 096c0cb 2026-11-25 (Ahmed Nasr) feat: implement provincial system and arrival camp
- b2b14bc 2026-11-25 (Ahmed Nasr) feat: integrate Firebase for online world features
- 6c1beee 2026-11-25 (Ahmed Nasr) feat: implement world market and embassy systems
- 9dc01ba 2026-11-25 (Ahmed Nasr) feat(world): implement embassy and newsletter features
- 979e54f 2026-11-26 (Ahmed Nasr) feat: implement game clock system
- 53b2d75 2026-11-26 (Ahmed Nasr) feat: implement in-game clock and schedule display
- a9d527c 2026-11-26 (Ahmed Nasr) feat: add prayer system and mosque schedule
- ea31ca9 2026-11-26 (Ahmed Nasr) feat: integrate Palace of People gold into economy
- 3e1d6d1 2026-11-26 (Ahmed Nasr) feat: add registry office and eternal record system
- c0ffc47 2026-11-27 (Ahmed Nasr) feat(game): implement citizen personality traits
- 7ef692d 2026-11-27 (Ahmed Nasr) feat(citizens): implement citizen personality system
- 76e69c6 2026-11-27 (Ahmed Nasr) feat(citizens): track need history and display on UI
- 32346fd 2026-11-27 (Ahmed Nasr) feat(game): add bulk land purchase mode and update UI
- f8135fe 2026-11-29 (Ahmed Nasr) AI-LOG: add coordination log (README, WORKBOARD, HANDOFF, DECISIONS, LOG)
- 06ea3ed 2026-11-29 (Ahmed Nasr) v5 Prompts 7-9: production chains 1+2, clothing/wardrobe, class economy + A2 upkeep (Bero builder, all suites green)
- d4e80e2 2026-11-29 (Ahmed Nasr) Graphics Round 1 LEGENDARY: palace remodel, god-ray crown, terrain, closer camera, articulated citizens (Bero builder)
- 3f313df 2026-11-29 (Ahmed Nasr) v5 Prompt 10: complete family + decision-layer foundation (mood, why-line, population causes) - Bero builder, family harness 88/88
- 7e46094 2026-11-29 (Ahmed Nasr) Graphics Round 2: named theme packages (base + Pharaohs), Pharaonic variants, ground skin, outfits, packages panel - free during testing
- bea1c23 2026-11-29 (Ahmed Nasr) v5 Prompt 11 (inheritance & cemetery) + graphics integration: theme packages merged into main - all 18 suites green
- 3eb1d63 2026-11-29 (Ahmed Nasr) Graphics Round 3: skins store + My Possessions (ownership recorded, free during testing)
- 966dc7e 2026-11-29 (Ahmed Nasr) v5 Prompt 12 (health & disease) + Graphics Round 3 (skins store + possessions) integrated - 19 suites, 743 checks green
- deb805c 2026-11-30 (Ahmed Nasr) Mega-audit fix program complete (Tiers 1-6): visibility, dissimilarity + crew payroll + crewed sea & culture drift, exploits E1-E8 + anti-cheat save integrity, difficulty rebalance + wage system (monthly 125% advance / daily, 3-month lock) & silver, text & names (36 defects), foundations (skills, influence, affinities, bourse memory) + conversation seed + deterministic offline RNG. 28 suites / 1,118 checks green, satisfaction anchor 85, gold conserved. Final five-kingdom similarity re-measurement recorded in AI-LOG.
- 1393dae 2026-11-30 (Ahmed Nasr) Board queue 1+2: salary repair V1 (floor 12 live, true-25% crew premium, salary choice card, switch-at-boundary, pro-rated first advance, REAL daily settlement in silver) + construction unfreeze (palace construction valve with 500 reserve & 600/month cap, Istisna' construction financing with the Sheikh's form and the owner's six eligibility conditions, collateral sold at market with surplus to the king, offline fish capped to the 12h window). Owned cubes in persona sims: 11 -> 38-144. 30 suites / 1,267 checks green, anchor 85, gold+silver conserved exactly.
- 4bf869b 2026-11-30 (Ahmed Nasr) Bank qard-hasan (riba fix) + Chain Step 3 part 1: graphics merge, exact faraid inheritance + AssetShare, Step-5 hooks
- e678f06 2026-11-30 (Ahmed Nasr) Full sync at owner pause: includes WIP partial meat-split element (UNVERIFIED, labeled in local commit 1d9a181)
- 25e41bc 2026-12-01 (Ahmed Nasr) Chain Step 3 elements 0-5: meat split, B22 price law, business requests, private ownership + orders, flax, leather-to-shoes (1,976 checks green)
- fe64507 2026-12-01 (Ahmed Nasr) Chain Step 3 elements 6-9 + DEF-02 fix: iron/tools + 134 tool recipes, B23 food channel, Mizan gauges+panel, similarity declared failure (P-02 reopened), shares panel
- 0fed5c3 2026-12-01 (Ahmed Nasr) Sandbox backup: B13 time-speed patch (28482b9) — built + senior-approved, awaiting link after Chain Step 3
- 81d2b24 2026-12-01 (Ahmed Nasr) Sandbox backup: QW3 treasury stress alert (51d3678) — built + senior-approved, awaiting link after Chain Step 3
- fc7a935 2026-12-01 (Ahmed Nasr) Sandbox backup: QW4 golden save (c7d4a8e) — built + senior-approved, awaiting link after Chain Step 3
- 2a1c954 2026-12-01 (Ahmed Nasr) Sandbox backup: AI local model + simenv + conversation generator (ccce4d5) — built + benchmarked, awaiting 06:00 exhibition + senior review
- 202cb6f 2026-12-01 (Ahmed Nasr) Snapshot sync: Chain-3 close + B13 time-speed, QW3 treasury alert, QW4 golden save links (local main 06bed01)
- 2cb02d6 2026-12-01 (Ahmed Nasr) Backup refresh: AI sandbox cycles 1-2 + B56 training-data index (local sandbox/ai-local-model 6ba6e0e)
- d09bc14 2026-12-01 (Ahmed Nasr) Snapshot of local main 7045a89 — Chain Step 4 re-read fixes: flax farm growth mesh driven in WorldEngine (90ce355) + demolish label tells the post-DEF-02 truth (7045a89)
- c404b5f 2026-12-02 (Ahmed Nasr) Snapshot of local main 10a6acc — nightly link 2026-12-01: honest-text + causes-ui + market-bites + gold-meter fix + trace-recorder + m4 wage-pressure
- 95675c9 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/shadow-kingdoms a9954a1 — Phase 2 complete (battery 9/9, world silver drift 0)
- d5f789a 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/log-l1 d542e40 — Move Log L1: rule registry + pure classifier
- 2cdaab5 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/ai-local-model 0e9a5ed — AI team Cycles 6-9 (Cycle 9 deconfound rejected on numbers; code at Cycle 8 kept state)
- e78555a 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/kings-coin-s1 ef45650 — King's Coin S1 (item 31, two funds, 75/25 levy split)
- 1e3760b 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/fish-f2 1aa032f — F2: B13 P-12 verification (4x CPU measured, 24px touch targets)
- e2b7fc3 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/p16-flake-fix b1cd8bd — preserved state (DEF-02 fix)
- 0eccfcd 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/fish-f1 496cf9e — F1: paused business keeps its privateIntendedTheme (real defect fix)
- a3a4b8e 2026-12-02 (Ahmed Nasr) Backup snapshot of sandbox/loading-screen d7b731d — B71 dynamic loading/entry screen (Design Team first build)
- c84d5e1 2026-12-03 (Ahmed's assistant) chore: fix npm install (esbuild), add tests, README, CI, review log
- 29ad0fc 2026-12-03 (Ahmed's assistant) docs(AI-LOG): log, decisions and handoff for release-prep branch; code comments
- 8ec6f59 2026-12-03 (Ahmed's assistant) chore: move CI to docs/ci.yml.example (push token lacks workflow scope)
- 784ab62 2026-12-03 (Ahmed Nasr) Full archive 1/4: game tree (unchanged) + START-HERE index + AI-LOG handoff entry 2026-12-03
- fd3eb91 2026-12-03 (Ahmed Nasr) Full archive 2/4: tests/ (54 verification suites) + sim-battery/
- b159c5d 2026-12-03 (Ahmed Nasr) Full archive 3/4: PLANS/ root — MASTER priority list, amendments B8-B79, fun consultation, designs, senior reviews, roster
- a0a769a 2026-12-03 (Ahmed Nasr) Full archive 4/4: PLANS/ subdirs — plans #13-#18, auditor maps, katib, mega-audit, GOAL + plans index
- fc14147 2026-12-03 (Ahmed's assistant) Merge remote-tracking branch 'origin/main' into chore/release-prep-mouse-review
- 3d9e68d 2026-12-03 (Ahmed's assistant) test: wire bun verification suites (run-suites.sh, test:suites), exclude tests from tsc, refresh docs
- 891967c 2026-12-03 (Ahmed's assistant) feat(preview): VITE_BASE support, deploy-preview script, netlify.toml, docs/PREVIEW.md
- 1466657 2026-12-03 (Ahmed's assistant) preview: pr-1 (891967c)
- e8daa4a 2026-12-03 (Instinct Agent) feat(palace): item 25 read-only royal budget statement tab
- bf11de5 2026-12-03 (Ahmed's assistant) preview: pr-2 (e8daa4a)
- deec115 2026-12-03 (Instinct Agent) chore(log): claim item 28 dissimilarity board on workboard
- 3218dfa 2026-12-03 (Ahmed's assistant) preview: latest (e8daa4a)
- 5042699 2026-12-03 (Instinct Agent) feat(preview): deploy 'latest' to site root as the combined published link; index moves to /previews/
- 1d56513 2026-12-03 (Instinct Agent) merge: combined preview tooling (latest at site root)
- 870315b 2026-12-03 (Ahmed's assistant) preview: latest (1d56513)
- e74ad95 2026-12-03 (Instinct Agent) feat(audit): item 28 dissimilarity board with per-dimension caps
- 57b11c2 2026-12-03 (Instinct Agent) merge: item 28 dissimilarity board
- aef8f30 2026-12-03 (Instinct Agent) test(phase2): per-system simulation snapshot suite (51st suite)
- 1c73024 2026-12-03 (Instinct Agent) merge: phase 2 snapshot suite
- 97b6f5e 2026-12-03 (Instinct Agent) feat(audit): print wealthlessPct per kingdom in sim-mega end metrics
- 0d5cdea 2026-12-03 (Instinct Agent) merge: dissimilarity board as measurement base
- 0fede04 2026-12-03 (Instinct Agent) docs(phase3): fresh 48-month poverty measurement in Mouse briefs
- 8c23a44 2026-12-03 (Instinct Agent) docs(phase3): design philosophy, economy coherence plan, 48m board verdict + vectors
- 8e18397 2026-12-03 (Instinct Agent) feat(economy): L1 advisor auto-approval of waiting business land requests at month boundary
- 5f32bd4 2026-12-03 (Instinct Agent) merge: phase-3 measurement + L1 auto-approval
- 34953fb 2026-12-03 (Instinct Agent) docs: L1 evidence, AI model phase plan
- d7a397d 2026-12-03 (Instinct Assistant) feat(measure): seeded wealth repeat rig (SIM_FOUNDER_SEED pins founders, gini/employment/ownership metrics) + expanded economy coherence map (owner scope 2026-12-03: wages, purchasing, bourse, shops, alliance discounts, contracts, asset sales, alliances+enmity consequences, all interaction pairs, sanction hooks for later politics)
- ca142c3 2026-12-03 (Instinct Assistant) measure: traj tracks pending requests + private plots; first seeded 48m wealth numbers (DECEITFUL/HONEST/GREEDY, seeds 1-2) — zero land requests generated in every run; self-contribution gate unreachable on wage income
- c54cc45 2026-12-03 (Instinct Assistant) measure: KIND seed1 48m (wealthless 58.5, gini 0.86, employed 17.1)
- 0019db1 2026-12-03 (Instinct Assistant) docs: concessions/franchises rung in economy coherence map
- 8dc820d 2026-12-03 (Instinct Assistant) docs: king levers on ownership ladder
- df9fe47 2026-12-03 (Instinct Assistant) docs: due diligence + citizen profile + national ID plan
- a0cd81c 2026-12-03 (Instinct Assistant) docs: advisor verdict layer + intelligence view
- af89cad 2026-12-03 (Instinct Assistant) docs: private banks under PB central role
- d174435 2026-12-03 (Instinct Assistant) docs: economy checklist (done/not yet, verified against repo)
- 85a2321 2026-12-03 (Instinct Assistant) docs: private bank failure decision (depositors lose, PB discretionary support)
- 21b9234 2026-12-03 (Instinct Assistant) feat(economy): national ID + persistent econHistory per citizen (econProfile.ts), hydrate backfill/cleaning, 53rd suite econ-profile
- 77c9b33 2026-12-03 (Instinct Assistant) feat(economy): due-diligence score + advisor verdict (dueDiligence.ts), gates auto-approval with logged reasons, 54th suite
- 934a6ab 2026-12-03 (Instinct Assistant) feat(economy): concessions pure core (price law, king levers, exact revenue split) + tests
- f40fac0 2026-12-03 (Instinct Agent) docs: in-game offline AI model research (verified licenses, sizes, plan)
- 60c0442 2026-12-03 (Instinct Agent) feat(economy): concession state, SET_KING_LEVERS + GRANT_CONCESSION, holder revenue split in the spending path, tests
- c1beda6 2026-12-03 (Instinct Agent) feat(ai): stochastic judgment engine; advisor auto-approval and concession grants now sampled with reasons, mood, risk, incomplete info
- 13f3163 2026-12-03 (Instinct Agent) feat(ai): People's Bank loan judgment + hiring by softmax choice; tests
- 63848d4 2026-12-03 (Instinct Agent) sim: SIM_KING policy variants (SUBSIDIZER/TAXER/LAISSEZ) + runner; finding: personas never build leisure venues and the treasury is 0, so no concession occurs
- 574e8cf 2026-12-03 (Instinct Agent) sim: controlled king-policy experiment (3 seeds) + honest result
- 88db656 2026-12-03 (Instinct Agent) feat(ui): citizen economic profile section (ID, savings, holdings, timeline, file reading badge) + search helper; tests
- aadf158 2026-12-03 (Instinct Agent) feat(economy): private banks pure core (exact ledger, reserve law, failure settlement, sampled People's Bank rescue) + tests
- 29481e8 2026-12-03 (Instinct Agent) feat(economy): private banks wired into state + monthly life + failure; tests
- 0b8c44e 2026-12-03 (Instinct Agent) docs: mind state, habits, heredity, per-device LLM design
- 535a910 2026-12-03 (Instinct Agent) feat(mind): persistent mind state, habits, heredity; decision log for training; distillation plan
- a770df3 2026-12-03 (Instinct Agent) feat(mind): bank deposit/run decisions use mind + habits, failure leaves memory; distillation experiment
- 13ad71e 2026-12-03 (Instinct Agent) feat(llm): adviser layer (validate, fallback, non-blocking, lazy), 20 Arabic cases, stub-model tests; distillation sweep result
- 5dd2bbb 2026-12-03 (Instinct Agent) feat(mind): concession holder decides with his own mind (risk, king-fairness belief)
- dc60387 2026-12-03 (Instinct Agent) feat(mind): bank owner remembers defaults and weighs grudges when lending; citizen search box
- 5250e4a 2026-12-03 (Instinct Agent) feat(llm): model storage guard (persist + quota check), browser caching findings
- 13bbdd4 2026-12-03 (Instinct Agent) docs: checklist statuses
- a0b11b3 2026-12-03 (Instinct Agent) feat(mind): stronger bank distrust after loss; paired behavior study
- 0d773d9 2026-12-03 (Instinct Agent) feat(mind): land decisions feed requester's king-fairness belief; hiring owner memory tilts applicant scores
- 7971975 2026-12-03 (Instinct Agent) feat(mind): life events shape existing minds; opinionTilt for hiring with tests
- b7bd0ed 2026-12-03 (Instinct Agent) docs+script: mind size measurement
- 06ceb22 2026-12-03 (Instinct Agent) feat(llm): WebLLM runtime behind opt-in toggle (lazy chunk, WebGPU-gated, fake-lib tests)
- 7d7a0c2 2026-12-03 (Instinct Agent) feat(economy): business financing: banks lend against a citizen's business, foreclose on default; tests
- 2e100b6 2026-12-03 (Instinct Agent) Consequence engine: judged sanctions/embargo/enmity, conserving markup, sanitizer (pure module + tests)
- c19a81c 2026-12-03 (Instinct Agent) Contracts, asset sales, traits-as-demand, shock propagation (pure modules + tests)
- d3f6cfa 2026-12-03 (Instinct Agent) Realism diagnosis: why no private businesses emerge (measured), logged in checklist
- 60bc11b 2026-12-03 (Instinct Agent) Bourse-tied concession pricing curve (smoothed, tanh) + tests
- e6bdac5 2026-12-03 (Instinct Agent) Concession quote uses the smoothed bourse curve when basket history exists (GRANT_CONCESSION passes the last 12 mizan snapshots)
- f0ef88a 2026-12-03 (Instinct Agent) Shock propagation into bourse rollover (opt-in param), shocksFromCover + tests
- b955a12 2026-12-03 (Instinct Agent) Employment contracts (judged quit/dismiss, conserving wage settlement) + tests
- b7517a6 2026-12-03 (Instinct Agent) Central bank recirculation policy (judged, conserving) + sim flag SIM_RECIRC (off by default) + measurement
- d720ea2 2026-12-03 (Instinct Agent) Central bank recirculation wired into monthly paths behind default-off flag (SET_CENTRAL_BANK_RECIRC) + wiring tests; docs: server hosting options for the adviser model
- f0285b2 2026-12-03 (Instinct Agent) sim-mega: SIM_RECIRC=game switches on the real in-game flag
- 5154f20 2026-12-03 (Instinct Agent) sim-mega: SIM_RESERVE knob (default 0)
- 4a6e23c 2026-12-03 (Instinct Agent) central bank: start-up stake to one biz-ready jobless citizen (target 220), flag-gated; test
- e722d9f 2026-12-03 (Instinct Agent) Land-gap loans: private banks may lend the gap between cash and a pending land price, plot pledged; flag landGapLoans (default off); tests
- 54d142f 2026-12-03 (Instinct Agent) docs: own-model roadmap and NPC market design (planning only)
- 2abf2c5 2026-12-03 (Instinct Agent) Decision ids + outcome join for bank lending (logging default off, decisions unchanged); tests
- 04136a4 2026-12-03 (Instinct Agent) Own-model net runtime (shadow only): netJudge.ts, trainer, lending nets (5.5 KB), tests
- 0b12452 2026-12-03 (Instinct Agent) Net advisor (default weight 0, cap 0.5): blends the net into p; harness gate; SIM_NET knob
- 526a66a 2026-12-03 (Instinct Agent) outcome-relabel study script; sim-mega: SIM_BANKS opens 2 private banks, worldGold counts bank reserves
- 4734d0b 2026-12-03 (Instinct Agent) NPC market module: judged own-price offers with logged reasons, conserving settlement, king purchase (not wired)
- 7b54b2e 2026-12-03 (Instinct Agent) NPC market wired: flag npcMarket (default off) re-prices private businesses monthly; transport order price reads cube.askMult; tests
- 86a0d90 2026-12-03 (Instinct Agent) test: npc market ask price on transport orders (10 checks)
- 3307ce3 2026-12-03 (Instinct Agent) King purchase wiring: under npcMarket the king judges (decideKingPurchase) whether to buy a private seller's goods at his ask; no = goods stay unsold; tests
- 71b05d8 2026-12-03 (Instinct Agent) Board geometry in one module (default 12x12, identical behavior): cellIndex/inBoard helpers replace row*GRID_SIZE+col; board test; docs
- 1ad72b4 2026-12-03 (Instinct Agent) Sparse board: ids stable, columns 0..49, unbounded rows; land purchases materialize neighbours; save marker; tests; sim SIM_BOARD=sparse
- 55bff10 2026-12-03 (Instinct Agent) SET_SPARSE_WORLD switch (default off); sim SIM_BUYLAND fixes persona land rule, SIM_KINGGOLD experiment; tests
- 531aff4 2026-12-03 (Instinct Agent) 3D math follows the board: worldToCell for any existing cell, panLimit from board extents, province path check via inBoard; extents API; tests
- b28388f 2026-12-03 (Instinct Agent) Preview hooks: save keys take VITE_SAVE_SUFFIX (previews never share saves with the live game); ?sparse=1 turns on the sparse world
- 8dc7710 2026-12-03 (Ahmed's assistant) preview: strip-world (b28388f)
- 6a98696 2026-12-03 (Instinct Agent) Terrain plane grows with sparse-world extents (default size unchanged)
- 4fad9eb 2026-12-03 (Ahmed's assistant) preview: strip-world (6a98696)
- e44fc4b 2026-12-03 (Instinct Agent) Sparse world: scatter rocks, bushes and palms around far cells (no-op on default board)
- 0e16bb3 2026-12-03 (Ahmed's assistant) preview: strip-world (e44fc4b)
- af27c8b 2026-12-03 (Instinct Agent) Docs: online shared world design plan (strips, sharing, sync, hosting, security)
- d66fb73 2026-12-03 (Instinct Agent) Sim: SIM_TRAJ monthly gold flow and SIM_SELLALL surplus-selling persona (experiments, default off)
- 6f209d4 2026-12-03 (Instinct Agent) Bind staffed 3D workers to real registry citizens with the same job so employed citizens open the full profile
- a61e7d5 2026-12-03 (Instinct Agent) Crew scaling flag: crew size by difficulty/economics, plot cap 5 (default off, default hash unchanged)
- c5a2e39 2026-12-03 (Instinct Agent) Crew scaling: explicit heavy/light classes (build-cost anchor fence), basic food farms unchanged
- c507232 2026-12-03 (Instinct Agent) Revert "Bind staffed 3D workers to real registry citizens with the same job so employed citizens open the full profile"
- ab11b6b 2026-12-03 (Instinct Agent) Citizen card: an unmatched drawn worker is labeled temporary labor, never a borrowed profile (fallback binding reverted)
- 102139c 2026-12-03 (Ahmed's assistant) preview: profile-fix (ab11b6b)
- 9e87760 2026-12-04 (Instinct Agent) Crew scaling: partial staffing — a short-handed vacancy opens at its coverage instead of going dark
- 0965115 2026-12-04 (Instinct Agent) Temp-labor card: label the seat's shift as the seat's, not a person's schedule
- 4b420bb 2026-12-04 (Instinct Agent) King revenue options: shop-share flag (built) + wage-tax measurement harness
- e86cd79 2026-12-04 (Instinct Agent) Unemployed floor flag (item 2) + fix: experiment flags survived no save/load
- 8369b1d 2026-12-04 (Instinct Agent) Floor variant: meaningful stipend via score-weighted lottery + king-revenue suite
- 74419a5 2026-12-04 (Instinct Agent) Crew wage split flag (item 3) + heavy-mix sim hook
- 6f0dbff 2026-12-04 (Instinct Agent) docs: handoff note — project parked, state of the stack, measured results, next steps
