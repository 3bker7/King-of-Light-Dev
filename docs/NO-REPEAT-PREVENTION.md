# No-repeat prevention

Owner rule (احمد, 2026-12-09): **every problem that occurs must produce a
documented preventive action that stops it recurring** — preferably an
automated check/gate where feasible, not only a one-time fix. Keep the
action small enough that it never slows delivery.

## Incident: Cloudflare Pages served a stale bundle (2026-12-09)

- Cause: `package.json` moved `esbuild` to `^0.28.0` while `bun.lock`
  still recorded `^0.25.0`. The frozen install on Cloudflare Pages
  failed, so the previous successful bundle stayed live while newer
  fixes were already pushed. Owner phone tests then measured the old
  build, not the fixes.
- One-time fix: regenerated `bun.lock` in the same change and verified
  the live bundle name changed.
- Preventive action (automated):
  - `scripts/check-lock-sync.mjs` fails when any dependency spec in
    `package.json` differs from `bun.lock` or `package-lock.json`.
  - `npm run build` runs that check first, so a desync cannot build.
  - `npm run check:deploy` runs lock sync + `bun install
    --frozen-lockfile` + lint + build. Run it before pushing whenever
    `package.json` or a lockfile changes.
  - After any push, verify the live bundle actually changed before
    asking the owner to retest; a push alone is not live proof.

## Incident: citizen collisions + blurry low tier (2026-12-09)

- Cause: separation reacted inside 1.6u with a 1.3u/s offset cap, so
  bodies visually met before the offset opened; low tier also stacked
  DPR 1.0 with a 0.9 viewport shrink, compounding blur at 40 FPS.
- Fix: personal space 1.45u, separation sensed at 1.75u with a faster
  lawful offset, earlier non-freezing yield, stronger close steering;
  low tier keeps 1.15x resolution and full viewport, medium 1.5x,
  emergency floor 0.85 viewport. Texture anisotropy raised to 8.
- Preventive action (automated): `tests/collision-quality-test.ts`
  simulates head-on and standing-citizen passing at 40 FPS (clearance
  plus continued travel) and pins minimum resolution/viewport floors.
  Run it with the adaptive/building/perf probes before pushing any
  movement or quality-tier change. Record frame time/FPS and the
  building-contrast probe result before adopting such a change
  (Gemini diagnosis, 2026-12-09; image generation was rate-limited).
  Measured here (desktop, not phone proof): farm60 frame 0.510ms vs
  0.515ms base, overlap 24.8 vs 26.8 pair-sec, contact 54.0 vs 59.1,
  exact stacks 0.0 vs 7.1; building-design contrast probe 18/18.

## Incident: FPS collapse under windows + armed placement after build (2026-12-09)

- Cause: `backdrop-blur` sat over the live WebGL canvas (advisor, bank,
  entry card) and the world kept simulating/rendering at full rate
  under heavy full-screen windows; placement mode also stayed armed
  after a successful build, and a few basic panels/banners had no
  height/width bound for short or narrow screens.
- Fix: solid/translucent backdrops only (no backdrop or CSS blur over
  the scene); `heavyOverlayOpen` in App throttles world drawing to a
  250 ms heartbeat via WorldCanvas -> `WorldEngine.setRenderSuspended`
  (logic ticks untouched, full rate resumes on close); placement exits
  only when the reducer's real cube proves the build succeeded
  (`src/game/placementOutcome.ts`), so a refused tap stays armed;
  level/PRO modals cap height and scroll, fixed banners and the
  active-build banner are viewport-bounded.
- Preventive action (automated): `tests/playtest-perf-ui-test.ts`
  fails if any blur returns to `src`, if the heavy-window throttle
  wiring breaks, if placement success is faked by a refusal or a
  pre-existing building, or if a fixed overlay ships without a
  height bound/scroll. Run it before pushing any overlay, placement,
  or rendering change. Note: no Gemini code was present in this
  sandbox to merge — the fix was implemented and verified locally
  rather than taken as-is.

