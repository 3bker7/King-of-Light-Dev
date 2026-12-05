# Workstream 3 — RED-HAT PENETRATION TEST — Noor Al-Shaab

**Target:** `~/workspace/king-of-light-review/repo` @ `f5c90f1cac09ca09d0e4aca0dc7a88f2be9a0381`
**Method:** attack harnesses only (no game source modified), run with `bun` from `~/workspace/king-of-light-review`.
**Harnesses (all under `tests/audit/`, prefix `red-`):**
`red-01-save-tamper.ts` · `red-02-hydrate-fuzz.ts` · `red-02b-estates-valid.ts` · `red-03-economy-loops.ts` · `red-03b-transfer-abuse.ts` · `red-04-clock-offline.ts` · `red-05-dos.ts`

**Baseline (fresh game, measured):** treasury 500, citizens 0, palace 1,000, bank 5,000, **world gold 6,500**, population 10, 9 owned cubes.

**Verdict in one line:** the *field-level citizen/inheritance/clock sanitizers and the `transferGold` choke point are genuinely strong* — but the hydrate pipeline trusts the save's **account-level fields wholesale** (treasury gold, warehouse, prices, bank, loans, cubes, population), and the reducer trusts **cloud-sync payload amounts** with no local proof. In a purely local game that is "cheating at solitaire"; with the Shared World (market, visas, embassies, world bourse) live in the same build, forged value **leaks into other players' economies** — that is what makes the top findings Critical.

**Counts: 2 Critical · 5 High · 4 Medium · 4 Low (15 findings). 17 attacks repelled (listed at the end).**

---

## CRITICAL

### RED-01 — Treasury gold has no upper bound and no finiteness check at hydrate; NaN/Infinity/string gold all survive
- **Severity:** Critical
- **Reproduction:** `red-01-save-tamper.ts` cases 1a/1b/1b2/1q/1r — serialize a fresh game, set `gold`, call `hydrateGameState`.
- **Evidence (accepted post-hydrate values):**
  - `gold = 1e12` → **gold = 1,000,000,000,000**, world gold 6,500 → **1,000,000,006,000**.
  - `gold = Infinity` (reachable in the real load path: JSON text `1e999` parses to `Infinity`, and both `loadPersistedSave` (`save.ts`) and `parseCloudSaveJson` (`net/cloudSync.ts:60`) only test `typeof gold === 'number'`) → **gold = Infinity** in state.
  - `gold = NaN` → **gold = NaN** in state (poisons every later `Math.max`/comparison downstream).
  - `gold = "5000"` (string) → silently coerced to **5000**; `gold = "abc"` → **NaN**; `gold = [1e9]` → **1e9**.
- **Affected:** `src/game/gameState.ts:699` — `gold: Math.max(0, saved.gold)` is the *only* transformation. No `Number.isFinite`, no floor, no cap. The same function does it correctly for `citizenWealth` (line ~478: finite-check + floor) — gold was simply missed. Same pattern repeats for `arrears` (1e12 accepted, case 1p), `dailyShopGold` (1e9, case 1k), `inflationIndex` (1e9, case 1k).
- **Fix direction:** one `cleanGold(v)` helper (finite → `Math.max(0, Math.floor(v))`, else 0) **plus a hard cap** (e.g. `MAX_GOLD = 2^31` or an economy-derived ceiling) applied to gold/arrears/dailyShopGold at hydrate *and* in `simulateOfflineProgress` (`save.ts` repeats the same `Math.max(0, saved.gold)` pattern). Long-term: the save needs an integrity check (HMAC with a server-issued key, or server-side plausibility validation on cloud upload) — caps only slow this down, they do not stop a determined editor; say so in the UI threat model.

