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

## Determinism / resume identity (2026-12-09)
- Proven causes of same-seed and resume mismatch: wall-clock
  `builtAt`/kingsCoin stamps in the certification harness path,
  module-level gold-ledger counter leaking ids across kingdoms in
  one process, level-2 objectives registering only on a later
  hydrate, and hydrate re-deriving a stored citizen class with
  post-monthly-pass jobs (flipping class + appending history).
- Fixes: placement actions may carry `now` (live default unchanged),
  fresh kingdoms reseed the ledger counter, level-up evaluates
  level-2 objectives in the same step, hydrate derives class only
  where absent and preserves stored verdicts.
- Preventive gate: `bun tests/determinism-resume-test.ts` — 6 months,
  rerun + mid-save resume byte-identical every month. Run before any
  save/hydrate/objective/class/ledger change. PRO untouched.

## Poverty/unemployment valve (2026-12-09)
- Cause: satisfaction/growth ignored jobs, so population grew
  7->35 into 6 job seats; local food exported while citizens bought
  palace imports; living-allowance basket (2 gold) and cap base
  (excluding exports) understated real cost/revenue; founder gate
  ignored the silver purse the build itself counts.
- Fixes: newcomer growth requires a vacant job seat; allowance
  basket measured at real food-channel cost and cap base includes
  export revenue + withheld tax; founder gates count
  wealth + wageSilver/100.
- Measured seed 11, 36 months: pop 35->9, adult employment
  19.35%->66.7%, adult poor 96.77%->11.1%.
- Preventive gate: `bun tests/poverty-valve-test.ts` (12 months).
  Full certification still required before claiming certified.
  PRO untouched; Redmi 13 not claimed.

## Market silver reducer wiring (2026-12-09)
- Cause: App/worldMarket migrated to silver payloads
  (buyerPaysSilver/collectedSilver) but the reducer still read gold
  fields, so cloud purchases were rejected locally after the cloud
  transaction and collected claims credited 0; citizen import
  settlement likewise never ran. tsc caught the dispatch mismatch.
- Fix: reducer settles in silver via purseAdd, legacy gold payloads
  convert x100 exactly once, collect cap 100,000,000 silver.
- Preventive gate: `bun tests/market-silver-migration-test.ts`
  (ALL PASS) + `npm run lint` clean. Run both before any market
  payload change. PRO untouched; Redmi 13 not claimed.

## Frame pacing truth (2026-12-09, Redmi 13)
- Cause: FPS counted rAF callbacks while dt was clamped at 50ms,
  so heavy frames became slow-motion heaviness behind a high FPS
  number. Quality was good and is unchanged (no DPR/tier change).
- Fix: presented-frame recorder (avg/p50/p95/p99/worst, counts
  >16.7/33.3/50ms, sim/render/rest split) published at 2Hz to the
  perf chip; dt preserved to 100ms in <=33ms substeps, excess
  dropped (no spiral). Acceptance = p95/p99/worst + owner feel.
- Preventive gate: `bun tests/frame-pacing-test.ts` ALL PASS +
  lint clean. PRO untouched; Redmi 13 closure not claimed.

## Economy certification rerun (2026-12-09)
- Matrix 6 seeds x 4 patterns x 36 months on true head tree:
  210/220. Determinism rerun+resume identical (f75f4437).
  Market scenario slots=1 HHI=1 silverDelta=0.
- NOT CERTIFIED: seed 11/welfare wealthy 42.86% > 30%; adult
  income poverty 36.36-50% in 9 non-extractive cells > 35% cap.
  Employment 50-100%, arrears 0, silver conserved all cells.
- Poverty now counts wageSilver; income poverty and valid-seat
  matching are success conditions in the certification test.

## Cloudflare stale bundle (2026-12-09, twice)
- Cause: fixes pushed to King-of-Light main while Cloudflare Pages
  kept serving an older bundle (first: stale bun.lock broke the
  frozen install; later: live stayed on assets/index-DfJqOBz_.js
  across several pushes). The owner's Redmi 13 tested stale code
  (heavy game, fake FPS) while reports sounded live.
- Preventive gate: after EVERY push, before claiming live or asking
  the owner to retest, run `npm run build && npm run check:live`.
  It compares the entry bundle in dist/index.html with the bundle
  the live page actually references (cache-busted, polled up to
  180s) and exits 1 loudly on mismatch. A push is not live until
  check:live passes.
- Preventive test: `bun tests/live-bundle-gate-test.ts` ALL PASS
  (stale bundle rejected, propagated bundle accepted).
  Game quality/DPR untouched. PRO untouched.

## Cloudflare build failure: missing NoorBrain economy (2026-12-09)
- Cause: from 249df87 the shadow bridge (src/game/economyRuntime.ts)
  imported ../ai/noor-brain/economy/Economy, but those files were
  never pushed to King-of-Light (NoorBrain lives in King-of-Light-Dev;
  push deltas excluded NoorBrain paths). Local trees copied from Dev
  built fine; Cloudflare's clean clone failed module resolution, so
  every deployment failed and assets/index-DfJqOBz_.js stayed live.
  Reproduced locally by deleting src/ai/noor-brain from a clean copy:
  vite build fails on economyRuntime's import.
- Fix: the 14-file transitive economy closure is now in King-of-Light
  (identical blobs to Dev; Dev already had them, untouched there).
- Preventive gate: scripts/check-import-closure.mjs runs inside
  `npm run build` and fails loudly naming any relative import under
  src/ whose target is missing from the tree. Pre-push rule: build
  the exact tree being pushed and include every closure file in the
  push manifest; then `npm run check:live` after the push.
- Preventive test: `bun tests/cloudflare-build-closure-test.ts`
  ALL PASS. Game quality/DPR untouched. PRO untouched.
- Live proof 2026-12-09: after the closure push (King-of-Light
  21ec05c4) Cloudflare deployed and live moved from
  assets/index-DfJqOBz_.js to assets/index-BoM4t2m6.js. The hash
  differs from the local bun build (index-D4gn8jDv.js) because the
  installer resolves different dependency versions; check:live
  passes with --expected assets/index-BoM4t2m6.js. A changed live
  bundle after a push = deployment worked; exact-hash equality is
  installer-dependent.

## Heaviness after live publish: hidden UI/GC/shadow cost (2026-12-09)
- Owner Redmi 13 still heavy on live index-BoM4t2m6.js: publishing
  is not performance proof. Screenshot carried no frame-time numbers.
- Hidden costs found: FPS + frame-pacing display state lived in App,
  rerendering the whole tree twice a second (p95/worst hitches);
  separation/vision bodies allocated per frame (GC); touch shadow
  map (509 casters at perf68 workload) redrawn every 2nd frame.
- Fix, quality/DPR/details untouched: display components subscribe
  themselves (perf.tsx useFramePacing/useFpsSampler, TopBar own
  sampler), governor sampler feeds logic only; vision + separation
  bodies/buckets pooled; touch shadow redraw every 3rd frame (same
  resolution). Acceptance = lower p95/p99/Worst on device + owner
  feeling it lighter; NOT claimed closed without Redmi 13 proof.
- Preventive test: `bun tests/perf-hidden-cost-test.ts` ALL PASS.
  Rule: never put per-500ms display state in App; pool per-frame
  body arrays; measure frame time, never FPS alone.

## Automatic Cloudflare check after every push (owner ruling 2026-12-09)
- Owner: «عملت ايه فحص كلاودفير بدل ما تقول تحديث ما اتعمل عاوزها
  تلقائي» — the live check must run by itself after every push, not
  depend on anyone remembering or claiming.
- Mechanism: the push helper (custom.github-pat github_api.py) is the
  single choke point for our pushes; a GitHub Actions workflow cannot
  be pushed with the current PAT (no workflows permission), so the
  automation lives in the helper. Before a King-of-Light main push it
  captures the live entry bundle; after the ref is verified it polls
  nourelsh3b.pages.dev (cache-busted, 10s interval, 300s timeout)
  until the live bundle CHANGES from the pre-push baseline, then
  prints PASS with old -> new bundle. On timeout it exits nonzero
  loudly: push landed but NOT live; do not claim live, do not ask the
  owner to retest, check the Cloudflare build log.