## Incident: playtest world-logic contradictions (2026-12-09)

- Cause: adulthood was forked across systems (CV/work at 14, marriage at
  15, motherhood at 18 with no father lower bound and generated parent
  gaps below 18); the map counted the player's own kingdom inside the
  nearest kingdoms; embassy/travel self-targets could survive stale UI
  state; the police chip counted civil records instead of guards; play
  time only accrued after King's Coin unlock and could label yesterday
  as today; no truthful last-save/sync indicator existed.
- Fix: one adulthood threshold (18) for marriage, work-seeking and
  parenthood at the entry points; generated parent gaps >= 18; nearest
  means nearest OTHER kingdoms; self-embassy/self-travel rejected in
  logic and UI target derivation; police count means palace guards with
  records labelled separately; play time accrues before unlock (salary
  entitlement stays gated) and stale days display as zero today; a
  last-save marker is written only after the real local save succeeds
  and shown with the cloud-sync state. PRO and Firebase rules untouched.
- Preventive action (automated): `tests/playtest-world-logic-test.ts`
  (25 checks) pins every rule above, including 300 seeded founding
  families. Run it before pushing any citizen-age, labor, marriage,
  embassy, visa, world-map, police-count, play-time, or save-indicator
  change. Gemini code suggestions for this area must pass this gate plus
  frozen install, lint, build/check:deploy, and the relevant suites
  before adoption — never merge them unverified.

## Incident: playtest logic contradictions (2026-12-09)

- Problems: the market sell form opened at a fixed qty 10 (invalid
  against smaller stock, publish silently disabled, developer block
  surfacing only after submit, reservation read as goods lost);
  three screens showed three different worker counts computed three
  ways (bare `jobThemeId` incl. stale records, abstract slot
  capacity labelled as people, strict registry triple); the advisor
  counted flour as food, called an unstaffed farm a food source,
  and called any pile of 20 a sellable surplus; level-locked cards
  (bourse panel, material card, build categories) stayed locked or
  silent even for developer mode / on a phone.
- Fix: sell-form defaults/validation/reservation text derived in
  `src/net/worldMarket.ts` (`getDefaultListingForm`,
  `validateListingForm`, `MARKET_RESERVATION_EXPLANATION_AR`) with
  the developer block shown before any form; one worker-count
  source `src/game/workerCounts.ts` (needed / registered /
  staffedCapacity / vacant / staleRecords, each labelled) read by
  Palace + Inspector; advisor truth helpers in `src/game/advisor.ts`
  (`advisorFoodDaysLeft` via `getTotalFood`, `foodSourceState` via
  `computeStaffing`, `pickAdvisorSurplusResource` above a week
  reserve); one level-gate resolver `resolveLevelGate` in
  `src/game/developerMode.ts` (locked ⇒ condition named,
  developer-active ⇒ actually open; PRO untouched).
- Preventive action (automated): `tests/playtest-logic-test.ts`
  (33 checks) pins defaults for every resource/stock, early named
  refusals, stale-worker exclusion, flour≠food, unstaffed≠source,
  reserve-bound surplus, locked-condition text, developer opening,
  and the wiring of each surface to the single source. Run it
  before pushing any market / labor / advisor / gate change.
- Wiring still owed by the App layer (not touched in this sandbox
  slice): pass `developerMarketBlocked={isDeveloperMarketBlocked(user)}`
  to `MarketOverlay`, `BourseModal`, and `Inspector`, plus
  `isDeveloper` to `BourseModal`. Until then the early developer
  refusal renders only where the prop is supplied; the existing
  handler-level block remains the backstop.

## Incident: remaining playtest recalibration + cross-browser save (2026-12-09)

- Problems: old suites encoded pre-18 adulthood, gold-priced food,
  population-only staffing, and a 62dvh side menu that overlapped the
  dock in landscape; cloud adoption compared totalMonths only, so
  same-month building in another browser was ignored and a stale
  browser could overwrite it.