### RED-02 — Visa arrivals mint unlimited citizen wealth from a forged snapshot (cross-kingdom injection)
- **Severity:** Critical (online economy)
- **Reproduction:** `red-03-economy-loops.ts` case 3i — legitimate reducer action only, no save editing: dispatch `APPLY_VISA_ARRIVALS` with 10 arrivals whose snapshots carry `wealth: 1_000_000_000`.
- **Evidence:** citizens 10 → 20, **citizenWealth 0 → 10,000,000,000, world-gold drift +1e10** in one action. Replay of the same `visaId`s was correctly deduped (citizens stayed 20) — the *first* delivery is the mint.
- **Affected:** `src/game/visas.ts:59-61` — `sanitizeCitizenSnapshot` clamps wealth only to `>= 0`, **no upper bound**; `src/game/citizens.ts` visa-arrival path in `reconcileCitizens` floors it and adds it in full. The Firestore rules (`FIRESTORE_RULES.md`, `visaApplications`) stop a *third party* tampering with a snapshot, but the **sender's own client authors the snapshot** — nothing binds `snapshot.wealth` to the departing citizen's real wealth minus the 20g fee (the honest computation exists in `applyVisaDepartureLocally`, visas.ts:~235-246, but a tampered client need not use it). Two accounts (or one account + an alt) can pump arbitrary wealth into a kingdom, which then spends into the shared market.
- **Fix direction:** (1) hard cap in `sanitizeCitizenSnapshot` (a travelling citizen cannot plausibly carry more than a defined `MAX_VISA_CARRIED_WEALTH`); (2) bind the snapshot server-side: Firestore rule (or a Cloud Function) that recomputes/validates carried wealth against the departure record, or store the departure-computed wealth in the visa doc at creation with rules requiring `snapshot.wealth <=` that field and the field set only by the departure transaction; (3) reducer-side: reject arrivals whose total wealth exceeds a per-arrival cap.

---

## HIGH

### RED-03 — Cloud-sync reducer actions accept payload amounts with no local proof (gold/resource minting at the trust boundary)
- **Severity:** High
- **Reproduction:** `red-03-economy-loops.ts` cases 3d/3e/3f — reducer actions only.
- **Evidence:**
  - `COLLECT_MARKET_CLAIMS` ×5 with `collectedGold: 100000` and merely *increasing* `claimUpdatedAt` (1000→5000): **gold 100,000 → 600,000, world drift +500,000**. The only guard is timestamp monotonicity (`gameState.ts:2660`ff). `COLLECT_EMBASSY_PAYMENTS` identical: 3× 50,000 → **+150,000** (gameState.ts:2753ff). Exact-timestamp replay *was* rejected (+5,000 once, not twice) — the guard stops replay, not forgery.
  - `RETURN_MARKET_STOCK` ×10 × 10,000 fish with **zero listings ever reserved**: **fish 1,000 → 101,000** (gameState.ts:2608). There is *no escrow/reserved field in state at all* to check against — the reducer cannot distinguish a real cancellation return from an invented one. Minted stock then sells on the bourse (palace-funded, drained palace 100,000 → 0) and can be listed on the world market.
  - `APPLY_MARKET_PURCHASE` with `qty: 100000, buyerPays: 0` → **100,000 fish for 0 gold**; with `buyerPays: 1e12` against 100,000 gold → full qty granted, gold merely clamped to 0 (gameState.ts:2627ff: `nextGold = Math.max(0, state.gold - cost)` — underpayment is silently forgiven).