- Docs/tests/scripts-only pushes cannot change the bundle: the helper
  runs a live HTTP+bundle-presence check instead of waiting.
  King-of-Light-Dev does not deploy Cloudflare (live deploys from
  King-of-Light main): its push runs the live fetch/report check.
  Emergency opt-out NOOR_SKIP_LIVE_CHECK=1 is logged loudly.
- Repo side: `node scripts/check-live-bundle.mjs --changed-from
  assets/index-XXXX.js` is the same changed-bundle gate for manual
  proof. Preventive test: `bun tests/live-bundle-gate-test.ts`
  ALL PASS (unchanged bundle rejected, changed bundle accepted).
  Game quality/DPR untouched. PRO untouched.

## Deep perf: spatial buckets for pinch/footprint (owner still heavy after DD8, 2026-12-09)
- Owner Redmi 13: still heavy after index-DD8lW64-.js. CPU profile of
  the perf68 workload (68 citizens): footprint/pinch scans were the
  top cost — separation ran up to 8 candidates x 2 passes x every
  body, each scanning every obstacle rect in the kingdom and
  allocating rect/theme objects per call. Draw calls 663, tris 38.7k
  (draw-call bound, not geometry); shadows off at touch start tier.
- Fix: exact per-cell spatial buckets in streetPathing
  (obstacleRectsByCell grown by span cap, footprintRectsByCell),
  pointInFootprintBucket used by isSegmentClear + peopleAgents,
  numeric separation bucket keys, street grid rebuilt only when the
  layout signature changes. No quality/DPR/detail/element change.
- Measured desktop perf68: people update avg 1.53->0.74ms,
  p95 3.24->1.15ms. Preventive test tests/perf-deep-test.ts proves
  bucket spans/pinch/footprint identical to brute-force scans over
  6,460 points (incl. own-field allowance).
- Rule: per-frame spatial checks must read a bucket, never scan the
  kingdom; equivalence to the brute-force law must be test-proven.
  Acceptance still owner Redmi 13 feeling it lighter; not closed.

## Placement preview != execution (P0 five-minute sim, 2026-12-09)
- A vegetable farm failed 3x on empty-looking plots with no valid
  plots highlighted. Root cause: hover preview judged occupancy +
  free-space corridor only (canPlaceThemeOnCubeChecked), while the
  reducer additionally refused on door/passage clearance, the
  genesis farm+sea pair-trap, pledged land and embassy plots — a
  plot could glow valid and still refuse on tap, and nothing showed
  where building WAS allowed.
- Fix: ONE verdict in src/game/placementValidity.ts
  (evaluatePlacement / validPlacementPlots) now serves the hover
  ghost, the valid-plot highlight rings (green owned, gold buyable,
  one InstancedMesh, signature-cached), the land+build offer, and
  reducer execution (PLACE_THEME / PLACE_THEME_WITH_LAND). The
  refusal Arabic is identical in the hover banner and the toast.
  Trap/clearance logic moved out of gameState into the shared
  module; no rule weakened, quality/DPR untouched, PRO untouched.
- Preventive test tests/placement-validity-test.ts 14/14: on every
  owned plot of a fresh kingdom, for farm/sea/house/well, preview
  verdict == reducer outcome and refusal reason identical;
  highlighted farm plots all build; buyable assumeOwned verdict ==
  PLACE_THEME_WITH_LAND; empty-looking refused plots are never
  highlighted and always carry a reason.
- Rule: no placement surface may judge by a partial check
  (canPlaceThemeOnCube / Checked alone). Any new placement law goes
  inside evaluatePlacement so preview, highlight, offer and
  execution inherit it together.

## FPS hallucination / lag triple agreement (2026-12-09)
- Defect: header/settings FPS came from a separate rAF sampler
  counting callbacks even while world render was throttled or
  suspended — a high number over a heavy screen (احمد: «هلوسة FPS»).
  The quality governor fed on the same hallucinated number.
- Fix: ONE FPS source — the engine's presented-frame pacing
  (frameTime between presented frames, no smoothing hiding jank):
  display hooks and the governor both read `noor:frame-pacing`
  stats (presentedFps, p50/p95/p99/Worst, 1% low, sim/render/wait,
  real renderer draw calls, long-task count/worst). Building flat-
  colour parts also merge across colours (vertex colours, exact
  shading params incl. map) — perf68 draws 663 -> 656, same look.
  Quality/DPR/details and simulation behaviour untouched.
- Preventive test tests/frame-pacing-test.ts: draw/long-task
  evidence + source checks that App/perf contain no createFpsSampler
  and the governor feeds from presentedFps.
- Rule: never add a second FPS counter. Any FPS surface reads the
  presented-frame pacing stats only. Do not ask احمد to test until
  بيرو+Gemini+ChatGPT agree on before/after evidence.

## Lag deeper: ground decals + honest frame source (2026-12-09)
- Gemini+ChatGPT objected to the triple gate: 663 -> 656 draws was
  marginal, no p95/p99/Worst drop proven, "wait" was an arithmetic
  remainder, and presented-vs-rAF was unsettled.
- Fix: foundation+blob ground decals merge ACROSS buildings (104 ->
  2 draws in perf68; total 656 -> 551, -16%, same tris/look), shelf
  goods merge within each visibility tier. Frame time is now the
  delta between rAF TIMESTAMPS of frames that submitted a render
  (presentation cadence; compositor drops after submission are not
  observable from JS and not claimed); heavy-window covered time
  resets the baseline instead of polluting stats. The remainder is
  renamed unattributedAvgMs everywhere — never labelled wait.
- Evidence: tests/perf-triple-evidence.ts (same perf68 scene,
  desktop CPU harness, 900 frames, last-240 window): before draws
  656, p50 0.5-0.7 / p95 1.7-1.9 / p99 2.2-6.2ms; after draws 551,
  p50 0.5-0.7 / p95 1.7-2.1 / p99 3.3-13.9ms, sim/render split and
  long tasks reported per run. Desktop CPU does not capture phone
  GPU draw-submission cost, so no p95 drop or Redmi 13 claim is
  made from this harness; the proven win is -105 draw calls with
  no CPU regression. Quality/DPR/details untouched.
- Preventive: perf68 budget tightened to <=580 total draws;
  perf-triple-evidence gates draws <=560, decals 104->2,
  unattributed naming, rAF-timestamp source, engine decal merge.
- Rule: a remainder is never named wait; frame time always comes
  from rAF timestamps of rendered frames; per-building ground
  decals must stay merged across buildings.

## Dynamic quality High/Medium/Low (2026-12-09, triple agreement)
- احمد: quality must balance dynamically with frame rate —
  High/Medium/Low, not fixed, and never terrible; know the cause.
  Gemini+ChatGPT approved the design before implementation.
- Fix: exactly three tiers decided from presented-frame p95/p99
  (down: p95>33.3 and p99>50 sustained 2s, severe 1s; up:
  p95<=20 and p99<=33.3 sustained 10s; 5s cooldown, one tier per
  decision, dead band resets timers). Instantaneous FPS never
  decides. Quality floor: Medium DPR >=95% and Low >=90% of
  baseline (touch baseline 1.5x -> 1.425/1.35), shadows at every
  tier (2048/1024/512, refresh every 1/2/3 frames, citizen
  shadows always), viewport never shrinks, no buildings/citizens/
  details/textures deleted, simulation untouched. The old fourth
  emergency tier (shadows off, DPR 1.0, viewport 0.85) is removed.
- Preventive: tests/dynamic-quality-test.ts (37 checks: three
  tiers, DPR floor, shadows always, p95/p99-only decisions,
  hysteresis/cooldown/no-oscillation, manual pin, App/engine
  wiring). Adaptive/perf68/close-visual/collision/frame-pacing
  expectations updated to the agreed design.
- Rule: never re-add a shadowless or sub-90%-DPR tier; never let
  an FPS number drive quality; do not ask احمد to test until
  بيرو+Gemini+ChatGPT agree on the evidence.

## Triple-merge measurement/queue hardening (2026-12-09)
- احمد: share the project file with Gemini+ChatGPT, each writes
  improvement code, merge the best quality/design. ChatGPT merge
  conditions: fixed ring buffer with no sort per frame, recent
  valid samples with regrouping after a transition, GPU/CPU/Mixed/
  Unknown classification with confidence and no downgrade by
  guessing, bounded fair 1.5ms queue with no drop/accumulation,
  safe quality transition with no rebuild/heavy load, tests for
  every cause + Unknown + <120 samples + return + repeated
  switching + queue-full.