- Fix: adulthood fixtures now pin 18; family economics pin silver
  prices (9 silver crops, 30 units/person/month); advisor fixture
  supplies real eligible citizens; landscape side menu caps at
  calc(100dvh-186px) while portrait stays 62dvh; cloud freshness is
  totalMonths, then in-game progressSeconds, then updatedAt, on both
  download and upload. PRO untouched.
- Preventive action (automated): header-menus3, advisor-daily,
  construction, family, citizen-life, adaptive-performance, and
  cloud-save-freshness suites pin these rules. Run them before pushing
  age, staffing, advisor, menu-geometry, or cloud-save changes.
  Phone FPS/quality/collision closure still requires Redmi 13 proof.

## Incident: Gemini priorities — clipping, indicators, stale truth (2026-12-09)

- Problems: bottom-right fullscreen chip clipped/covered controls;
  top bar crowded at lg widths; land tags showed a bare number and
  always looked affordable; clock fields could disagree after hydrate;
  FPS sampler published a fake 1 FPS after rAF suspension; advisor
  kept stored no-food/no-water warnings after building; a same-position
  duplicate could appear as nearest neighbour/self-embassy; outer
  terrain was pale and wilderness sparse; collision/quality needed
  continued proof. Gemini suggestions were verified, not merged as-is.
- Fix: safe-area/dynamic-viewport bounds; header overflow guard and
  developer controls move below xl; land tags say «أرض N», follow live
  gold and mark unaffordable; one clock invariant derives time-of-day
  from elapsed total; FPS windows restart after >250ms suspension and
  cap at 120; advisor lines are live-filtered against real farm/well;
  nearest excludes self/same-position duplicates and self-roads are
  filtered; richer terrain tints and denser instanced wilderness with
  no extra draw-call families. PRO untouched.
- Preventive action (automated): `tests/gemini-priorities-test.ts`
  (14 checks) plus `tests/collision-quality-test.ts` (7 checks). Run
  both before pushing narrow-viewport, header, clock, FPS, land-price,
  advisor, world-map, terrain, wilderness, collision, or quality
  changes. Desktop passes do not close Redmi 13 FPS/quality/collision;
  owner phone proof remains required.

## Incident: shared market settled in gold against silver prices (2026-12-09)

- Cause: the cross-kingdom market (`src/net/worldMarket.ts`) charged
  its silver-scale listing numbers (base prices 1..220 silver) as
  GOLD — a 10-silver fish cost 10 gold = 1,000 silver — while the
  bourse, bank, shadow market, and local economy already settle in
  silver. Claims, world-palace fees, and market stats were likewise
  gold-denominated with no version marker, so a naive rename would
  have repriced every stored balance 100x.
- Fix: currencyVersion 2 (`src/net/marketCurrency.ts`). Legacy v1
  docs read as gold x100 (full value preserved); v2 docs carry the
  authoritative `*Silver` field plus a legacy mirror; ambiguous or
  corrupt money is refused, never guessed; new writes are always v2
  and upgrade a legacy doc in the first transaction touching it.
  Local purchase/collect/citizen-import settle from the treasury /
  palace silver purse; legacy gold action payloads convert x100.
  Staged Firestore rules (§16 in FIRESTORE_RULES.md, NOT published
  from the sandbox) accept both shapes, refuse legacy shape once a
  doc is v2, and require a buyer qty-decrease to credit the seller
  claim within the sale split — an old gold-settling client is
  denied atomically against v2 docs. Publish order: rules first,
  then client.
