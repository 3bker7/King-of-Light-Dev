> ⚠️ **نسخة أولى ملغاة — لا تُلصقها.** هذه مسودة أولى لبرومبت 7 حُلّت محلها النسخة المسلَّمة لأحمد في 2026-11-27 الساعة 14:46 UTC: `noor-alshaab-v5-prompt07-production-chains-food.md` (مطحنة 70 ذهب، 2 قمح ← 1 دقيق، مخزون محلي + نقل 6 ثوانٍ لعب لكل خطوة مانهاتن، وصفات كجدول). أرقام هذه المسودة مختلفة (90 ذهب، 2 قمح ← 2 دقيق، مخازن معيّنة سعة 60) ويجب عدم بنائها. محفوظة للمرجع فقط — تم الوسم في 2026-11-29 بعد اكتشاف وجود نسختين متضاربتين من برومبت 7.
>
> ⚠️ **نسخة أولى ملغاة — لا تُلصقها.** هذه مسودة أولى لبرومبت 7 حُلّت محلها النسخة المسلَّمة لأحمد في 2026-11-27 الساعة 14:46 UTC: `noor-alshaab-v5-prompt07-production-chains-food.md` (مطحنة 70 ذهب، 2 قمح ← 1 دقيق، مخزون محلي + نقل 6 ثوانٍ لعب لكل خطوة مانهاتن، وصفات كجدول). أرقام هذه المسودة مختلفة (90 ذهب، 2 قمح ← 2 دقيق، مخازن معيّنة سعة 60) ويجب عدم بنائها. محفوظة للمرجع فقط — تم الوسم في 2026-11-29 بعد اكتشاف وجود نسختين متضاربتين من برومبت 7.
>
# برومبت v5-7 — سلاسل الإنتاج 1: الغذاء (سلسلة الخبز الفيزيائية)
## برومبت 7 من 20 — يُلصق في نفس مشروع King-of-Light **بعد التحقق من باتش 6-B فقط**

لحد دلوقتي الإنتاج سحري من ناحيتين: مزرعة القمح بتطلع قمح والخبّاز بيخبز خبز، بس القمح بيوصل للخبّاز **بالتيليبورت** عبر مخزن عالمي واحد، ومفيش طاحونة ولا دقيق أصلًا في الكود. البرومبت ده بيبني سلسلة الخبز زي ما احمد رسمها في الخطة: مزرعة قمح ← مخزن قمح ← طاحونة ← مخزن دقيق ← مخبز ← سوق، وكل نقلة فيها عامل شايل شوال وماشي في الشارع فعلًا. الدقيق مورد جديد، والطاحونة مبنى جديد، والمخازن القائمة بتاخد دور حقيقي.

**⚠️ شرط اللصق (اقرأه قبل أي شيء):**
- البرومبت ده مكتوب على ثوابت باتش 6-B: اليوم = **3600 ثانية حقيقية**، ساعة اللعبة = 150 ثانية حقيقية، التكة = 24 ثانية لعب. **لا تلصقه قبل ما باتش 6-B يتبنى ويتحقق على GitHub** — أزمنة الدورات هنا معايرة على الساعة الجديدة.
- سؤال ترتيب معلّق لاحمد (مش قرار مني): سجل التعديلات B10 بيقترح **برومبت إعادة تصميم UX مخصص بعد 6-B وقبل/مع 7**. لو احمد اختار الـUX أولًا، آلية بطاقات تعريف المستشار (B9) تتبنى هناك وبرومبت 7 يشحن بطاقاته بس؛ لو اختار 7 أولًا، بطاقة الطاحونة في العنصر 7 هنا **محتوى + خطاف تشغيل**، وآليتها الكاملة (السجل والـ«؟») تفضل للـUX. البرومبت ده لا يبني آلية B9 كاملة.