- Fix: FramePacingRecorder keeps a fixed Float64Array ring (240)
  and fixed 0.1ms histograms updated incrementally — percentiles
  are cumulative scans, never a sort, and stats() allocates no
  sample arrays. Samples expire after 10s (recent evidence only);
  applyQualityTier resets the recorder on a real transition so the
  120-sample gate is re-earned post-transition, and a same-tier
  call is a no-op (no traversal/resize/shadow realloc; a real
  transition only flips flags + DPR + shadow cadence/size, never
  rebuilds the world or loads textures). Bottleneck classification
  gpu/cpu/mixed/unknown carries 0..1 confidence; the governor
  sheds quality only for gpu/mixed at confidence >=0.6 with >=120
  recent samples — never for CPU, unknown, low confidence, or an
  FPS number (the FPS-only fallback is removed; feed() without
  p95/p99 is a no-op). SecondaryWorkScheduler: 1.5ms slices,
  FIFO within key groups with fair rotation across groups,
  coalescing by key, hard 512 pending cap with backpressure
  (enqueue returns false, caller keeps the work) — accepted work
  is never dropped and accumulation is bounded. Pacing publish
  runs through it coalesced. Tiers stay High/Medium/Low, DPR
  100/95/90%, shadows always, no detail deleted.
- Preventive: tests/perf-merge-test.ts (52 checks: ring/no-sort/
  stress, recency expiry, regroup + 119/120 gate, every bottleneck
  cause + unknown + confidence, CPU/unknown/low-confidence/<120
  never shed, FPS-only no-op, mixed shed + headroom return,
  repeated-switching no oscillation, queue budget/fairness/
  coalescing/full-queue backpressure/5000-task stress, DPR and
  shadow/detail boundaries, safe-transition source gates).
- Rule: never sort or allocate sample arrays in measurement;
  never decide quality below 120 recent samples or without a
  classified, confident GPU/mixed cause; never drop accepted
  secondary work or let its queue grow unbounded; never ask
  احمد to test until بيرو+Gemini+ChatGPT agree on the evidence.

## ChatGPT objection fix — GPU evidence honesty (2026-12-09)
- Problem: bottleneck 'gpu' was inferred from render-submission
  p95 (CPU time) + unattributed p95 (vsync/compositor/GC), so
  quality could shed on a misdiagnosis; histogram overflow bucket
  lost percentile precision above 100ms; the pacing-publish caller
  ignored enqueue() backpressure; transition cost was unmeasured.
- Fix: GPU classification requires >=120 real
  EXT_disjoint_timer_query_webgl2 samples (disjoint-guarded);
  without them verdict is unknown/cpu, never gpu/mixed. Histogram
  exact 0.1ms to 1000ms. Rejected publish retries next frame.
  Transition apply + first-render cost measured and published.
- Preventive: tests/perf-merge-test.ts now 62 checks incl.
  render+unattributed never classify gpu, measured-gpu gate,
  p99 exact at 250.4ms, backpressure retry, timer-query wiring.
- Rule: never call render submission or unattributed remainder
  GPU time; no GPU evidence = unknown, and unknown never sheds.

## ChatGPT remaining objection — stale GPU samples (2026-12-09)
- Problem: GPU timer queries are async; one begun before a
  quality-transition reset() could resolve after it and be counted
  as fresh post-transition evidence, corrupting the 120-sample
  gate. GPU samples also never expired, and pending queries were
  not released on dispose/context loss.
- Fix: every query captures the recorder evidence generation +
  start timestamp at begin; recordGpu rejects a stale generation
  or a start before the last reset, GPU samples expire on the
  same 10s recency window as frame samples, and pending queries
  are deleteQuery-released on dispose, context loss, and poll
  failure.
- Preventive: tests/perf-merge-test.ts now 71 checks incl.
  pre-reset generation rejected on arrival, started-before-reset
  rejected, 119/120 fresh-sample gate re-earned, GPU 10s expiry,
  generation capture + release wiring.
- Rule: async evidence is stamped at begin, never at arrival;
  evidence from before a reset can never satisfy a post-reset gate.

## ChatGPT condition — mandatory GPU temporal proof (2026-12-09)
- Problem: recordGpu() accepted samples with no generation or
  startedAtMs, so a caller could feed GPU evidence with no
  temporal proof and bypass stale-sample isolation.
- Fix: generation + startedAtMs are required parameters
  (compile-time) and non-finite/missing values are rejected at
  runtime; samples are stamped by startedAtMs only.
- Preventive: tests/perf-merge-test.ts 71/71 with every recordGpu
  call carrying generation + startedAtMs; tsc lint clean.
- Rule: no temporal proof, no GPU evidence — ever.

- Night visibility (owner 2026-12-09 20:44): unlit foundation decals must be tinted by darkness and night sky/fog/light floors stay readable; building-design test guards both so buildings never vanish into glowing empty circles.
- Night building disappearance (owner 2026-12-09 20:50, after the 20:44 fix): restored buildings must stand full-height immediately (never bodyGroup.scale.y=0.01 waiting on rise animation), weather cloud dimming is absolute from sky-cycle base intensities (never per-frame multiplication, which decays lights between throttled sky applications), and night fog/sky/moonlight blue dominance is capped so lit buildings/terrain cannot camouflage into blue. Guard: tests/night-building-visibility-test.ts (attached visible full-height bodies, merged bounds, palette/light floors, no crush/decay in engine).


## Building bodies never merged/frozen (2026-12-09 live sim)

Live simulation proved building bodies absent on the real GPU after
the night fixes while foundation decals, cloth, instanced crops and
glow remained visible and headless bounds tests passed. Rule:
`createBuildingVisual` must never merge building body meshes
(`mergeStaticMeshes`/`mergeVertexColoredDeep`) or freeze their
matrices; every body mesh keeps a live matrix and
`frustumCulled = false`. Guarded by
`tests/night-building-visibility-test.ts`.

## Safe building merge after FPS 3-4 (2026-12-09)

Unmerging all building bodies restored visibility but simulation
FPS fell to 3-4. Measured perf68 before/after unmerge: total
draws 551 -> 841, shadow casters 499 -> 789, matrixWorld avg
0.202 -> 0.305ms; no per-frame rebuild (buildingsMap keyed by
cube/slot/theme/package, syncState ~1/s). Rule now: building
bodies merge ONLY same-material parts with a live matrix,
frustumCulled=false, and finite-geometry/sane-sphere validation
before any original part is removed (invalid group stays
unmerged). Vertex-colour deep merge and matrix freezing stay
banned in building bodies. Measured after: total draws 558,
casters 506 (perf68). Guarded by
tests/night-building-visibility-test.ts + tests/perf68-test.ts.

## FPS 3 artificial caps (2026-12-09)
Simulation FPS stayed 3 even over empty desert after draw-call
reduction. Two artificial caps could produce it: the software-GL
path added a fixed 80/90ms setTimeout after GPU fence completion,
and a failed WebGL probe (no context / exception) classified a
real GPU as software, disabling shadows/antialias, pinning DPR 1
and forcing that delay. Rules: software classification requires a
positively identified software renderer name only
(src/world3d/softwareGl.ts); after fence completion the next
frame schedules on rAF immediately with no artificial delay;
SUPERSEDED same day: fence-waiting itself serialized sim+submit
behind full software rasterization and capped FPS at ~4, so no
fence wait at all — rAF alone paces presentation. Display never
shows a false 0 (idle sample expiry) or the 250ms suspended
heartbeat as game FPS; it shows measuring while throttled/empty;
frame-pacing stats and the perf overlay always publish
renderSuspended + isSoftwareGl so a throttled/software rate is
never mistaken for CPU. Guard: tests/perf-fps3-throttle-test.ts.

## FPS chip stuck on measuring (2026-12-09)
After the FPS-cap fix the indicator stayed «جارٍ القياس» for a
full minute. Decisive probe on FramePacingRecorder: 333ms frames
display 3; 1500ms frames displayed measuring (record() rejected
frameMs > 1000, so frames stayed 0); suspended display is
measuring regardless of samples; reset churn does NOT cause it
(frames=10, fps=60 — only the 120-sample gate resets). Two rules:
(1) record() accepts presented frames up to
FRAME_PACING_MAX_FRAME_MS=10000 (real value stored; only
suspension gaps beyond that are rejected); (2) Settings is not a
heavy overlay — its performance section must measure live, so it
never suspends presentation. Guard:
tests/perf-fps3-throttle-test.ts.

