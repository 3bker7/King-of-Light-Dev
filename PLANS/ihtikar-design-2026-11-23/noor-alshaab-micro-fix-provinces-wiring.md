# نور الشعب — برومبت إصلاح مصغّر 3: توصيل الولايات بالمعالج والمصانع

## اللي حصل (متحقق منه عند بيرو، 2026-11-25)
برومبت 7 **اتبنى ووصل** (كوميت a2ea06d): `provinces.ts` كامل (648 سطر — computeProvinces وdiffProvincesForEvents وثوابت مطابقة للتصميم)، و`arrivalCamp.ts` (syncArrivalCamp بسقف 6)، ولوحة الولايات والمرئيات ووكيل المخيم في peopleAgents. الـtimeout قطع **آخر 3 توصيلات**، وطلع 10 أخطاء أنواع — وواحدة منها **بتكسر اللعبة فعلياً**: محاكاة الأوفلاين بتنهار لأن save.ts بيقرأ `addedProvinceEvents` من نتيجة المعالج الشهري والمعالج مش بيرجعها أصلاً (اتحقق منها بتشغيل الفحوصات: انهيار عند save.ts:852). فحوصات البنك (40/40) والمستشار (34/34) لسه سليمة.

## الصق ده بس

```
MICRO-FIX — Noor Al-Shaab Prompt 7 integration: wire provinces into the processor and the state factories. The province/camp modules are built and correct; only 3 connections are missing (10 type errors). Do ONLY the 4 fixes below, using the EXISTING exported helpers — invent no new logic. No file rewrites.

FIX 1 — src/game/gameState.ts: createFreshGameState and hydrateGameState are missing the 6 new GameState fields. Add to BOTH returned objects:
  provinces: [] (hydrate instead recomputes via computeProvinces from ./provinces over the hydrated cubes — save.ts already does this pattern; fresh state may use [] because Fix 3 recomputes on the first tick),
  camp: { cubeId: null, residentIds: [] },
  pendingArrivals: 0,
  provinceEvents: [] (hydrate: the sanitized persisted events, via sanitizeProvinceEventsOnHydrate from ./provinces),
  lastDefectedCubeId: null,
  lastDefectedSeq: 0.

FIX 2 — src/game/monthlyProcessor.ts (the critical one): the processor never handles provinces, but src/game/save.ts already passes them in and reads them back.
  a) MonthlyProcessorInput: add the fields save.ts already passes — provinces: Province[], camp: ArrivalCamp, provinceEvents: ProvinceEvent[] (import the types).
  b) MonthlyProcessorResult: add provinces: Province[], camp: ArrivalCamp, pendingArrivals: number, provinceEvents: ProvinceEvent[], addedProvinceEvents: ProvinceEvent[].
  c) In the processor body, AFTER housing/reconcile and BEFORE the advisor briefing step, add the province step in this order:
     - nextProvinces = computeProvinces({ cubes, citizens, ... }) from ./provinces — read its ComputeProvincesInput interface and pass exactly what it asks for from the processor's current values.
     - campResult = syncArrivalCamp(citizens, cubes, totalMonths, camp.cubeId) from ./arrivalCamp; use its returned camp, pendingArrivals and citizens.
     - addedProvinceEvents = the events produced by diffProvincesForEvents(previousProvinces, nextProvinces, totalMonths) and/or recordProvinceEvents from ./provinces — read how save.ts uses these helpers and mirror it exactly; merge into provinceEvents respecting the MAX_PROVINCE_EVENTS = 20 cap.
     - Return all five fields in the result. When the input carries no provinces (older callers), default them (provinces: [], camp: { cubeId: null, residentIds: [] }, provinceEvents: []) so nothing can be undefined.

FIX 3 — src/game/gameState.ts, TICK case: provinces must not go stale during live play. At the END of the TICK case (after day rollover handling), recompute: const nextProvinces = computeProvinces(...) over the tick's resulting cubes/citizens; if it differs from state.provinces, also append any join/defect/formed/dissolved events via diffProvincesForEvents + recordProvinceEvents (cap 20) and sync the camp via syncArrivalCamp. If nothing changed, keep the existing references (no new objects — this runs every second).

FIX 4 — src/world3d/peopleAgents.ts (around line 1439): `cit.sex === 'F'` uses a field that does not exist. The Citizen type's field is `gender: 'm' | 'f'`. Change that expression to `cit.gender === 'f'`. Nothing else on those lines.

RULES:
- Search each file for the exact anchors before editing; smallest possible edits.
- Read the signatures of computeProvinces / syncArrivalCamp / diffProvincesForEvents / recordProvinceEvents from their own files and call them exactly — do not re-implement them.
- If a type error remains after these fixes, fix ONLY that error line and report it.

VERIFY AND STOP:
- Type check must report ZERO errors. Build must succeed.
- Report both results verbatim in at most 3 lines, then STOP. Do not start any other work.
```

## بعد ما يخلص
ارفع الكوميت وقولي «اترفع» — هسحب وأشغّل فحوصات الولايات بنفسي (دالة كلية: كل مكعب في ولاية واحدة، عتبات التكوين والانحلال، لازمة المخيم، والأوفلاين من غير انهيار) قبل ما نعتبر البرومبت 7 مقفول ونكتب البرومبت 8.
