# برومبت v5-7 — سلاسل الإنتاج 1: الغذاء (نقل فيزيائي حقيقي)
## برومبت 7 من 20 — يُلصق في نفس مشروع King-of-Light

لحد دلوقتي الإنتاج بيحصل بالتنقل الآني: المزرعة تلاقي مية من الهوا والسمك بيظهر في المخزن. البرومبت ده بيخلي الإنتاج سلسلة فيزيائية: كل مبنى مخزونه المحلي عنده، والمدخلات بتسافر بزمن على قد المسافة، والخبز بيعدي بسلسلته الحقيقية: مزرعة قمح ← مطحنة ← مخبز ← مخزن المملكة. والمخبز الواقف هيقولك واقف ليه بالضبط.

**قرارات مقفولة (قابلة للفيتو منك):**
1. المخزن العام يفضل هو مخزن الأكل والبورصة: المواطن بياكل من المخزن العام بس، والبورصة بتتعامل معاه بس. المخزون المحلي عند المباني طبقة إنتاج ونقل — الأكل ما بيبقاش «جاهز» غير لما يوصل المخزن العام.
2. زمن النقل: 6 ثوانٍ لعب لكل وحدة مسافة (مانهاتن) — القريب يوصل أسرع، وده سبب حقيقي لتخطيط أماكن مبانيك.
3. وصفات المخبز الجديدة: 1 دقيق + 1 ماء ← 2 خبز. المطحنة: 2 قمح ← 1 دقيق. (أزمنة الدورات الحالية للمباني القائمة زي ما هي؛ المطحنة دورتها 75 ثانية لعب.)
4. المحرك لازم يكون جداول وصفات (recipes) مش كود متناثر — ده أساس تعديل B3: عائلة «الأدوات» (ورش تصنع عدة من خامات) هتدخل على نفس المحرك في برومبت 8 من غير تعديل محرك، وجذور تخصص الولايات (B7) هتقرا نفس الجداول في برومبت 17.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 7: PRODUCTION CHAINS 1 — FOOD (physical transport, no teleporting goods)
(Production becomes a physical chain: buildings hold local stock, inputs travel for a time set by distance, and bread exists only at the end of wheat farm -> mill -> bakery -> kingdom store. An idle building can say exactly why it is idle.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1–6 + amendment patch 6-B are built and externally verified (1-real-hour day; gold conservation via transferGold; mortality; personality/memory/opinion; daily needs feeding satisfaction with the fresh anchor at exactly 85; bulk land buying; citizens enter service buildings for sessions). Type check 0 errors, build passes, all external suites green (logic 54, clock 30, schedules 22, bank 40, advisor 34, provinces 29, world 14+24, gold 28, mortality 39, personality 24, needs 20). Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME.
- FROZEN: the gold choke point (chains move NO gold); bourse trades settle ONLY against the global warehouse; citizen food access and the needs system read ONLY the global warehouse; satisfaction weights and the fresh anchor 85; prayer; mortality; wages/payroll (staffing counts change only where this prompt's recipe table says so, and payroll reads staffing as before); the clock constants from 6-B.
- THE GOLDEN RULE: nothing happens without a cause. A resource that appears without a producing building, a cycle and a transport leg is a bug. An idle chain building must be able to name its blocker.

ELEMENT 1 — Local stock + transit (the physical layer, src/game/chains.ts)
- Cube gains localStock: Partial<Record<ResourceKey, number>> (hydrate default {} — treat missing as empty everywhere). This is production-side stock sitting AT the building.
- InTransit { id, resource, qty, fromCubeId, toCubeId (or 'warehouse'), arrivalGameSeconds } stored on GameState as inTransit: InTransit[] (hydrate default []). Game time reference = the clock's totalGameSeconds.
- TRANSPORT_SECONDS_PER_CUBE = 6 (game seconds per Manhattan step).
- dispatchTransit(state, resource, qty, fromCubeId, toCubeId | 'warehouse') -> reserves qty at the source (deducts from source localStock, or from the warehouse when the source is the warehouse) and appends the InTransit entry with arrival = now + 6 * manhattan(from, to) (warehouse legs use the PALACE cube as the warehouse's location). processArrivals(state) runs inside TICK: entries whose arrival <= now land into the target's localStock (or the warehouse) and are removed. Amounts are integers; a dispatch with qty <= 0 or insufficient source stock is refused whole (no partial teleport).
- Conservation law: for every resource, warehouse + sum(localStock) + sum(inTransit) changes ONLY by production outputs (+) and cycle inputs consumed at cycle START from local stock (-) and citizen/bourse flows that already exist. Nothing is created or lost in transit, ever.
HARDENING 1:
- Conservation fuzz: random dispatches/arrivals over 500 operations — the per-resource total is invariant except for explicit produce/consume calls in the test.
- Exploit hunt: dispatching more than the source holds is refused; an in-transit entry cannot be delivered twice (arrival removes it); hydrate sanitizes inTransit (unknown resources, negative qty, past arrivals deliver immediately on load — never vanish).

ELEMENT 2 — Recipes as data (src/game/recipes.ts) + the mill + flour
- RECIPES: a data table keyed by theme id: { inputs: Partial<Record<ResourceKey, number>>, outputs: Partial<Record<ResourceKey, number>>, cycleSeconds } for every producing theme. This table is the SINGLE source the production engine reads (Element 3) — the amendment-B3 foundation: a future tools family (workshop recipes turning wood/iron into tool goods) must be addable as pure table rows; note in a comment exactly that.
- New resource: flour (دقيق) — an intermediate, NOT a citizen food (getTotalFood unchanged: fish/crops/meat/bread only), tradable on the bourse? NO — flour is not bourse-listed in this prompt (report if the bourse resource list is data-driven and would include it automatically; if so, exclude it explicitly).
- New theme: mill (مطحنة) — category food, full footprint, unlockLevel 2, goldCost 70, materialCosts { wood: 3, stone: 2 }, workers 2, wage: add to WAGE_BY_THEME at 12 (same band as bakery), recipe: inputs { wheat: 2 } -> outputs { flour: 1 }, cycleSeconds 75. The mill needs a 3D model + icon + Arabic strings + peopleAgents work texts like every theme (follow the existing patterns exactly — an incomplete theme is a defect).
- Bakery recipe becomes: inputs { flour: 1, water: 1 } -> outputs { bread: 2 }, keeping its existing cycleSeconds and workers (report the values you found). If the current bakery produces bread from anything else (or from nothing), that recipe is replaced.
- Existing recipes transcribed into the table with their CURRENT inputs/outputs/cycles (sea: fish with its adjacency bonus — the bonus stays a production.ts rule applied to the sea row's output; farm: water 1 -> crops; pasture: crops 1 -> meat; well: -> water; forest: -> wood; orchard: -> fruit; wheat_farm: -> wheat; mines/quarry/oil as today). Report any theme whose current behavior cannot be expressed in the table and how you handled it.
HARDENING 2:
- Table completeness audit: every theme that produces or consumes in production.ts today has exactly one row; the engine (Element 3) contains no per-theme recipe literals.
- Worker-count realism (amendment B3): report each food-chain theme's workers before/after; change a count ONLY where the current one is plainly unrealistic for the facility (a one-person bakery feeding a kingdom is the known suspect — if you change it, payroll/staffing consequences must be reported and the change justified in one line).

ELEMENT 3 — The chain engine (production.ts reads recipes + chains)
- A producing cube's cycle now works like this: (1) if the recipe has inputs, the cube must hold them in ITS localStock — at cycle start, consume them from localStock; if missing, the cycle does not start and the cube records a blocker (Element 4). (2) Missing inputs are requested automatically: for each input resource, find the NEAREST cube (Manhattan; tie-break lower cube id) whose localStock holds it and which is not the consumer itself, and dispatch ONE transit leg for the needed qty; if no cube holds it, try the warehouse stock (dispatch from 'warehouse'); if neither holds it, no dispatch (the blocker stands). A cube may have at most one pending inbound transit per input resource (no dispatch spam — re-request only when no pending leg for that resource exists and localStock is still short at a cycle boundary). (3) On cycle completion, outputs land in the cube's OWN localStock — EXCEPT final foods (fish, crops, meat, bread, fruit) which are immediately dispatched to the warehouse (arrival after the transport leg), because citizens and the bourse read only the warehouse. Intermediates (wheat, flour, water, wood, stone, ores, oil) stay local until a consumer pulls them.
- Water: wells deposit water into their localStock (no longer directly into the warehouse). Farms pull water as an input (existing recipe) through the same request mechanic. The STARTING warehouse water (10) remains a real buffer farms can draw via the warehouse leg.
- Prayer bonus: applyPrayerResourceBonus keeps applying to OUTPUT quantities at cycle completion exactly as today (resources only, never gold) — with outputs now landing locally/in transit, the bonus applies to the produced amount before dispatch.
- Sea adjacency bonus: unchanged, applied to the fish output of the sea row.
- Offline: simulateOfflineProgress must run the SAME chain engine functions for elapsed production (no separate instant logic) — offline arrivals and cycles resolve by game-time arithmetic as the offline days are processed; report how you wired it.
HARDENING 3:
- End-to-end bread proof (scripted): a kingdom with 1 wheat farm, 1 well, 1 mill, 1 bakery, all staffed, starting from zero wheat: after enough game time, warehouse bread > 0 AND flour was produced and transited (assert inTransit was non-empty at some sample point or track a transit counter) AND wheat was consumed by the mill (not by the bakery directly).
- Blocker truth: the same kingdom WITHOUT the mill: bakery produces exactly 0 bread over the same period; the bakery's blocker names flour.
- Distance proof: two identical farms at Manhattan 2 and 10 from the palace with equal cycles: the nearer farm's first fish/crops delivery reaches the warehouse strictly earlier; report both arrival game-times.
- No-teleport audit: with all transit artificially frozen (processArrivals disabled in the test), warehouse food never increases while local stocks pile up.

ELEMENT 4 — Blocker reporting (data the UI and the advisor can trust)
- Each producing cube exposes chainStatus(cube, state) -> { working: boolean, blockerAr: string | null, waitingFor: ResourceKey | null, inboundEtaGameSeconds: number | null }: blockerAr is a precise Arabic sentence generated from the real cause: missing input + nearest holder distance if one exists ("بانتظار دقيق — في الطريق من مطحنة على بُعد ٤ مكعبات"), missing input + no holder anywhere ("لا يوجد دقيق في المملكة — ابنِ مطحنة"), unstaffed ("لا عمال — بانتظار مكتب العمل"), input in local stock but cycle in progress (working, no blocker).
- The status is computed from live state at read time — never stored, never stale.
HARDENING 4:
- Truth audit: for each blocker class, craft the state and assert the sentence names the actual missing resource and the actual nearest distance (recompute independently in the test).

ELEMENT 5 — UX/UI: the player sees the chain (game feel, not a dashboard)
- Inspector on any chain building (wheat farm, mill, bakery, farm, pasture, well, sea): a compact "السلسلة" block: the building's recipe in Arabic (inputs -> outputs), its on-site localStock counts, inbound legs with ETA in game minutes, and its blocker sentence in amber when blocked (from Element 4 — the same function, never a second implementation).
- Bakery/mill/wheat-farm cards each show the full bread chain as one line with LIVE kingdom counts: "قمح {n} ← دقيق {n} ← خبز {n}" (warehouse + local + transit summed honestly, labeled "في المملكة").
- No new overlays; the block lives inside the existing Inspector.
HARDENING 5:
- Truth audit: the Inspector's displayed counts equal an independent recomputation from state for a crafted mid-chain state (flour in transit counted once, in the transit bucket).

ELEMENT 6 — Assembly
- Staffing/payroll read the recipe table's workers where they previously read theme defs — one source of truth; WAGE_BY_THEME gains the mill.
- Bourse: only warehouse stock is tradable (unchanged code path — verify local stock cannot be sold: the sell path reads the warehouse only, and citizen food spending/needs read the warehouse only).
- Save compatibility: old saves hydrate with localStock {} and inTransit [] — their warehouse stocks are untouched, so an old kingdom loses nothing; chains start working from the first cycle after load.
- Amendment B7 root (one line, no more): RECIPES is exported and theme-keyed so Prompt 17's province specialization can read per-theme production profiles from the same table.

ELEMENT 7 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Hardening 1 conservation fuzz + hydrate sanitization results.
3. Hardening 3 bread end-to-end proof WITH numbers (cycles run, flour produced, bread delivered, elapsed game time), the no-mill blocker proof, the distance proof arrival times, the frozen-transit audit.
4. Hardening 4 blocker truth audit per class.
5. Regressions: fresh satisfaction EXACTLY 85; totalWorldGold constant across a 24-month run with a working bread chain; citizens.length === population; sum(wealth) === citizenWealth; prayer bonus still resource-only; all prior systems' baselines unchanged.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