## FPS measuring watchdog deadline (2026-12-09)
Gemini proposed an independent watchdog + hard deadline + 120
samples. Verified decisively before merging: watchdog + deadline
accepted for the display label only (`FPS_MEASURING_DEADLINE_MS`
= 3000 in framePacing.ts, UI timer in perf.tsx useFpsSampler);
after the deadline with no usable stats (no event, suspended, or
zero samples) the readout shows unavailable, never «جارٍ القياس»
forever and never an invented number. 120 samples rejected as a
display gate: it guards quality/bottleneck decisions only, and
below 12 FPS it is unreachable inside the 10s recency window
(3 FPS keeps ~31 samples), so it would stick the readout forever
on heavy devices. Guard: tests/perf-fps3-throttle-test.ts.

## FPS unavailable vs suspended (2026-12-10)
After the watchdog deadline the readout showed «غير متاح مؤقتًا»
for a full live minute: the stats event arrived but
renderSuspended=true (heavy window) or frames=0, so suspension
was mislabelled as measurement failure, and late subscribers had
no last-stats cache. Rules: (1) three explicit display states —
suspended by heavy window («معلّق بسبب نافذة», however long it
lasts), actual failure/unavailable, active measurement with a
real number; (2) publishFramePacingStats writes a module-level
last-stats cache late subscribers read immediately, with
FPS_STATS_MAX_STALE_MS freshness — stale stats are never shown
as a current number and stale suspension is not claimed
forever; (3) setRenderSuspended publishes the state change
immediately. Guard: tests/perf-fps3-throttle-test.ts (48 checks:
late subscriber, suspension past deadline, resume, stale,
actual failure).

## Entry never lifted render suspension + blank green boot (2026-12-10)
Owner live defect: FPS counter stayed «معلّق بسبب نافذة» after
every heavy window closed, and Brave/Redmi showed a blank green
screen. Root cause of the stuck suspension: App's `entered` flag
gates heavyOverlayOpen (!entered suspends rendering to the 250ms
heartbeat), but EntryExperience never notified App on entry —
handleEnter was dead code, so rendering was suspended forever
(the real heaviness/FPS-3 mechanism). Rules: (1) EntryExperience
takes onEntered and enterKingdom calls it; App passes
setEntered(true); every flag in heavyOverlayOpen must have a
live setter AND a live clearer — a flag nobody clears is a
permanent throttle. (2) index.html carries a pure-HTML boot
fallback inside #root (replaced by React on mount) so a slow,
stale-cached, or failed bundle never shows a blank green screen.
Guard: tests/perf-fps3-throttle-test.ts wiring checks.

## Building bodies vanished on Redmi 13/Brave only (2026-12-10)
Owner live defect 09:12: UI, foundations/blob shadows, instanced
crops, cloth flag and citizens rendered, but no building body did,
while desktop simulation of the same bundle showed buildings.
Merged geometry was measured clean headless (finite positions,
valid indices, sane bounds), so the failure is device-class
specific. Rule: touch (coarse-pointer) devices isolate the
suspect paths — original unmerged body parts
(mergeBodies: !coarsePointer), no roughnessMap sharing the sRGB
colour map, DoubleSide body materials (touchSafe library).
Desktop keeps the measured same-material merge. Never re-enable
merged bodies or roughnessMap sharing on touch without Redmi 13
device proof. Guard: tests/night-building-visibility-test.ts
touch-safe checks (57/57).


## Stale tab + storm fog swallowing the kingdom (owner 2026-12-10 09:21)

- A fix landing on Cloudflare is not proof the owner's open tab runs
  it: the update guard checked only every 15 minutes / after a
  5-minute hide. It now checks at boot and every 60 seconds, entry
  HTML revalidates at `/`, `/index.html` and `/*.html`, and the
  Settings performance section shows the running build stamp so a
  screenshot proves which bundle the device runs.
- Storm fog must never pull near/far inside the camera distance
  (155): `stormFogRange` clamps near to >=165 so the kingdom centre
  can never become pure fog colour. Pinned by
  `tests/touch-buildings-update-test.ts`.

## Buildings invisible at night on stamped bundle (2026-12-10 09:30)

Stamped-bundle (index-D3oYTuMz.js) night simulation still showed no
building bodies despite touch isolation and the storm-fog bound, so
cache does not explain that session. Bodies exist headless at full
height with opaque materials; night light floors are strong. Rule:
isolation is now every-device — building bodies never merge
(mergeBodies: false), no roughnessMap shares the sRGB colour map,
and opaque body materials carry a readability floor (fog: false +
emissive tint >= 0.32, depth test stays on). Never re-enable merged
bodies or roughnessMap sharing without a one-minute simulation
showing buildings plus owner device proof. The entry/loading screen
also shows the running build stamp in small type at the bottom
(getRunningBuildStamp) so published builds are identifiable before
entering. Guards: tests/night-building-visibility-test.ts,
tests/touch-buildings-update-test.ts.

## Creation tests do not prove drawing (council merged audit 2026-12-10)

Headless counts proved 162/162 body meshes created at full height
in founding and restore, yet the stamped-bundle simulation still
showed no bodies. Rule: a visibility claim needs in-scene draw
evidence. WorldEngine counts onBeforeRender on building-body
meshes and publishes a snapshot (buildings, body meshes, obr last
frame/second, first-body parent chain/visible/layers/world
scale/world box/frustum, environment and shadow state) rendered
as one small line in the Settings performance section
(src/world3d/renderDiagnostics.ts). Read it in the one-minute
simulation after every buildings change: obr=0 with meshes>0
means bodies never reach a draw call; obr=meshes means they draw
and the fault is material/GPU/depth. Guard:
tests/render-diagnostics-test.ts. Remove the counter only after
owner device proof closes the defect.

## Natural colours, no forced building emissive (owner 2026-12-10 10:01/10:02)

Owner: «بس كده مش هتبقي طبيعي» and «وفين الوان الاضاءه بتاعت
العواميد كمان». The round-3 readability floor (forced
emissiveIntensity >= 0.32 + fog:false on every opaque building
body) distorted daytime colour and flattened shading. Rule: never
make buildings self-glow to fix night visibility. Night readability
comes from balanced natural light only — moonlight floor 1.45,
hemisphere 1.1, exposure 1.28, environment 0.85 (skyCycle) — plus
warm street-lamp pools: PointLight colour 0xffb45e, night intensity
36 (physical candela; the old 2.8 was invisible at distance),
distance 16, fully off by day (lampGlow 0 at noon), budget capped
at 8, no shadow cost. Building materials keep natural fog and
their authored emissive (windows/glow only); roughnessMap removal
stays as the GPU-suspect isolation. Guard:
tests/night-building-visibility-test.ts asserts no forced emissive
floor/tint/fog exemption in buildings.ts source, noon anchors
(sun 2.55, exposure 1.08, lamps off), night natural-light floors,
and lamp warm colour/intensity day-off/night-on.

## Touch bodies Lambert + natural night (owner 2026-12-10 10:08)

Owner screenshot on Redmi 13/Brave, stamped live bundle
index-DsVKX8jW.js (entry stamp visible, so not stale cache):
building bodies vanished, foundations/forest cones/crops/banner
rendered; desktop simulation of the same bundle rendered bodies
(obr=232/232). The missing parts are the MeshStandardMaterial
bodies that carried a roughnessMap sharing the sRGB map. Rule:
on coarse-pointer/touch devices building bodies render with the
simpler MeshLambertMaterial shader (same map/colour/emissive,
DoubleSide, shadows kept, unmerged); desktop keeps Standard.
Also: night floors moon 1.45 + hemi 1.1 + exposure 1.28 + env
0.85 made 3am look like daylight and washed lamp pools out —
natural night is moon 0.55, hemi 0.5, exposure 1.0, env 0.35,
with warm lamp pools (0xffb45e, intensity 36) carrying streets.
Build stamp also shows small inside the game (canvas corner), not
only entry/settings. Guard: night-building-visibility test asserts
touch bodies are Lambert/Basic (never Standard), night clearly
darker than noon, lamps warm day-off/night-on, in-game stamp.