- Preventive action (automated):
  - `tests/market-silver-migration-test.ts` pins value preservation,
    corrupt-doc refusal, split conservation, purse settlement, and
    the dual-shape rules text. Mutation-checked: breaking the x100
    conversion fails it.
  - `tests/firestore-promo-denials-test.ts` pins the five normal-
    account promo denials (mint grant, list codes, count skip,
    backdated, future-dated) as static checks on the staged rules
    text + client redeem transaction, since live denial proof needs
    the published ruleset and a normal account (parent/browser
    stage). Mutation-checked: opening `codes` list or dropping the
    count step fails it. A static pass is never a live pass; real
    promo codes stay forbidden until the §15 live checklist passes.
  - Run both before pushing any market-currency, claim, palace-fee,
    market-stats, or promo-rules change. PRO untouched.

## Incident: close-visual — crossing collisions, dull low tier, rich start (2026-12-09)

- Problems (measured on the parent sandbox, steer-only probe at
  40 FPS): exact head-on with opposite lane seeds min distance
  0.006u (both walkers bent to the same world side), perpendicular
  crossing 0.000u, 4-way 0.029u, opposite lanes contact (<1u)
  20.92 pair-s — crossing bodies were outside the ahead/lateral
  window until too late. Low tier (the tier phones start on) ran
  DPR 1.15 with terrain anisotropy 8. Starting gold 1,500 made the
  dearest building (300) only 20% of the treasury and the essential
  first bundle (farm+well+house+sea = 115) under 8%: no early cost
  was a decision. ChatGPT's centralised quality/collision + 750
  starting-gold suggestion was verified by these measurements and
  adopted only where it held.
- Fix (centralised, no new draw-call families, nobody hidden):
  `computeVisionSteer` (streetPathing.ts, the single steering seam)
  gains a predicted-closest-approach term for moving cross/oncoming
  bodies outside its window plus one shared keep-right convention
  for oncoming ties; `pixelRatioForTier` (qualityGovernor.ts, the
  single quality seam) raises low-tier DPR 1.15 -> 1.2 (+8.8%
  fragments); sand/sand-bump anisotropy 8 -> 16 (terrain only).
  Starting gold 1,500 -> 750, seeded band 1,200-1,800 -> 600-900;
  crops/water 10-day buffer untouched, so session one stays easy
  (bundle 15% of treasury, ~6 bundles funded, dearest building 40%).
- Measured after: head-on minD 2.33u, perpendicular 1.32u (1.19u at
  20 FPS in the wider probe), 4-way 1.29u, lanes contact 7.73
  pair-s, dense crossing contact 94.93 -> ~48 pair-s; perf68 total
  draw objects unchanged 663 (433 buildings + 230 citizens), tsc 0.
  citizen-motion2 remains flaky on BOTH trees (parent 10-12/13,
  here 11-12/13; footprint samples ~0.33% here vs ~0.22-0.27%
  parent — a recorded trade-off, pair/contact seconds not worse).
- Preventive action (automated): `tests/close-visual-test.ts`
  (21 checks: crossing/head-on/lanes clearance + arrival, DPR and
  anisotropy floors, no-hide scan of applyQualityTier, 750/band/
  bundle/dearest/food-water/anchor pins). Proven 8/21 on the parent
  tree, 21/21 here. Run it with collision-quality, gemini-priorities,
  adaptive-performance and perf68 before pushing any steering,
  quality-tier, texture or genesis-endowment change. Desktop passes
  do not close Redmi 13 FPS/quality/collision; owner phone proof
  (40 FPS baseline, DPR 1.2 fragment cost) remains required.

## Incident: close-readiness remainder of the 2026-12-07 audit (2026-12-09)

- Problems: Firestore rules existed only as a copy-paste block in
  `FIRESTORE_RULES.md` (no `firebase.json` / `firestore.rules` /
  `.firebaserc`, so nothing was deployable or emulator-testable from
  the repo); the monthly decision log was written but shown nowhere;
  the NB-043 grammar gate covered only the model conversation path,
  while seed-path generation and the conversation-book display
  shipped lines ungated; movement/FPS evidence had no fixed
  waypoint method, so frame-rate effects were argued, not measured.