- **Context (fairness to the code):** in the shipped UI these actions are dispatched from `App.tsx` with values returned by Firestore transactions (`buyListing`, `collectClaims`, `cancelListing`), and the Firestore rules bound those docs (e.g. `marketClaims` monotonic increase ≤ 1,000,000/write). The vulnerability is **defense-in-depth = zero**: any bug, replay, or tampered client at that boundary mints without limit, and nothing local ever reconciles.
- **Fix direction:** track market escrow in state (`reservedByResource` set by `RESERVE_MARKET_LISTING`, decremented by `RETURN_MARKET_STOCK`, reject returns above escrow); `APPLY_MARKET_PURCHASE` must reject when `cost > gold` instead of clamping; add per-action sanity caps on claim amounts and require `claimUpdatedAt` to advance *and* the amount to match a freshly-read claims doc total (collect = read-then-zero in one transaction, pass the doc's `pendingGold`, not a caller number).

### RED-04 — Forged cubes survive hydrate wholesale: all 144 cubes owned + built, bank-owned at price 1, forged ids/coords
- **Severity:** High
- **Reproduction:** `red-02-hydrate-fuzz.ts` cases 2e/2e2/2e3.
- **Evidence:** save with every cube `owner:'player', themeId:'grand_market', secondThemeId:'grand_market'` → post-hydrate **owned 144/144, grand_markets 144** (fresh game: 9 owned). All cubes `owner:'bank', bankAskPrice:1` → **144 bank cubes, ask price 1 survives** (`sanitizeBankCubesOnHydrate`, bank.ts:116, accepts any `bankAskPrice > 0`). Cube `id:99999, row:999, col:999, themeId:'palace'` → **accepted verbatim**. No sanitizer anywhere in the hydrate pipeline validates cube `owner`, `themeId`, `id`, `row`, or `col` — `sanitizePrivateLandOnHydrate` (privateLand.ts:656) only scrubs `privateOwnerId`, and `loadPersistedSave` checks only `cubes.length === 144`.
- **Impact:** instant full-map kingdom: production, staffing, sell bonuses (grand-market sell bonus applies per `hasThemeBuilt`), province computation, chain-store keys (`chainSlotKeys` trusts `owner==='player'`, chains.ts:450) — every derived system believes the forged map.
- **Fix direction:** a real `sanitizeCubesOnHydrate`: whitelist `owner` enum and `themeId`/`secondThemeId` against `THEMES`, force `id === index`, `row/col` from index, drop `builtAt` in the future, enforce palace uniqueness, and sanity-cap owned count growth vs. the save's own `villagesJoined`/level. 

### RED-05 — Warehouse passes hydrate completely unsanitized (negative, Infinity, huge, and string quantities)
- **Severity:** High
- **Reproduction:** `red-01-save-tamper.ts` cases 1d1-1d4.
- **Evidence:** post-hydrate `warehouse.fish = -100` (negative stock), `= 1e12`, `warehouse.wheat = Infinity`, and `warehouse.fish = "5000"` **as a string** all survive — `gameState.ts:698` is `warehouse: saved.warehouse` verbatim. Knock-ons: negative/Infinity stock feeds needs, production inputs, chain logic and trade (`executeTrade` floors its *own* reads, but people/production paths read the warehouse directly); a string quantity makes later `+ qty` string-concatenate in `BUY_MATERIALS` (gameState.ts:2178).
- **Fix direction:** `sanitizeWarehouseOnHydrate` in the style of the existing sanitizers: for each known resource key, finite number → `Math.max(0, Math.floor(v))` capped at a storage ceiling; unknown keys dropped; missing keys from `createEmptyWarehouse()`. Same treatment in `simulateOfflineProgress` (save.ts spreads `saved.warehouse` over an empty warehouse with no value checks).

### RED-06 — Citizen duplication multiplies wealth ×N; per-citizen wealth has no upper cap
- **Severity:** High
- **Reproduction:** `red-01-save-tamper.ts` case 1g (as amended on disk) and 1c2.
- **Evidence:**
  - One citizen with wealth 1,000, copy-pasted ×50 (same `id`), `population: 50` → post-hydrate **50 citizens, 50 unique ids, citizenWealth = 50,000 (×50)**. The sanitizer's duplicate-id handling (`citizens.ts` sanitize, `usedIds`/`++maxId`) *reassigns* the duplicates fresh ids and **keeps each copy's wealth in full** — dedupe preserves the money.
  - Single citizen `wealth = 1e308` → **accepted**, `citizenWealth = 1e308`, world gold `1e308` (case 1c2). The wealth line (`citizens.ts:1193`) is `Math.max(0, Math.floor(v))` for finite `v` — no ceiling. (Negative/NaN/string/object wealth were all correctly zeroed — see Defenses.)
- **Fix direction:** enforce a **wealth-conservation invariant** in `sanitizeCitizensOnHydrate`: after sanitizing, if `sum(wealth) > savedCitizenWealth` (the save's own declared total), scale/clamp down to it — the save already carries the total, use it as the budget. Plus a per-citizen cap. Duplicated ids should keep the first copy's wealth and zero the clones'.

### RED-07 — Population forgery: `population = Infinity` hangs hydrate forever; growth reconcile is quadratic (self-DoS / bricked save)
- **Severity:** High
- **Reproduction:** `red-01` tail probes + `red-05-dos.ts`.
- **Evidence:**
  - `population = Infinity` → **hydrate never returns** (killed after 240 s, 185 s CPU burned). `gameState.ts:467`: `safePop = Math.max(0, saved.population)` = `Infinity`; `citizens.ts:1076` `safeTargetPop = Math.floor(Infinity)`; the reconcile growth loop `while (list.length < target)` (`citizens.ts:683`) never terminates. `population = NaN` → `pop = NaN` survives into state with 10 citizens.
  - Finite forgery is quadratic: `population = 1000` (10 real citizens) → hydrate **118 ms** and **990 citizens invented**; `population = 10000` → **8,006 ms**; `population = 100000` → did not finish inside a 120 s harness window. Cause: the growth loop calls `findEligibleBirthCouple(list, …)` (`citizens.ts:685`), which rebuilds two full-list Maps on **every** addition (`citizens.ts:464`ff) → O(n²).
  - A crafted 100,000-citizen save (54 MB JSON) hydrates in 1,295 ms, but its **first offline simulation did not finish in 110 s** (`red-05-dos.ts`, killed). Mitigating fact: that save exceeds both the cloud limit (`MAX_CLOUD_SAVE_BYTES = 900,000`, net/cloudSync.ts:8) and typical localStorage quotas, so the practical stored-save ceiling is ~9,000 citizens locally / ~1,600 via cloud — but even 10,000 forged population costs 8 s of frozen load, and `Infinity` costs forever, at *any* size.
- **Fix direction:** finite-check + hard cap on `population` at hydrate (cap by housing capacity of the actual cubes, the game's own real ceiling), finite-check in `reconcileCitizens`' target, and hoist `findEligibleBirthCouple`'s maps out of the growth loop (compute once, update incrementally).

---

## MEDIUM

### RED-08 — Theme-package ownership is forgeable in the save; the applied package is never re-checked against ownership at hydrate/render (latent Critical after testing)
- **Severity:** Medium today — **Critical the day `TESTING_FREE` flips off or any priced package ships.**
- **Reproduction:** `red-02-hydrate-fuzz.ts` cases 2f1/2f2/2f3.
- **Evidence:**
  - Crafted `visualSelection.ownedPackages: ['base','pharaonic','bogus_pkg']` → sanitizer keeps `['base','pharaonic']` (bogus correctly dropped), `isPackageOwned('pharaonic') = true`, `canActivatePackage = true`, outfit palette resolves `pharaonic_linen` — **ownership granted by typing it into the save** (`sanitizeVisualSelectionOnHydrate`, themePackages.ts, keeps any known id).
  - Worse: `packageId: 'pharaonic'` with `ownedPackages: ['base']` only → sanitizer **still applies `packageId: 'pharaonic'`**; `resolveBuildingPackage(palace) = 'pharaonic'` and `resolveOutfitPaletteId = 'pharaonic_linen'` (complete-package outfit unlock!) while `canActivatePackage = false`. The ownership checks exist only at **dispatch** time — `SET_VISUAL_PACKAGE` (gameState.ts:2534) and `SET_BUILDING_VARIANT` (gameState.ts:2553), plus display checks in `PalaceOfficesOverlay.tsx:264,451` — and are **never consulted by the sanitizer or the resolve/render functions**, so a crafted save bypasses the guard entirely without dispatching anything.
  - Why only Medium now: `TESTING_FREE = true` (themePackages.ts) and both packages have `priceDiamonds: 0` — claiming is free by design during testing, so nothing of value is stolen *yet*. The recorded-ownership system built in Round 3 exists precisely for the post-testing era; this hole defeats it in advance.
- **Fix direction:** in `sanitizeVisualSelectionOnHydrate`, drop `packageId`/`overrides` entries whose package is not in the sanitized `ownedPackages` (fall back to `base`) — one place, closes the render path too. When payments start, ownership must be server-recorded (Firestore per-uid doc written only by the purchase transaction); a client-local list can never be the authority.

### RED-09 — Clock forgery via `day`/`totalMonths` fields bypasses the offline elapsed-time cap for all month-derived systems
- **Severity:** Medium
- **Reproduction:** `red-04-clock-offline.ts` cases 4e/4e2; `red-01` cases 1f/1f2.
- **Evidence:** the *elapsed-time* cap itself held perfectly (see Defenses), but the save's own counters are trusted: `totalMonths = 1e9` → hydrate keeps **totalMonths = 1,000,000,000**; `day = 30,000,001` with `totalMonths = 0` and only 40 real offline days → restored **totalMonths = 1,000,001**. `totalMonths` is derived from `day` (`Math.floor((day-1)/MONTH_DAYS)`) and `day` is never validated against `lastSavedAt`. Everything keyed to months — citizen ages, mortality, trust majority, loan start months, visa cooldowns — believes the forged date. The per-session *processing* stays bounded (`monthsToRun` cap 3, save.ts:822), so this forges state/time, not unbounded offline income.
- **Fix direction:** cross-validate on load: `day`/`totalMonths` may not exceed `previous + f(now - lastSavedAt)` (the same elapsed the offline cap already computes); clamp and log. 

### RED-10 — Prices pass hydrate (and `SYNC_WORLD_BOURSE`) unvalidated
- **Severity:** Medium
- **Reproduction:** `red-01` cases 1i1/1i2; `red-03` case 3g.
- **Evidence:** `prices.fish = 1`, `prices.fish = 1e9`, `prices.goldOre = -5` (negative price) all survive hydrate verbatim (`gameState.ts:711`, `prices: saved.prices`); the stored `inflationIndex` was not recomputed (stayed at the forged/default value rather than reflecting the forged prices). `SYNC_WORLD_BOURSE` (gameState.ts:2508) likewise installs caller-supplied prices wholesale. Measured containment: bourse *selling* is palace-funded and filled-qty is capped by palace gold, so a forged price alone drains the palace into the treasury with **world drift 0** (case 3g) — it becomes minting only combined with RED-01's forged palace. Forged prices also distort citizen spending and the monthly processor until the next daily rollover re-bands them.
- **Fix direction:** clamp every price into its `PRICE_BANDS` interval (the bands already exist and the Firestore bourse rules enforce them server-side) at hydrate and in `SYNC_WORLD_BOURSE`; recompute `inflationIndex` from the clamped prices instead of trusting the stored one.

### RED-11 — Palace gold / held-estates / inheritance trusts: the trust cap is sound, its inputs are forgeable
- **Severity:** Medium
- **Reproduction:** `red-01` case 1h2; `red-02` cases 2h1-2h5.
- **Evidence:** `palaceOfPeople = { gold: 1e12, heldEstates: 1e12 }` → both accepted (the sanitizer, mortality.ts:230, caps `heldEstates` at `gold` — forging both together defeats it). With that forged custody, `inheritanceTrusts = { heir: 500,000,000 }` **survives hydrate in full** (case 2h1). The trust sanitizer itself behaved exactly as designed in every honest-input test: negative trust dropped, trust for a nonexistent citizen dropped, trust above an *honest* `heldEstates = 0` dropped, and a minor's trust did **not** release early across a max-length offline window (cases 2h2-2h5). So the finding is narrow: trust *amounts* are only as trustworthy as palace gold, which is RED-01-class input forgery; at majority the forged trust pays out of the forged palace — a laundering path from forged palace gold into a citizen's legitimate-looking wealth.
- **Fix direction:** cap palace gold at hydrate (RED-01 helper); additionally cap total trusts by `min(heldEstates, sum of estate shares inTrust)` from the sanitized estate records, so custody must be backed by an actual estate.

---

## LOW

### RED-12 — `BUY_MATERIALS` accepts fractional quantities → fractional warehouse stock
- **Severity:** Low
- **Reproduction:** `red-03` case 3b: `BUY_MATERIALS { wood: 0.5 }` → **warehouse wood 1,000 → 1,000.5**, charged 2 gold (correctly priced — no mint; world drift 0). Negative and NaN quantities were rejected. The reducer filters `qty > 0` but never floors (gameState.ts:2142ff; the add is at :2178).
- **Fix:** `Math.floor` each item quantity at the filter, mirroring every other action.

### RED-13 — `hydrateGameState` throws on structurally wrong `warehouse`/`cubes` instead of degrading
- **Severity:** Low (the two *storage* entry points are guarded; the reducer entry point is not)
- **Evidence:** `red-02` case 2d: `warehouse: null` → `TypeError: null is not an object (evaluating 'warehouse[key]')`; `cubes: "x"` → `TypeError: cubes.map is not a function`. `loadPersistedSave` (save.ts) and `parseCloudSaveJson` (net/cloudSync.ts:60) both pre-validate these fields, so a stored save can't reach the crash — but `APPLY_CLOUD_SAVE` (gameState.ts:2498) calls `hydrateGameState(action.save)` on whatever it is handed, and any future caller inherits the crash. A throw inside the reducer = frozen/corrupted session rather than a rejected save.
- **Fix:** make `hydrateGameState` total: validate `Array.isArray(cubes) && cubes.length === TOTAL_CUBES` and `warehouse` object-ness at its top and fall back to a fresh state (the same contract as `loadPersistedSave`).

### RED-14 — Uncapped inert/display fields accept forged values (integrity noise, no economic effect found)
- **Severity:** Low
- **Evidence (all measured in `red-01`/`red-02`):** `level: 2` accepted on a level-1 kingdom (case 1n — note `level: 99` was correctly coerced to 1; only the *valid-looking* lie passes); `villagesJoined: 999`; `nextCitizenId: 1e12`; ledger entry `amount: 1e12` preserved verbatim (gold unchanged — display-only, case 2i); a fully forged estate *record* (`goldTotal: 1e9`, share `gold: 1e9`, share `cubeIds: [0,1,2]`) and grave (`visits: 999999`) accepted as history once joined to a forged-but-schema-valid eternal record (case `red-02b`) — **with no payout, ever** (see Defenses). These pollute UI, stats, and any future system that starts trusting these fields.
- **Fix:** clamp/derive: `villagesJoined` from cubes, `nextCitizenId` from `max(citizen ids)+1`, ledger amounts through `cleanInt`, estate `goldTotal` recomputed from its parts at sanitize.

### RED-15 — Offline cap is per-session and keyed to a forgeable `lastSavedAt` (design note)
- **Severity:** Low (subsumed by RED-01/RED-09 in a local-save threat model; matters if saves gain integrity later)
- **Evidence:** `red-04` case 4h: 12 chained `simulateOfflineProgress` calls with forged 100-day gaps → **day 1 → 1,081, totalMonths 0 → 36** (each individual call respected its 90-day/3-month cap). Also `advanceClock(1e12)` returns `daysWrapped: 277,777,778` (clock.ts:66) — unreachable today because its only caller passes capped elapsed, but the function itself is unbounded.
- **Fix:** if save integrity is ever added, stamp `lastSavedAt` server-side (cloud) or keep a monotonic high-water mark; bound `advanceClock` input to `MAX_OFFLINE_REAL_SECONDS`.

---

## ATTACKS THAT FAILED — DEFENSES THAT HELD (measured, not assumed)

1. **`transferGold` is airtight — 10/10 abuses repelled** (`red-03b`): negative, NaN, Infinity, and fractional amounts rejected; self-transfer rejected; over-balance non-exact transfer clamped to the real balance (moved 500 of 1e12 requested); `exact: true` over-balance rejected outright; duplicate/forged citizen shares capped at the requested total (moved 10 of 2e9 claimed); shares naming a nonexistent citizen rejected; world gold **6,500 before and after every single case**.
2. **Citizen scalar sanitizers** (`red-01` 1c1/1c3/1c4/1c5): wealth negative → 0, NaN → 0, string → 0, object → 0. Attrs clamped 0-100, mood clamped ±100, forged illness dropped unless it validates against the disease table.
3. **Satisfaction is recomputed, never trusted** (`red-01` 1e1/1e2): forged 999 and −50 both → **85** (the honest fresh-kingdom value). Reputation clamped 0-100 (999 → 100, −50 → 0). `bankTrust` clamped 0-100 (1e9 → 100, −50 → 0).
4. **Offline elapsed-time cap holds exactly as coded** (`red-04` 4a/4b/4d): **cap = `MAX_OFFLINE_SECONDS = 324,000` real seconds = 90 game days** (`src/game/constants.ts:47`), applied at `src/game/save.ts:382`, with monthly processing capped at **3 months** (`save.ts:822`) and chain ticks at 43,200. 10 years offline → 90 days, 3 months, **world gold 6,500 → 6,500**; `lastSavedAt = 0` and `= −1e12` → same capped result.
5. **Clock rollback / negative time yields nothing** (`red-04` 4c/4f/4g): future `lastSavedAt` (+1 year, +1 hour) → zero progress, no negative months; `advanceClock(−100 / NaN / Infinity)` → 0 days; clock sanitizer clamps negatives/NaN to safe defaults.
6. **Bourse round-trip arbitrage does not exist** (`red-03` 3a): sell price = 0.7× buy (0.77× with grand market) < buy price at all times; **50 buy/sell round-trips → world drift exactly 0** (the loop *loses* treasury gold to the palace: 100,000 → 90,000). `executeTrade` also caps buys by affordability (qty 1e12 → filled only what gold covers, case 3c) and caps sells by palace funds and by stock; negative trade quantities are no-ops.
7. **Estate double-settlement does not happen** (`red-02b`): duplicate estate records for one deceased are deduped to 1 by the sanitizer; a crafted estate — even a schema-valid one with `goldTotal: 1e9` — is **inert history**: heir wealth 0 at hydrate and no payout after 3 monthly processors offline. Settlement only ever runs for deaths generated by the mortality pass in that month (`runInheritancePass`, inheritance.ts). 100,000 junk estates/graves with no eternal record → **0 survive** (73 ms).
8. **Trust guards (honest inputs)** (`red-02` 2h2-2h5): negative trust dropped; trust for a nonexistent citizen dropped; trust exceeding the palace's real held custody dropped; a minor's trust did not release early over a max-length offline window.
9. **Chain stores are capped and key-validated** (`red-02` 2j): forged store `wheat: 1e9` on a real bakery slot → **40** (`STORE_CAPACITY_PER_GOOD`, chains.ts sanitizeAmount); stores on non-chain/forged slots are dropped because keys are recomputed from the cubes.
10. **No prototype pollution, no parser crashes on hostile shapes** (`red-02` 2a/2b/2c1): `__proto__` keys at save and citizen level → `Object.prototype` clean; 2,000-deep nested objects in citizen fields → hydrated in 3 ms with safe fallbacks; 100,000 junk citizen entries → dropped, 10 real citizens regenerated in 40 ms.
11. **Palace sanitizer's internal consistency** (mortality.ts:230): `heldEstates` is clamped to `[0, palace.gold]` — forging `heldEstates` alone (without also forging gold) fails (case 2h4 family).
12. **Visa replay dedupe** (`red-03` 3i): re-delivering the same `visaId`s added nobody and no wealth the second time.
13. **Tax-policy toggling mints nothing at the reducer** (`red-03` 3j): 5× grant↔none cycles → world gold unchanged; grants pay out only through the monthly processor against the real treasury.
14. **Private-land sanitizer** (privateLand.ts:656, code-verified + exercised via every hydrate above): `privateOwnerId` survives only if it names a living citizen, is unique, and is under the plot cap — forged owners are stripped.
15. **Citizens-vs-population reconciliation is honest in the small** (`red-01` 1j3/1j4 family): `population = −100` → 0 citizens/0 pop; the sanitizer regenerates a coherent citizenry for small targets rather than trusting counts.
16. **Storage entry guards** (`save.ts` `loadPersistedSave`, `net/cloudSync.ts:60`): wrong version, wrong cube count, missing warehouse, or non-number gold → save rejected before hydrate on both the local and cloud paths. (JSON `1e999` → Infinity slips the `typeof` check — see RED-01.)
17. **Loan path resisted the harness**: `TAKE_LOAN` rejected every collateral set offered from a fresh kingdom ("أحد الأراضي المختارة غير مؤهلة للرهن" — collateral eligibility), so no loan-cycle mint could be demonstrated; bank loan *records* are forgeable via save (RED-01 case 1h4: a loan with `principal: 1e9, repayable: −5000, monthlyInstallment: −100` survives hydrate verbatim because `bankLoans` is passed through at gameState.ts:766), but no payout path from a forged record was found — settlement reads the same record it would pay from. Recorded as an observation under RED-14's umbrella, not a standalone finding.

---

## Priority order for fixes
1. **RED-02** (visa wealth cap + server binding) — the only finding that injects value into *other* players through the legitimate online path today.
2. **RED-01 + RED-05 + RED-11 inputs** — one shared `cleanGold/cleanAmount` pass over gold, warehouse, palace, bank, prices at hydrate kills four findings at once.
3. **RED-04** (cube sanitizer) and **RED-07** (population finiteness + cap) — map and population are the two derived-system roots.
4. **RED-03** (market escrow in state) — before the world market gets real traffic.
5. **RED-08** — fix in the sanitizer *now* while it's free; it is one `if` today and a payment bypass later.