## Restored pre-break body path (2026-12-10, owner: «كانت كويسه» / «طب ايه الحل»)
- First break in history: vertex-colour building merge (`a337de5`, Dec 9
  17:23) — bodies vanished on real GPU after merge/freeze changes;
  every later material/light change was layered on that break.
- Lambert touch conversion (`631f258`) lost scene-environment light:
  simulation touch=1 night bodies indistinguishable despite obr=214/214,
  lamps without clear pools. Do not convert body materials to Lambert.
- Restored: original unmerged MeshStandardMaterial bodies,
  roughnessMap=null isolation only, no forced emissive, and pre-break
  readable natural night (moon 0.68, hemi 0.54, exposure 1.04,
  env 0.52). Warm lamp pools kept (0xffb45e, intensity 36, decay 1.2).
- Guard: night-building-visibility asserts Standard (not Lambert)
  touch bodies and restored night env; simulation after every change.

## Touch basic body material — decisive isolation (2026-12-10)
- Owner sim index-B0XOcnDt.js: touch bodies STILL invisible at night
  though obr=meshes (drawn, indistinguishable) through both Standard
  PBR and Lambert paths. Owner ordered the invisible simulation stopped.
- Rule: opaque touch building-body parts render with the simplest
  guaranteed-visible MeshBasicMaterial (same natural map/colour,
  DoubleSide, shadows kept, unmerged, no forced emissive). Engine
  tints basicBodyMaterials by darkness (full colour day, ~55% full
  night) so colours stay natural. Desktop keeps Standard.
- Guard: night-building-visibility asserts opaque touch bodies are
  Basic (never Standard/Lambert); simulation after every change, and
  never continue a simulation whose buildings are invisible.

## Touch people basic material + plain version + dev-first (2026-12-10)
- Owner Redmi 13/Brave: buildings visible, «الناس مختفيه». People used
  the same vertex-colour merge + Standard path that broke bodies.
  Rule: touch people skip mergeVertexColored/freeze and render opaque
  parts with MeshBasicMaterial (natural colour, DoubleSide, shadows
  kept); engine tints basicPeopleMaterials by darkness like bodies.
- Owner: «خلي الاصدار برقم عادي زي V1.1» — loading, in-game and
  settings show GAME_VERSION (V1.1); bundle stamp stays internal for
  the update guard only.
- Owner: development publishes to its own Cloudflare domain first;
  never publish to the public version without confirmed dev safety
  and a known plain version number.
- Guard: tests/people-version-test.ts.

## V1.2 dev-only: signal tower genesis + stable people + auto version (2026-12-10)
- Owner on dev domain: no signal tower, buildings missing/ready,
  people appear/disappear suddenly and collide. Cause: genesis
  createInitialCubes never placed signal_tower (only save migration
  did); roster claim swapped rendered citizens at the cap; role
  rebuild reset visibility/routine; walking step fell back to an
  unlawful straight step into footprints/fields.
- Rule: tower ready at genesis cube 119; roster prefers already-
  rendered citizens; rebuild preserves visibility/state; no lawful
  slide = hold (own working field exempt, escape lawful); farm entry
  only its working farmer; permanent separation except genuine
  conversation. Every update: `npm run version:bump` (V1.2->V1.3...)
  and dev-first only, no public publish without dev safety + known
  version. Guard: tests/v12-dev-test.ts + signal-tower + farm-spacing.

## V1.3 — standing crowd / collisions (owner 2026-12-10, second report)
Cause: leisure destination choice ignored live occupancy and the
citizen's sociability trait, so citizens with the same strongest
drive all picked the same nearest venue/palace and formed a standing
crowd by construction; a crowded dweller also waited out the mill
timer and stayed frozen when no perfect separation slot existed.
Fix: venue/street choice scores distance + live occupancy x
sociability crowd penalty, saturated venues yield to next drive or
street stroll, and a crowded dweller escapes immediately to any
lawful emptier point (intended conversation is the only close
exception). Guard: tests/v13-crowd-test.ts + citizen-crowding-test.

## V1.4 — blue night ground / invisible lamp posts (owner phone 2026-12-10 11:24)
Cause: saturated-blue night palette over sand made land deep blue;
lamp posts were MeshStandardMaterial, the program the owner phone
GPU drops (same as building/people bodies before V1.1), and the
PointLight pool alone did not show. Fix: near-neutral night palette
with warm sand-bounce hemisphere; touch lamp posts MeshBasicMaterial
plus a warm pool disc per lamp, off by day. Guard:
tests/v14-night-lamps-test.ts. Dev only until owner-device proof.

## V1.5 — flat white ground, no detail/contrast (owner 2026-12-10 11:52)
Cause: sand texture repeated only 9x over 340-unit terrain (tile ~38
units) with low-alpha detail, near-white owned tint and full env wash,
so land read as flat white light with no colour contrast. Fix: same
textures/mesh (speed kept), repeat 28x, stronger baked contrast,
deeper sand base/tints, bumpScale 0.65, terrain envMapIntensity 0.35,
deterministic rebuild-time vertex mottling. Guard:
tests/v15-ground-detail-test.ts. Dev only until owner-device proof.

## V1.6 — V1.5 ground detail invisible live (check 2026-12-10 11:55)
Cause: V1.5 repeat 28x over 340-unit terrain shrank ripples to
0.19-unit spacing, below screen resolution at camera distance, so
mipmaps averaged detail to uniform light beige; mottling +/-8% and
light owned tint washed the rest. Fix: coarse repeat 8x (ripple
spacing 0.66u), stronger patch/ripple contrast, deeper base/tints,
bumpScale 0.9, mottling amplitude up. Same textures/mesh, speed
kept. Guard: tests/v16-ground-visible-test.ts (asserts visible
scale, not just presence). Dev only until owner-device proof.

## V1.7 — desert/plains/plateaus, purchased flat (owner 2026-12-10 12:13)
Owner: «خلي الارض بقا بتمثل الصحراء والسهول والهضاب» and
«والي اشتريناه بيتعمل سطحي عادي». Fix: smooth large-scale
landform weights (desert dunes / low sage plains / elevated rocky
plateaus) shape height+colour only around the kingdom; purchased
land is flattened to normal level/tint via the owned registry every
ground-height caller shares. No visible grid/cubes, same terrain
mesh/segments, fast 3x3 purchased-blend check (speed kept).
Guard: tests/v17-landforms-test.ts. Dev only until owner-device proof.

## V1.8 — V1.7 landforms invisible at night (check 2026-12-10 12:16)
Cause: landform features ~70 units wide, so one mushy blend filled
the visible ring; similar-luminance tints melted uniform dark at
night. Fix: finer biome scale, sharpened (cubed) weights — decisive
dominance 99% of ring 35..95, desert 48%/plain 29%/plateau 22% —
stronger tint separation (bright gold desert, green plain, dark
red-brown plateau), dune ridge desert-only so plains stay low.
Purchased land still flat/normal. Same mesh/textures, speed kept.
Guard: tests/v18-landforms-visible-test.ts. Dev only until
owner-device proof.