- Fix: `firestore.rules` extracted byte-identical from the reviewed
  block + `firebase.json` (auth/firestore emulators) +
  `firestore.indexes.json` + `.firebaserc` (project matches
  `firebaseConfig.ts`); grammar checks extracted verbatim to
  `src/game/grammarGate.ts` (modelWiring re-exports, one source) and
  applied before seed-path recording and before book display
  (failing saved lines show an honest placeholder, rule ids kept in
  the view model, stored log untouched); `src/game/decisionEvidence.ts`
  + CitizenCard section show one latest monthly decision with its
  recorded factors/outcome (null hides, nothing invented).
- Preventive action (automated): `tests/close-readiness-test.ts`
  (28 checks) fails on rules/MD drift, project mismatch, allow-if-true,
  missing catch-all deny, ungated display/generation, invisible or
  fabricated decision evidence, and waypoint arrival/length changing
  with frame rate (60/30/15 FPS) or FPS-sampler p95 drift. Run it
  before pushing any Firebase, dialogue, decision-log, or movement
  change. Emulator compile still requires firebase-tools + Java
  (absent here — reported, not faked); desktop waypoint numbers are
  not phone FPS proof. No live deploy, no PRO change.
- Gemini measurement tool: no Gemini artifact was present in the
  workspace to merge; the waypoint + fpsSampler method above was
  built and verified locally instead of taking external code as-is.
  Any future Gemini tool must pass this gate plus lint/build before
  adoption.

## Incident: close-workers — Gemini ideas audit gaps (2026-12-09)

- Problems (measured, test 3/13 on the parent tree): (1) crew
  extraction + payroll paid EVERY claimant seated on a slot — over
  crewSize, theme-mismatched, duplicated records; (2) duplicated
  synced fax/embassy records raised duplicate advisor alerts and
  inflated the badge; (3) a corrupt shared price (NaN/negative/
  Infinity/0) fell to a floor price instead of the anchor the price
  law promises; (4) a stale out-of-order Blackboard post overwrote a
  newer shared fact and a non-finite month was accepted. The rest of
  the Gemini list already held (labor/housing queues, vision
  separation, stale-advisor filter, silver pricing, episodic memory)
  and was NOT rebuilt; Web Workers/SharedArrayBuffer/new queue or
  pricing engines were rejected as unproven here.
- Fix (smallest safe, one seam each): shared `seatedCrewBySlot`
  (cap + theme match + one job per citizen + id order) feeding both
  crew extraction and payroll; notification dedupe by stable id;
  `liveOrAnchor` guard in pricing; Blackboard stale/non-finite post
  refusal (same-month refresh still lands).
- Preventive action (automated): `tests/close-workers-test.ts`
  (13 checks) fails on over-cap/mismatched/duplicate crew pay,
  duplicate alerts, corrupt-price floor fallback, and stale shared
  facts. Run it with gemini-priorities, noor-brain,
  market-silver-migration, advisor, action-notifications,
  payroll-crew and payroll-v1 before pushing any labor, advisor,
  pricing or shared-memory change. pricing-test 54/7 is pre-existing
  (identical on parent pricing.ts; stale pre-silver anchors).
  Desktop passes are not phone proof. No push, no PRO change.

## Incident: fabricated monopoly evidence + silent harness builds (2026-12-09)

- Problems: (1) `monthlyProcessor` computed
  `monopolyShare: marketSlots > 1 ? crown/marketSlots : 0.3`, so a
  kingdom with NO market slot — or one private slot — was fed 30%
  crown-monopoly evidence into kingdom path memory every month,
  and a single crown slot (a real monopoly) was understated as
  0.3. (2) The existing offline harness (family/class tests)
  placed its well with no stone in the warehouse and its house on
  the palace cube; both builds were silently refused, so those
  sims measured a sea+farm kingdom while naming a richer one.