**قرارات مقفولة (قابلة للفيتو منك):**
1. المرساة الإلزامية: رضا المملكة الجديدة يفضل **85 بالضبط** — الدقيق **مش** طعام في `getTotalFood` (الطعام = سمك+محاصيل+لحم+خبز زي برومبت 6)، وإنتاج الخبز يفضل 2 خبز لكل دورة فمخزون الطعام الكلي ما يتحركش.
2. هجرة آمنة للحفظات القديمة: الخبّاز يفضل على وصفته القديمة (قمح ← خبز) **لحد ما أول طاحونة تتبنى** في المملكة (`bakeryUsesFlour` يقلب true مرة واحدة عند اكتمال أول طاحونة)، وبعدها القمح ما يخبزش خبز أبدًا. مملكة قديمة من غير طاحونة ماتجوعش فجأة.
3. الدقيق **مش** سلعة بورصة في البرومبت ده: يُضاف لـ`ResourceKey` بس، لا لـ`TradedResourceKey` — التداول قرار برومبت 17.
4. سعة المخزن المعيّن: **60 وحدة** (20 دورة مزرعة قمح × 3). رقم مختار، قابل للفيتو.
5. الطاحونة: مبنى جديد `mill`، مستوى 2، بصمة كاملة، تكلفة 90 ذهب، خامات خشب 3 + حجر 2، دورة 120 ثانية حقيقية، 2 قمح ← 2 دقيق، عامل واحد. الخبّاز بعد التحويل: 2 دقيق + 1 ماء ← 2 خبز لكل 60 ثانية، عامل واحد زي ما هو.
6. دورات الإنتاج القائمة مجمدة: مزرعة القمح 90ث/3 قمح، المزرعة 90ث/3 محاصيل، الخبّاز 60ث — لا إعادة توقيت في البرومبت ده.
7. أساس العدة (B3) هنا **بيانات فقط لا بوابة**: كل مرحلة سلسلة تسجل عدّتها من مرجع الأدوات، والإنتاج لا يتوقف لنقص عدة في البرومبت ده — البوابة الكاملة بعد الـ20.
8. خطوة A2 (مصاريف تكبر مع المملكة) هنا: الطاحونة تستهلك **1 عدة (`tools`) من المخزن كل شهر لعب** صيانةً؛ لو مفيش عدة، الطاحونة تشتغل **بنصف السرعة** (دورة 240ث) لحد ما تتوفر — مش توقف كامل. المخازن بلا صيانة.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 7: PRODUCTION CHAINS 1 — THE BREAD CHAIN, PHYSICAL
(Wheat stops teleporting to the baker. A real chain appears: wheat farm -> wheat store -> mill -> flour store -> bakery -> market, every transfer carried on foot through the streets. Flour is a new resource, the mill is a new building, and the existing warehouse building finally stores something.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1–6 AND amendment patch 6-B are built and externally verified (living clock retimed to a 1-real-hour day; prayer; gold audit with totalWorldGold conservation; mortality + eternal record; personality/memory/opinion; daily needs with the fresh-kingdom satisfaction anchor EXACTLY 85). Type check 0 errors, build passes, all external suites green. Do not break any of it.

VERIFIED STARTING FACTS (checked in the repo at commit 76e69c6, before this prompt):
- There is NO mill theme and NO flour resource anywhere in src. The warehouse is ONE global Record<ResourceKey, number>; every cycle output teleports into it.
- wheat_farm: 90s cycle, 3 wheat, inputs water 1, 2 workers, level 1, full footprint, cost 30. farm: 90s, 3 crops, water 1, 2 workers. bakery: 60s, 2 bread, inputs wheat 2, 1 worker, level 2, half footprint, cost 70. workshop: 150s, 2 tools, inputs iron 1 + wood 1, 3 workers, level 2 (tools already exist as a produced resource).
- warehouse_bldg exists (level 2, 1 worker, full footprint, cost 80, cycleSeconds null) with NO storage mechanics.
- Production ticks once per real second (progress += 1 per tick); cycleSeconds are REAL seconds. After patch 6-B: 1 game hour = 150 real seconds, 1 game day = 3600 real seconds, one tick = 24 game-seconds.
- Prayer gives +28% resource output through the existing pool mechanism (resolveCycleOutput + applyPrayerResourceBonus in production.ts). Carriers do not exist; street A* pathing and per-theme door anchors exist (V4 Prompt 1) and patch 6-B reuses them for building entry.
- getTotalFood counts fish+crops+meat+bread. ShortageReason has 'no_wheat' for the bakery.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME.
- FROZEN: the satisfaction anchor (fresh kingdom total = 85 exactly); gold conservation (totalWorldGold constant — chains move GOODS only, never gold); existing cycleSeconds (wheat farm 90, farm 90, bakery 60, workshop 150); bakery output 2 bread per cycle; monthly spending amounts and rules; payroll/taxes; prayer times and the +28% buff window; mortality; personality/opinion; the WORLD_DAY_MS online bourse day (not the local clock).
- THE GOLDEN RULE: nothing happens without a cause. No output without inputs, no inputs without a carrier that walked, no stock without a store that holds it.

ELEMENT 1 — Flour, the mill, and designated stores (data model)
- types.ts: add 'flour' to ResourceKey ONLY (NOT to TradedResourceKey — flour is not bourse-traded yet; Prompt 17 decides). Add 'mill' to ThemeId. Add ShortageReason values: 'no_flour', 'no_wheat_store', 'no_flour_store', 'no_path'.
- constants.ts THEMES: add mill { category 'food', footprint 'full', cost 90, materialCosts { wood 3, stone 2 }, cycleSeconds 120, outputResource 'flour', outputAmount 2, inputs [{ resource 'wheat', amount 2 }], workers 1, unlockLevel 2 }.
- warehouse_bldg gains a designation: each warehouse_bldg cube stores ONE resource, storedResource: 'wheat' | 'flour' | null (default null = undesignated, behaves exactly as today). Designation is chosen by the player in the Inspector at build/first designation (a small two-button choice: مخزن قمح / مخزن دقيق), changeable only while the store is EMPTY. Store capacity: 60 units of its designated resource, per building (not global).
- Chain-stage data (B3 foundation, DATA ONLY — never gates production in this prompt): every chain stage definition gains an optional toolsRequired field { family: string, wearClass: 'durable' | 'wears' | 'consumable' } READ FROM the job-tools reference file (~/workspace/goals/noor-al-shaab-game-design/files/job-tools-reference-2026-11-27.md) for the miller and the baker — miller toolkit and baker toolkit, 1–2 signature tools each. If the reference file is unreachable in your environment, report that and leave toolsRequired null — do NOT invent tool lists. Nothing in this prompt reads toolsRequired to stop production.
- Chain ledger entry type (B7 roots): { fromCubeId, toCubeId, resource, amount, provinceId, gameDay } — provinceId computed at transfer time from the EXISTING `findProvinceForCube` in provinces.ts (do not add province fields to cubes). The ledger is append-only data for Prompt 17; no UI of its own in this prompt.
HARDENING 1:
- Flour is invisible to food: prove getTotalFood returns the same value with 50 flour in stock as with 0 flour (fresh-kingdom anchor untouched by construction).
- Designation proof: a store holding 10 wheat refuses a flour designation until emptied; a null store accepts either designation exactly once per emptying.
- Security: storedResource can only be set through the Inspector action with the empty-store check — no direct state mutation path.

ELEMENT 2 — Store routing (where farm and mill outputs actually go)
- Wheat farm cycle completion: output 3 wheat goes to the NEAREST staffed wheat-designated store with free space (Manhattan distance from the farm cube; ties broken by lower cube id), as a carrier job (Element 5). If no wheat store exists, or all are full, the 3 wheat fall back to the global warehouse exactly as today. The farm never blocks on stores.
- Mill cycle completion: output 2 flour goes to the nearest staffed flour-designated store with free space, as a carrier job. If no flour store exists or all are full, the 2 flour fall back to the global warehouse exactly as today.
- Stores hold stock per building: storeStock: Record<cubeId, { resource, amount }> (or the equivalent on the cube — locate the existing cube-state pattern and follow it). Stock is capped at 60; any overflow from a single delivery stays at the source building as a waiting load, never vanishes and never exceeds the cap.
- Store keeper: warehouse_bldg keeps workers: 1 (unchanged). An unstaffed store still HOLDS stock but receives no new deliveries (its keeper is the receiver) — deliveries reroute to the next nearest staffed store, else the global fallback.
HARDENING 2:
- Conservation proof: 10 wheat-farm cycles with one wheat store produce exactly 30 wheat across (store + global warehouse) — nothing created, nothing lost; repeat with a full store (60/60) and prove the overflow waits at the farm instead of vanishing.
- Routing proof: two wheat stores at different distances — deliveries go to the nearer one until it fills, then to the farther one; an unstaffed nearer store is skipped.

ELEMENT 3 — The mill (conversion with real inputs)
- The mill consumes inputs ONLY from stores, never from the global warehouse: at cycle start it reserves 2 wheat from the nearest staffed wheat store with stock >= 2 (same nearest rule as Element 2). If no wheat store has >= 2, the mill idles with shortage 'no_wheat_store' (visible on the building, honest) and consumes nothing.
- Cycle: 120 real seconds while staffed (1 worker via computeStaffing, WORKER_PRIORITY_ORDER placement after the existing food themes — report where you placed it). On completion: 2 flour to the flour-store routing of Element 2, through the SAME prayer-bonus path as other production (resolveCycleOutput + applyPrayerResourceBonus), so the +28% prayer buff applies to flour exactly as it applies to wheat and bread.
- A2 maintenance (locked decision): once per game-month, each staffed mill consumes 1 'tools' from the global warehouse (workshop output) as maintenance. If no tools are stocked that month, that mill runs at HALF speed (cycle 240 real seconds) until tools are restocked — degraded, never stopped, and the building shows the degraded state honestly. Maintenance consumes tools only; it never touches gold.
HARDENING 3:
- Input proof: a mill with 100 wheat in the GLOBAL warehouse but an empty wheat store produces zero flour across 10 cycles — the store is the only source.
- Rate proof: with a stocked wheat store, 10 mill cycles yield exactly 20 flour (± prayer-bonus whole units, accounted separately in the ledger).
- Maintenance proof: a mill with zero tools in stock for a full game-month completes at most half the cycles of a maintained mill over the same real time; restoring tools restores full speed the next cycle.

ELEMENT 4 — The bakery retargets to flour (with a safe migration)
- Save/gameState gains bakeryUsesFlour: boolean (hydrate default false). It flips to true ONCE, permanently, when the FIRST mill in the kingdom finishes construction. Before the flip, the bakery keeps its current recipe (2 wheat from the global warehouse -> 2 bread per 60s) exactly as today. After the flip, the bakery NEVER takes wheat again.
- After the flip, the bakery's cycle: inputs 2 flour from the nearest staffed flour store with stock >= 2 AND 1 water from the global warehouse; output 2 bread per 60s to the global warehouse (market stock, unchanged — shops and citizens draw bread from there as today). Missing flour -> shortage 'no_flour', idle, consumes nothing. Missing water -> existing 'no_water' behavior.
- The flip is announced honestly: a top toast (patch 6-B toast system) "الخبّاز بقى يخبز بالدقيق — ابنِ مخزن دقيق لو لسه معملتش" plus an advisor line. No silent recipe change.
HARDENING 4:
- Migration proof: a save with a bakery and NO mill bakes bread from wheat for 10 cycles with zero flour anywhere; build a mill -> the very next bakery cycle consumes flour, and wheat in the warehouse is no longer touched by the bakery (prove by warehouse wheat delta = 0 across 10 post-flip cycles).
- Starvation honesty: after the flip, an empty flour store idles the bakery with 'no_flour' visible — and the fresh-kingdom anchor is still 85 (bread stock is unchanged while the chain is stocked; prove it).

ELEMENT 5 — Carriers (goods walk; nothing teleports)
- Every store-routed transfer (farm->store, mill->store) is a carrier job: on cycle completion, a carrier agent spawns at the SOURCE building's door anchor, walks the EXISTING street A* path (world3d/streetPathing.ts — reuse, never re-implement) to the DESTINATION building's door anchor, carrying a visible sack, and ONLY on arrival does the stock move (source waiting load -> destination store stock). The carrier is a visual-only agent (NOT a citizen: no needs, no wages, no personality) — but the transfer is real: stock moves on arrival, never before.
- Queue and caps: at most 12 concurrent carriers kingdom-wide; further completed loads wait at their source building (visible as waiting sacks, capped by the same honesty rule: a building with a waiting load does not start its next cycle until the load is picked up — production pauses rather than stacking invisible goods). If no street path exists between source and destination, the transfer fails honestly with shortage 'no_path' on the source building and the load stays.
- Offline: the monthly/offline processor bulk-simulates chain transfers with the SAME input/output math and store caps (accounting only, no carrier visuals). A transfer that would need a carrier offline is counted as completed at the same cycle rate — report this abstraction honestly in the self-review; it is accounting parity, not new goods.
HARDENING 5:
- Truth/geometry audit (the standing citizen rule, applied to carriers): during a transfer the goods are at NEITHER stock (source load is "in transit", destination stock unchanged) until the carrier arrives at the door; entry/exit happen at door anchors, never through walls; a carrier's displayed load matches the transfer ledger entry.
- Timing proof: a farm->store transfer across a known street distance takes the path's walking time (not zero, not instant) — measure and report the real seconds for a sampled route.
- Exploit hunt: no duplicate delivery on save/load mid-transfer (an in-transit load hydrates as still-in-transit exactly once); pausing production while a load waits cannot duplicate the load.

ELEMENT 6 — Chain ledger (the paper trail Prompt 17 will read)
- Every completed transfer appends one ledger entry { fromCubeId, toCubeId, resource, amount, provinceId, gameDay } (Element 1 type). Flour milling and bread baking also log their conversions as entries with fromCubeId == toCubeId and a kind field ('mill' | 'bake'). The ledger is capped (latest 500 entries) and persisted in the save.
- Nothing reads the ledger to change gold, staffing, growth or satisfaction in this prompt — it is a record.
HARDENING 6:
- Reconciliation: after a 24-month run, sum(ledger flour produced) == flour in (stores + warehouse + consumed by bakeries) exactly; sum(ledger bread baked) == bread in (warehouse + consumed by citizens/shops) exactly. Report both reconciliations.

ELEMENT 7 — UX/UI (game feel, not a dashboard)
- Bread-chain panel: a compact "سلسلة الخبز" view (opened from the bakery or the mill, NOT a new top-bar item) showing the live flow farm -> wheat store -> mill -> flour store -> bakery -> market, each stage with its live stock (wheat in stores / flour in stores / bread in warehouse) and its current state (working / idle + honest shortage reason). The STARVED stage is highlighted — the bottleneck is visible at a glance. Tapping a stage flies the camera to that building (deep-link, B8 rule: advice/need = a button to its place).
- Mill intro card (B9 CONTENT + trigger hook only — the full registry/'?' mechanism belongs to the dedicated UX prompt, B10): when the player's first mill finishes, the advisor side panel shows a numbered intro card: what the mill is, that wheat must now travel by carrier to a wheat store then to the mill, and that the bakery switches to flour after the first mill. The card has a "فهمت" button. Ship the card content and a single trigger call at mill completion; do NOT build the per-player known-features registry here — note in the report that the registry lands with the UX prompt.
- CitizenCard: the miller and the baker show a one-line current task from REAL state ("يطحن قمحًا" / "ينتظر دقيقًا" / "يخبز خبزًا") — never a task the citizen is not doing. No new overlays; nothing auto-opens except the first-mill intro card.
HARDENING 7:
- Truth audit: every number in the chain panel equals the stored stock it claims to show (sample each stage); the bottleneck highlight points at a stage that is actually idle/starved; tapping a stage moves the camera to that building's cube.
- The first-mill card appears exactly once per kingdom (guarded by the bakeryUsesFlour flip — the same flag, not a second mechanism).

ELEMENT 8 — Assembly
- Tick order (single 1s tick): staffing -> mill/bakery/farm cycles -> carrier movement -> ledger append. One implementation of the chain math is used live AND offline (the offline processor calls the same cycle functions with a time budget, never a second copy of the rates).
- Save compatibility: old saves hydrate with flour 0, all stores undesignated (null), bakeryUsesFlour false, ledger [] — and play exactly as before until the player designates a store and builds a mill.
- Offline parity: satisfaction during offline months uses the same per-citizen aggregate from Prompt 6; chain stock after an offline return equals the bulk-simulated cycles (prove in self-review).

ELEMENT 9 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Fresh-game satisfaction EXACTLY 85; starving-state hunger cap 30 (Prompt 6 regressions).
3. Hardening 2 conservation + routing proofs; Hardening 3 mill input/rate/maintenance proofs; Hardening 4 migration + starvation proofs.
4. Hardening 5 carrier truth/timing/exploit proofs; Hardening 6 ledger reconciliations after a 24-month run.
5. Regressions: citizens.length === population and sum(wealth) === citizenWealth after a 24-month run; totalWorldGold constant across the run and across a bulk store purchase; prayer still triggers at the same game times with the +28% buff applying to flour; all prior suites green (logic, clock, schedules, bank, advisor, provinces, world, gold 28/28, mortality, personality 24/24, needs 20/20).
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```

---

## ملحوظات بيرو على المسودة (مش جزء من البرومبت — للمراجعة قبل الإرسال)

- **الترتيب:** البرومبت ده يتلصق بعد 6-B فقط. وسؤال B10 المعلق (برومبت UX مخصص قبل/مع 7) لازم احمد يحسمه قبل اللصق — لو الـUX أولًا، بطاقة الطاحونة (عنصر 7) تُشحن كبطاقة في آليته، والمسودة هنا جاهزة لكده.
- **الأرقام المختارة بلا مصدر من الخطة (قابلة للفيتو):** سعة المخزن 60، تكلفة الطاحونة 90، خاماتها خشب 3 + حجر 2، دورتها 120ث، صيانة 1 عدة/شهر. باقي الأرقام من الكود الحالي أو من الخطة حرفيًا.
- **ما تم التحقق منه في الكود (كوميت 76e69c6):** لا طاحونة ولا دقيق في `src`؛ المخزن العالمي `Record<ResourceKey, number>`؛ `wheat_farm` 90ث/3 قمح/2 عامل، `bakery` 60ث/2 خبز/مدخل قمح 2/عامل 1، `workshop` بينتج `tools` أصلًا (150ث/2 عدة)؛ `warehouse_bldg` موجود بلا ميكانيكا تخزين؛ التكة 1ث حقيقية؛ مسارات الشوارع ومراسي الأبواب موجودة في `world3d/`؛ `GAME_SECONDS_PER_TICK` لسه 3 في النسخة المحلية (8 ساعات) — 6-B هيقلبها 24.
- **B12 (طبقة القرار):** مش مبنية هنا عمدًا — أساسها (سطر «لماذا؟» + مزاج) مع برومبت 10 حسب التصميم المعتمد. البرومبت ده يكتفي بسطر مهمة حقيقي في كارت الطحّان/الخبّاز، وبيسيب خطافات القرار سليمة (لا يغلق أبوابها).
- **B7 (تخصص الولايات):** جذره هنا خفيف — وسام ولاية على كل نقلة في السجل فقط، والتجميع الكامل في برومبت 17.