## V1.9 — V1.8 biomes invisible at night, dark void surroundings (check 2026-12-10 12:21)
Cause: tests asserted biome tint presence, but live colour is
vertexTint x sandMap x night light, then fog. The brown sand map
(#C8A15E) multiplied green plain / red-brown plateau toward black,
and fog near 178 melted the far ring (camera distance 155) into
uniform night fog. Fix: near-neutral light detail map (detail is
luminance only, biome vertex colours reach the scene), brighter
biome tints, fog 215/400 so the surrounding ring stays unfogged,
stronger plateau silhouette. Purchased land still flat/normal.
Same mesh/textures, speed kept. Guard:
tests/v19-landforms-live-test.ts simulates final night colour
(tint x map x night x fog), not tint presence. Dev only until
owner-device proof.

## V2.0 — V1.9 biomes invisible live, uniform grey-brown void (check 2026-12-10 12:25)
Cause: guards sampled the ring around (0,0), but the founding
kingdom sits at world (45,45) (rows/cols 9..11), where plateau was
~7% of the visible annulus; and MeshStandardMaterial PBR night
lighting washed vertex biome colours into one grey-brown even
though data weights/tints were decisive. Fix: noise offset/
thresholds measured so desert/plain/plateau each decisively share
the real annulus 18..50 around (45,45); relief grows from the
kingdom centre, plateau height follows its paint weight, plains
suppress dune relief and stay low; terrain is guaranteed-visible
MeshBasicMaterial (same isolation as buildings/people/lamps)
tinted by darkness (full colour day, 62% night), saturated biome
tints. Purchased land still flat/normal. Same mesh, cheaper
material, speed kept. Guard: tests/v20-landforms-visible-test.ts
samples the real kingdom annulus + final day/night colour.
Dev only until owner-device proof.

## V2.1 — V2.0 biomes visible but harsh on the eye (owner phone 2026-12-10 12:34)
Cause: saturated biome tints (day saturation .77/.68/.80) plus
strong sand ripple/speckle alpha (0.40) read as screaming colour
bands. Fix: calm natural palette (sand-gold desert, sage-olive
plain, muted-terracotta plateau, pale purchased sand), sand detail
alpha softened to <=0.24. Same mesh/material, speed kept.
Purchased land still flat/normal. Guard:
tests/v21-calm-landforms-test.ts bounds saturation <0.62 while
requiring day/night biome separation and soft texture alpha.
Dev only until owner-device proof.

## V2.2 — ready forest/sea must work, quarter price (owner 2026-12-10 13:43-13:44)
Rule: forests on green plains are for cutting wood and the ready
sea is for fishing — never scenery only, never a fake resource.
Both use the existing forest/sea themes, workers, production and
warehouse; nothing produces before purchase. Use price is exactly
one quarter of the equivalent land price (100 -> 25, never rounded
up) in display, single/bulk/multi purchase and land+build; other
themes on natural land pay full land equivalent (no cheap-land
exploit), and private founders never take natural plots at
quarter-of-quarter. Trees are clustered instanced basic-material
on plain weight only, capped, shadowless, off purchased ordinary
land; the sea is one contiguous merged basic-material water body
visible before purchase. Guard: tests/v22-forest-sea-test.ts.
Dev only until owner-device proof.

## V2.3 — plateau must never enter the sea (owner phone 2026-12-10 14:00)
Cause: sea depression only subtracted up to 2.25 from the full
landform height, so plateau terrain (~7 high, terracotta) stood
inside/over the ready sea («هضاب مدغوشه داخله ع بحر»). Fix: the
sea basin owns its ground — getSeaBasinBlendAt is 1 inside the sea
and across the shore ring, fading only 8.5 units out; terrain
height lerps to a low seabed/shore profile and ground colour lerps
to calm shore sand/seabed, fully replacing plateau height AND
colour in water/shore. Forest wood, sea fish, quarter price,
purchased flat/normal and the three biomes unchanged. Guard:
tests/v23-sea-basin-test.ts samples the real genesis sea grid:
seabed below surface, shore low, effective plateau colour ~0,
plateaus remain away from sea. Dev only until owner-device proof.

## V2.4 — ground must read as nature, kingdom untouched (owner 2026-12-10 14:06-14:08)
Cause: whole ground read as filth («كلها قاذورات مش طبيعيه») —
brown sand-ripple/speckle texture stripes multiplied over every
biome, landform weights switching up to 0.97 in one world unit
(hard dirt-patch borders, height cliffs to 17.7/unit), and flat
basic-material plateau colour with no slope/strata read. Fix:
wilderness uses a soft near-neutral natural detail map (no lines,
alpha <= 0.09) while owned kingdom ground keeps its original sand
texture/material/tint/height exactly (one mesh, two draw groups);
landforms are larger with wider smoothstep and gentler sharpening
(max switch ~0.22/unit, anchored at kingdom centre so biomes and
seeded forests stay put); plateau height saturates into a broad
flat top with smooth slopes (never round() terracing); slope and
strata shading baked into vertex colours outside the kingdom;
height blending is linear with a soft cap (no squared-suppression
cliffs); calm harmonious palette and sea colour. Guard:
tests/v24-natural-ground-test.ts. Dev only until owner-device proof.

## V2.5 — blurred patches / rectangle sea / geometric plateau (V2.4 live check failed)
Cause: V2.4 natural texture repeated only 4x over 340 units with
alpha <=0.08 (invisible at viewing scale), biome weights were
unwarped smooth noise sharpened ^1.8 (airbrush blobs), the water
shape was the rounded cell-union rectangle with a larger white
foam shape under it (pale halo ring), and plateau height saturated
into a flat geometric slab. Fix: fine neutral grain/fleck texture
at 18x repeat plus two-scale vertex mottling; domain-warped biome
weights with gentle ^1.25 sharpening; organic noise-offset
shoreline loop (buildOrganicShoreLoop) with the foam halo shape
removed and noise-perturbed basin shore distance; plateau top
undulates and slopes erode unevenly. Kingdom brick ground, purchased
flat/normal, plateau/sea separation, forest wood, sea fish and
quarter price unchanged. Guard: tests/v25-organic-ground-test.ts
(shore subdivision/no long straight runs/no foamShape, grain scale,
warp, plateau undulation). Dev only until live simulation passes
and owner-device proof.

## V2.6 — Gemini ground images, inspected before overlay (owner 14:29-14:51)
Cause: V2.4/V2.5 procedural detail still read live as mottled
patches with a rectangular sea strip; the seeded sea was a single
column of cells, so no texture/shoreline offset could fix its
strip structure. Owner redirected: backup first (done, verified,
~/workspace/backups/noor-2026-12-10-1430), show Gemini the design
files first, generate images in our format/style, inspect before
overlay so the screen never darkens, take what he made and adjust
it ourselves. Inspection: detail tile opaque JPEG mean ~231
(sat 0.13, usable); composite quarters opaque but edge mismatch
~44 (not seamless as-is) — cropped quarters, crossfade-seamed
(edge diff <0.5), blended the detail grain in, lightened to a
bright detail atlas (mean ~220, 62KB) because it multiplies
vertex colours; isometric coast reference rejected as a texture
(cube/background), used only as shore-shape guidance. Fix:
per-vertex biome weights blend atlas quadrants in shader;
seeded sea reshaped to a 2-wide bay; calmer biome family and
shore tint close to desert (no pale halo); stronger organic
shore offset. Kingdom brick ground untouched. Guard:
tests/v26-gemini-ground-test.ts. Dev only until live simulation
passes and owner-device proof.

## V2.7 — wide sea to the horizon (V2.6 live check failed)
Cause: the V2.6 4-cell bay still terminated inland (rows 6-8 only),
so live it read as a blue strip/wedge with straight angular edges
ending abruptly inside the land, surrounded by sand/plateaus;
shoreline noise on a small cell union cannot fix a sea that ends.
Fix: seeded sea is a wide connected body touching the north AND
east map edges, widening northward with a coast curving westward
row by row; water shape extends past the playable edge to the
terrain horizon (extendSeaLoopToHorizon) and the basin owns that
extension so wilderness terrain never rises through the water;
Chaikin corner-cutting curves the staircase coast. Rocky/village
seeds inside the widened sea moved onto land (rocky count back to
14). Kingdom brick ground, purchased flat/normal, plateau/sea
separation, forest wood, sea fish and quarter price unchanged.
Guard: tests/v27-wide-sea-test.ts (edge contact, no inland
terminus, horizon extension, basin extension, no straight coast
runs). Dev only until live simulation passes and owner-device proof.

## V2.8 — real beach, one shoreline (owner on V2.7: sea/land overlap, «مش معمول زي شاطي كده»)
Cause: three shoreline definitions disagreed — water polygon
offset by its own noise, basin colour fading 1.5→8.5u mixing
green/desert into the edge, terrain crossing water level ~4u
landward of the cell edge, plus 0.92-opacity water over the
shore. Fix: ONE shoreline distance (getSeaShoreDistAt, noise on
both sides) rules water edge (projected onto dist=0 contour),
terrain profile (crosses water at dist 0), and colour; a real
dry light-sand beach band dist 0→3.5 fully basin-owned above
water, narrow wet-sand line at the edge, opaque water. Kingdom
brick ground, purchased flat, plateau/sea separation, forest
wood, sea fish, quarter price unchanged.
Guard: tests/v28-beach-shore-test.ts (beach dry/full-sand, seabed
below, water edge on contour, opaque water). Dev only until live
simulation passes and owner-device proof.
Flow tiles (V2.8): desert/plain/plateau/wet-beach/water inspected
(opaque, resized 512, seamless roll-blend edge diff <5, 3x3
checked, atlas lightened mean ~222 detail-only); forest tile
rejected for obvious internal grid repeat — never ship a tile
whose repeat pattern reads as a grid.

## V2.9 — beach beside the kingdom platform (V2.8 live stop)
Cause: seeded sea row 8 (cols 10-11) touched the owned kingdom
block (rows>=9) directly, so the beach band fell under the
kingdom platform beside the signal tower/shop; water met the
platform with a pale-green halo strip and no readable sand, and
contour projection folded shore points into a sharp angular
tongue. Fix: sea stops one cell north (row 8 = real beach strip
between water and platform), dry beach band widened 3.5→4.5u,
seabed tint deepened (pale green read as halo), backtracking
shore points pruned so no angular tongue survives. Buying the
sea now means buying the beach land first, then the sea at
quarter price. Guard: tests/v29-platform-beach-test.ts (no sea
cell touches owned block, >=3u dry beach on shop/tower
transects, water edge off platform frontage, no sharp tongue).
Dev only until live simulation passes and owner-device proof.

## V3.0 — smooth coast, constant beach, terrain diversity (V2.9 live stop)
Cause: Chaikin corner-cutting ran on long cell-union edges (up to
80u), cutting coast corners diagonally ~15u inland; pruning folded
points then left 5-10u straight gaps the water spline drew as a
sharp angular sand tongue/wedge over a bay that squeezed the beach
beside the platform. Fix: pre-subdivide union edges to <=5u before
Chaikin, smoother shoreline noise, Laplacian smoothing instead of
deleting coast points, deep-extension points dropped only at map
edges, long segments subdivided; beach width 10.4-11u near-constant
along the whole kingdom frontage. Terrain diversity seed per
kingdom (20 appearance patterns repeating +20: 21->1, 37->17;
50-plot width, length to 200 plots; seed 0 = founding terrain;
shore/beach seed-independent; purchased plots never consumed by
sea/beach; beach band on all four directions). Guard:
tests/v30-smooth-coast-test.ts. Dev only until live simulation
passes and owner-device proof.

## V3.1 — castle centred 100/100, curved extension shore (V3.0 live stop)
Cause: coast is an L (west edge x~40, south edge z~20) meeting in a
~1u corner NE of shop/tower, and the east horizon extension ran the
south edge straight east at z~20 forever — straight-edged sand
tongue/wedge with pointed tip, angular bay and sharp north slit
beside «أرض 40»/«أرض 50». Numeric tests passed because they never
measured corner radius or the extension shore. Fix: round the L
corner in the shore-distance field itself (radius-6 arc, so contour
projection cannot restore the wedge), curve extension shores
(east bends north, north bends east, same curve in distance field
and water polygon), stronger shore noise on the founding sea only,
beach band widened to 5.5u. Owner: length 100 plots in front of
the castle + 100 behind (castle centred like a capital), width 50,
20 patterns repeating +20, beach all directions, sea never eats
purchased plots. Guard: tests/v31-castle-centre-coast-test.ts
(corner clearance, extension curvature, no long straight run,
100/100 bounds). Dev only until live simulation + owner proof.

## V3.2 — round coast, one SDF (V3.1 live stop)
Cause: V3.1 corner arc sign inverted (max(d, 6-dist)) grew a land
disc at the L corner; corner-only strong noise bent it into a
pointed sandy tongue NE of shop/tower beside «أرض 50»/«أرض 40»,
and Chaikin+projection of the cell loop spiked the water polygon
even where the field contour was smooth. Fix (ChatGPT direction):
ONE signed-distance field all directions — rounded-cell SDFs
joined by polynomial smooth-min, correct smooth-min corner fillet,
one gentle shore noise everywhere; water polygon is the dist=0
contour of that field (marching squares + Laplacian/Chaikin, no
spline overshoot); hard ownership gate before the sea colour mask;
same ShoreDistance for water, sand colour and terrain height;
platform guard keeps water off the kingdom frontage. Guard:
tests/v32-round-coast-test.ts (max 4u-chord turn <49deg — was
79.8deg failing-first, cumulative straight-run, beach width,
ownership gate, castle 100/100, width 50, 20 patterns).
Dev only until live simulation + owner proof.

## V3.3 — green loading page shortened (owner live defect)
Cause: entry waited for ALL five boot milestones (fonts, save, world,
auth restore, window load) under one 7s cap, and the Cairo stylesheet
blocked first paint — any slow font/auth/page-load held the green page
even though the kingdom and first frame were ready. Fix: only save +
world gate entry (real progress 0/50/100, caps <=2.5s); fonts/auth/
page settle in the background and update the panel live, guest entry
never waits for auth, Google buttons pause only while a session is
restoring, font CSS preloads async, exit fade 520->180ms. Guard:
tests/v33-green-loading-test.ts (essential-only gate, caps, guest not
blocked, non-blocking font). Dev only until live simulation passes
and owner-device proof; V3.2 coast/brick kingdom untouched.

## V3.4 — green page hang + north-bay tongue (V3.3 live stop)
Cause: green fallback is pre-React HTML; if the bundle never
mounts, EntryExperience caps never run, so it hung >35s with no
version/exit. Fix: inline boot watchdog in index.html independent
of the bundle — strict 6s cap, version stamp, safe retry exit
(cache-bust) if React has not mounted. Coast: smooth-min k=12
left staircase corner north of the bay a sharp SW tongue
(shoreline jump 3.2u/1z, straight diagonal south shore); k=18
rounds every staircase corner. Guard:
tests/v34-green-hang-coast-test.ts. Dev only until live
simulation + owner proof.

## V3.6 — Flow twenty terrain patterns
Inspected all 20 before overlay (opaque 1024 JPEG, no text/
buildings/borders). Rejected 6 volcanic, 7 lavender rows,
14 bamboo, 17 terraces, 18 black plains, 19 limestone for
obvious concentric/row/rock repeat in 3x3; their atlas slots
reuse calm accepted tiles tinted, originals not shipped.
Accepted tiles seamless roll-blended (max edge diff 5.4),
desaturated/contrast-calmed/lightened to mean ~205 bright
detail multiplying calm per-pattern palettes — never darkens.
Pattern blend land-only (shore/beach untouched), brick kingdom
untouched. Similarity measured all 190 pairs: mean 11.0%,
max pair 36.8% (above owner ~20% for that pair, honest).
Guard: tests/v36-flow-patterns-test.ts. Dev only until live
simulation + owner proof.

## V3.7 — open world, identity-bound terrain seed
Gap: terrain seed interface existed (V3.0/V3.6) but was never bound
to the new player's identity, and neighbouring kingdoms were map
dots only — not visible on the ground, no visit, no search by
kingdom name/ID, own ID nowhere. Fix: pure src/game/openWorld.ts
(50 width, 200 length, castle 100/100, ~50-plot border, 20 patterns
repeating every 20 with 21=1 and 37=17, prefix-stable dynamic
expansion, BFS-adjacent spawn so brother sits beside without
search); seed = FNV(identity) applied before engine construction
and re-applied on identity change with terrain rebuild; adjacent
kingdoms render as lightweight capital silhouettes in their pattern
colours on the ground; map gains own ID on top with copy, search by
name/ruler/ID with centring, and «زيارة المملكة» camera visit with
return banner; settings shows player ID with copy. Guest ID is a
persistent local ID. Guard: tests/v37-open-world-test.ts (fail-first
confirmed). Dev only until live simulation + owner proof; coast,
beach, brick kingdom, purchased-sea rules untouched.

## V3.54 — clinic/shop confirmation (owner list 2026-12-11)
Ran tests/v317 (10/10) and tests/v318 (14/14) on the V3.53 code:
both pass. Added tests/v354-clinic-shop-confirmation-test.ts with
positive controls (staffed clinic really treats; real shop+well
really feed) plus unstaffed/degraded clinic and degraded shop+well
negatives, so a future "fix" cannot pass by disabling the real
chain, and no treatment line can appear when treated=0. Guard runs
with tsx/bun directly; keep it in every clinic/shop change.

## V3.55 — NPC investment grant (owner list 2026-12-11)
Gap: land requests existed only for citizens who could pay land+
build in full cash; no grant ask, no reserve, advisor never showed
applicants. Fix: computeInvestmentPlan (land + project incl.
materials at live prices + reserve = plot/half-plot by ambition,
raised to the real classes.ts investor-score gap; grantAsk =
deficit), generation gate = self-fund >=50% of land+project,
approval moves treasury->citizen grant then citizen->treasury land
price (gold conserved, ledger lines for both, memory
investment_grant), poor treasury blocks honestly keeping the
request, advisor + inspector show who/total/why/breakdown with real
approve/reject. Guard: tests/v355-npc-investment-grant-test.ts
(20 checks, fail-first). Never reintroduce a full-cash-only gate
or a silent lapse for a grant the treasury cannot cover.

## V3.56 — yellow "!" alert card (owner list 2026-12-11)
Gap: the amber badge meant only "unstaffed", carried no cubeId, and
was not pressable; degraded/shortage/request plots had no badge and
no card naming the want. Fix: pure deriveBuildingAlerts (unstaffed
crew count / degraded upkeep / named shortage input / investment
applicant+grant / private owner waiting), badge shown for all of
them, sprite tagged cubeId and raycast before ground, Inspector
renders the live alert card for the selected cube. Nothing stored:
solved in state = badge and card gone next derivation/sync.
Guard: tests/v356-yellow-alert-card-test.ts (12 checks, fail-first).

## V3.57 — live dynamism (owner list 2026-12-11)
Gap: advisor badge ignored pending investment requests; alert
derivation ran unmemoized in Inspector. Fix: advisor badge =
faxes + daily + landRequests.length (live), Inspector alerts
memoized on cubes/citizens/landRequests slices, generation toast
names the advisor, liveSignalSignature proves any request/grant/
treasury/alert change is detectable instantly. World sync effect
already depends on cubes/citizens/landRequests; engine badge sync
is signature-gated. Guard: tests/v357-live-dynamism-test.ts.
Rule: no surface may store a copy of requests/alerts — derive
from state or it will go stale.

## V3.58 — screen freezes seconds (owner 2026-12-11)
Cause: own terrain+horizon rebuild (21,025+25,921 vertices, height+landform+sea fields each, ~550ms fast desktop / seconds on Redmi) ran in ONE synchronous call on land purchase / neighbour-centre change / identity; neighbour rebuild built every neighbour (12,769-vertex patch each) in one call; wilderness sync rode the same path. Tick reducer (median 0.28ms) and save (~14ms, idle) measured innocent.
Fix: terrain+horizon rebuild is a generator chunked across frames (6ms slices via secondary work, first build synchronous for entry gate, superseded rebuilds abandoned); one neighbour kingdom per slice; wilderness sync deferred/coalesced. Same final geometry/colours — no quality/detail removed. Guard: tests/v358-no-freeze-chunked-rebuild-test.ts.

## V3.59 startup/recurring freeze (2026-12-11)
Owner: screen always freezes, slow at start. Measured: sim tick avg
0.19ms/max 49ms desktop, save stringify 0.65ms — innocent. Causes:
V3.58 exempted the FIRST terrain+horizon build (46,946 vertices)
synchronous, and each neighbour kingdom built 3 passes x 12,769
vertices in one secondary slice; PMREM blocked constructor. Fix:
every terrain build chunks, neighbour build is a generator sliced
by runChunkSlice, PMREM deferred. Guard: tests/v359-*. Never exempt
a first build from chunking again.

## V3.60 mosque ready at founding (2026-12-11)
Owner: no mosque, isn't it a ready building? It was buildable-only.
Now genesis + old-save migration (founding plot 8,11 granted if
neutral/empty, nothing evicted; measured every 3x3 empty cube kills
first farm+sea). Fresh satisfaction 85 -> 90 honestly (welfare).
Guard: tests/v360-*. Ready buildings must be in createInitialCubes
AND migration, never migration-only (signal tower lesson).

## V3.62 economy transfer (2026-12-12)
Matched world trade is price-neutral (matched export/import never
injected as net bought/sold pressure); retail scarcity counts only
money-backed unmet need against empty shelves AND empty warehouse
(affordability is not scarcity); wholesale gold to treasury is
metered (wholesaleToTreasuryGold, meter only). Investor band
calibrated above rich (enter 520/exit 420 vs rich 420/330): rank-4
band must never enter below rank-3. Compatibility trap found and
fixed in the same version: investment reserve was coupled to the
investor band (classGap), so calibration inflated reserve to 424
gold = 10.6 plots, violating the owner half-to-one-plot reserve
rule; reserve is now plot-based only, elite status is earned.
Guard: tests/v362-economy-transfer-test.ts (fail-first). Rule:
when a class band changes, grep every consumer of CLASS_BANDS
before measuring; a descriptive band must not size money flows.

## V3.63-V3.72 economy causes (2026-12-12)
V3.62 measured negative (balanced -16.3, investor -27.2, rich 2.3%).
Causes fixed one version each, fail-first: V3.63 chain-balance gate
(downstream signal redirected to bottleneck upstream by recipe
throughput, transitive); V3.64 grant rhythm (one grant request per
month, none while pending, cap 25% of treasury surplus above 3
months payroll, self-contribution 65%); V3.65 crown wholesale
priority (private chain consumers buy warehouse stock first on paid
legs); V3.66 business tax only above owner half-plot reserve; V3.67
real capital score (land-equivalent + build cost, not flat 60);
V3.68 unified project ledger (tax line in books, profit vs liquidity
separate); V3.69 working capital separate from reserve; V3.70 chain
profitability margin gate; V3.71 rich = net worth AND liquidity
floor; V3.72 founder personas (motivation/memory/risk). NoorBrain
shadow NOT merged into the live economy.
Measured 6 seeds x 36 months, flows 25-36 (economy-v372-2026-12-12):
balanced surplus +33.7/mo, rich 7.9%, poverty 47.6, arrears 0, wages
full; investor surplus +36.6/mo, rich 8.9%, poverty 38.0, arrears 0,
wages full; silver drift exactly 80000 in all 12. Honest caveats:
surplus mean is carried by strong seeds (ranges -117..+311), poverty
rose vs V3.62 — distribution is the next cause, not certification.
Guards: tests/v363-*.ts .. tests/v372-*.ts (all fail-first).

## V3.75 investment finance depth (2026-12-12)
Founder deficit is financed, never gifted by default: qard hasan
(principal only, deferral free), musharaka (share of real book
profit, loss on capital, write-off at 36 months), istisna' (declared
margin on commissioned project part only), rich-citizen musharaka
(his liquidity above reserve, treasury pays 0). Settlement only from
founder cash above owner reserve. Net worth = liquidity + capital +
partner capital - outstanding; liquidity stays cash. Working capital
now shown in advisor card (was in plan, missing in UI line). Rent:
no housing-ownership substrate exists, so no rent system invented;
rich hires via privateAds and partners/invests via contracts.
Measured 3 seeds x 36 months, flows 25-36 (economy-v375-2026-12-12):
balanced surplus +30.4/mo, rich 9.1%, poverty 44.6, arrears 0;
investor surplus +45.8/mo, rich 7.7%, poverty 39.8, arrears 0;
wages full, silverDrift 80000 all runs. Guard:
tests/v375-investment-finance-depth-test.ts (fail-first, 19 checks).

## V3.76 living allowance net income + silver-drift truth (2026-12-12)
Silver drift 80000 resolved: it is the probe's own external injection,
not a mint. The probe adds +400 gold to two citizens' wealth before
capturing silver0, but totalWorldSilver reads the citizenWealth
AGGREGATE, which the probe set before the injection; the first monthly
processor pass recomputes the aggregate from citizens, so the meter
jumps exactly 800 gold = 80000 silver in month 1 and stays constant.
Certification silverDelta=0 stands (no such injection there).
Living allowance now measures NET cash income: wage after the king's
tax/grant transform (a 45% take no longer reads as full wage; a grant
bonus is not paid twice), and owner book profit counts only up to cash
in hand (profit is not liquidity; capital/asset value is not income).
totalDue recorded beside totalPaid (due-paid = unmet gap), and both
save sanitizers preserve livingAllowancePaid/Households/Due — dropping
them made panel and probe read a permanent zero while money moved.
Guard: tests/v376-living-allowance-net-income-test.ts (fail-first).