- Fix: one pure source `monopolyShareFromSlots(crown, private)` in
  `src/game/pathMemory.ts` — 0 slots -> 0 (no evidence), 1 crown
  -> 1, 1 private -> 0, otherwise the real ratio; forged/negative
  inputs bounded. `monthlyProcessor` reads only that. Proven
  before/after: (0,0) 0.3->0, (1,0) 0.3->1, (0,1) 0.3->0,
  (3,1) 0.75->0.75.
- ChatGPT review merged where suitable (verified, owner specs
  kept): crown share alone hid a PRIVATE monopoly (one citizen
  owning every shop read 0), so evidence now also carries real
  HHI concentration `marketHHIFromOwners` (crown = one owner,
  each private owner separate; 0 slots -> 0, single owner -> 1,
  four equal owners -> 0.25, private 3/4 + crown 1/4 -> 0.625).
  Monopoly/trust targets read concentration; coercion stays
  crown-only. Crown share itself is NOT replaced, and no top-10%
  cap was invented: richest-10% wealth share (ceil(pop/10),
  gold + silver purse) is now MEASURED in every run because
  rich-class % alone can read 0 while one citizen holds all
  citizen wealth. Limitation: HHI weights slots equally — no
  per-slot crown sales exist to weight by, so none are invented.
- Preventive action (automated): `tests/economy-certification-test.ts`
  pins the monopoly + HHI truth tables, the top-10% measurement
  (equal wealth -> 10%, one holder -> 100%, zero total -> 0),
  silver start 1..20 with 20 not a
  cap (bread 20->27 under strong demand), and asserts every
  harness build actually landed (materials bought first, lawful
  positions) — a refused build now throws instead of silently
  certifying the wrong kingdom. Full gate, sequential:
  `bun tests/economy-certification-test.ts` (6 seeds x 4 ruling
  patterns x 36 months + reproducibility + resume reruns; measured
  output in `docs/ECONOMY-CERTIFICATION-MEASURED.txt`). Quick
  preventive form: `CERT_MONTHS=6 CERT_SEEDS=4242
  CERT_PATTERNS=inclusive,extractive bun
  tests/economy-certification-test.ts`. Run the quick form before
  pushing any path-memory, monthly-processor, tax, wage, price or
  save/resume change; run the full gate before claiming the
  economy certified. Gates are owner rules only (rich+investor
  <= 30%, silver start, exact silver conservation, divergence of
  ruling patterns, same-seed reproducibility, resume identity) —
  no fixed balance value or poverty/employment band is encoded.
  PRO untouched.

## Economy Runtime Bridge v1 Shadow (2026-12-09)

- Spec (ChatGPT, verified before merging): annual shadow run at
  each 12-month boundary, called after the month in BOTH paths
  (live TICK monthly heartbeat and offline `simulateOfflineProgress`), saving schema/seed/lastAdvancedMonth,
  GoldLedger settled before save, 16 tests, and no change to game
  balances/population in Shadow.
- Merged as `src/game/economyRuntime.ts` +
  `economyShadow` on GameState/PersistedSaveData (absent until the
  first crossing, so younger saves stay byte-identical). The
  shadow rebuilds deterministically from its seed by replay
  (no state blob in the save); each year's movements settle into
  the shadow sink before the record is saved; `save.ts` drops the
  record if world silver or population moved across the bridge.
  Replay is bounded (120 years, 10 catch-up years per restore);
  forged schema/month records are dropped on hydrate.
- Preventive action (automated): `tests/economy-runtime-test.ts`
  — exactly 16 checks incl. idempotence, resume identity, forged
  records, an offline crossing proving gold/population/citizens
  identical with and without shadow creation, and a live TICK
  crossing creating shadow year 1. Run it
  before pushing any save/offline/economy-layer change. Note: the
  bridge imports the TS economy layer into the game bundle for the
  first time; bundle size must be re-measured before any push.
  PRO untouched.

## Template for the next problem

1. Name the problem and its proven cause.
2. Fix it once.
3. Add the smallest documented preventive action — an automated
   check/gate where feasible — and record it here.
4. Prove the check fails on the old state and passes on the new one.
