# نور الشعب — البرومبت 7: الولايات والقرى والاندماج البصري

## اللي بيتبني هنا
لحد دلوقتي المملكة خريطة واحدة بلا تقسيم: القرى بتنضم أو بتنفصل كأرقام في سجل، والقادم الجديد بيظهر فجأة في بيت. البرومبت ده بيعمل للمملكة **جغرافيا سياسية حية**:
- **ولايات ديناميكية**: الأرض بتتقسم لوحدها لولايات حسب البُعد عن القصر وحجم الأرض — كل ولاية ليها مركز وقرية وإحصاءاتها، وبتتولد وبتندمج وبتتفكك تلقائياً مع نمو المملكة أو تقلصها.
- **الاندماج بصري مش رقمي**: قرية تنضم = أعلامها بتترفع بلونك، وطرق ترابية بتتمد من مركزها للقصر، واحتفال في المشهد نفسه. قرية تنفصل = أعلامها بتنزل والطريق بيبهت — بتشوف الخسارة بعينك مش في جدول.
- **مخيم وصول**: القادم الجديد مبقاش يظهر في بيت فجأة — بيوصل لمخيم خيام على طرف المملكة، ويمشي منه لبيته في الشوارع لما مكتب الإسكان يمنحه سكناً.

## قرارات قفلتها (فيتوك محفوظ)
1. **الولايات مشتقة مش مخزنة.** مفيش تعيين ولاية محفوظ ممكن يتشوه عن الخريطة: الولايات بتتحسب من أول وجديد من المكعبات المملوكة وموقع القصر في كل تحميل وبعد كل تغيير أرض. هوية الولاية هي مكعب مركزها — والاسم المعروض بس هو اللي ممكن يتغير.
2. **مفيش رياضيات ولاء جديدة.** نظام الانضمام/الانفصال الموجود (رضا وحاكم أحسن مجاور) زي ما هو بالظبط — البرومبت ده بيرسم نتيجته بس، مش بيحسبها من جديد.
3. **المخيم واجهة بصرية لطابور الإسكان الموجود — مش طابور تاني.** سكان المخيم هم رأس طابور مكتب الإسكان (برومبت 3) بلا بيت؛ مفيش أولوية جديدة ولا منح سكن جديد، بس القادم بقى له مكان باين يمشي منه.
4. **الطرق ترابية على الشوارع — مش خطوط على الشبكة.** الطريق شريط تضاريس فوق الشوارع الموجودة (برومبت 1)، وشبكة المكعبات تفضل مخفية للأبد.

## البرومبت (الصقه في نفس المشروع — بعد البرومبتات 1 إلى 6)

```
NOOR AL-SHAAB — PROMPT 7: PROVINCES, VILLAGES AND THE VISUAL MERGE.
Already DONE and verified — do not change their rules: Prompts 1-6 (citizen visuals + street A* + truthful text; economy spine incl. MONTH_DAYS = 30, ledger kinds, material costs; citizen registry + Housing/Labor/Marriage/Police offices incl. housing priority waiting*10 + employed 25 + married 20 + children*5 and officeFaxes; private sector incl. private plots capped at floor(owned * 0.25) and land at exactly 3x price with king approval; Islamic bank / People's Bank / Palace of the People incl. bank-owned cubes; advisor incl. deterministic briefing + decree log kinds). Frozen: loyalty/defection math, satisfaction formula weights, housing queue priority, save key "noor-alshaab-save-v1", no visible grid, no weapons, Arabic RTL, panels never open by themselves. Permitted amendments, only where an element says so: the processor gains a province recompute step before the advisor briefing (Element 6); the away report gains province-event lines (Element 5); citizen state gains a camp marker only (Element 3).

WORKING METHOD (mandatory):
- Build the NUMBERED ELEMENTS strictly in order. After EACH element, run its paired HARDENING block (H1, H2, ...) before the next element: security, philosophical logic, mathematical logic, programming logic, and an exploit hunt with pre-emptive fixes.
- You have explicit freedom — and duty — to fix any problem a hardening block uncovers and to raise logic/math/economy/code quality, without violating frozen rules.
- Provinces are DERIVED state: a pure function of (owned cubes, palace cube, village centers). Never store a cube->province assignment; recompute it. If a recompute ever disagrees with the map, the map wins.
- Element 7 assembles; Element 8 is the final self-review with numeric tests and an honest per-element + per-hardening report.

====================================================================
ELEMENT 1 — PROVINCE DERIVATION (the map divides itself)
====================================================================
1.1 computeProvinces(state) — PURE, deterministic, no randomness, no Date.now. Inputs: king-owned cubes (owner 'player' in the code's CubeOwner union; 'bank' cubes and unowned wilderness are excluded), the palace cube, house positions, private plots. NOTE: cube ids in this codebase are NUMBERS (Cube.id: number) — use number ids everywhere below. Output: provinces: Province[] where Province { id: string, centerCubeId: number, nameAr: string, cubeIds: number[], landCubeIds: number[], seaCubeIds: number[], houseCount: number, population: number, staffedWorkplaces: number, privatePlots: number, color: string }.
  - Centers: the palace cube is always center 0 ("ولاية القصر"). Additional centers: scan owned LAND cubes (sea cubes never seed a center); a contiguous owned-land region (4-connected, land only) with >= 10 land cubes whose farthest land cube is Chebyshev distance >= 4 from every existing center seeds a new center at its centroid land cube (nearest land cube to the region centroid; ties -> lowest cube id). Repeat until no region qualifies. Cap 6 provinces total (palace + 5); if more regions qualify, take the 5 largest by land-cube count.
  - Assignment: every king-owned cube (land AND sea) belongs to its nearest center by Chebyshev distance from the cube to the center cube; ties -> lowest center id. Sea cubes attach for stats but never extend contiguity and never seed.
  - Splitting/merging is automatic: when land grows past the thresholds a new province appears; when a province's land drops below 10 cubes or its center cube is lost (defection/sale), it dissolves and its cubes reassign to the nearest surviving center. A province's id is `prov-{centerCubeId}` — stable while its center lives.
  - Names: palace province is "ولاية القصر". Others take names in order from the fixed table ["النخيل", "الزيتون", "القمح", "الواحة", "المرجان"] by center order (centers sorted by cube id); if two centers would share a name, the later one gets " الثانية" appended. Names are display-only: the event log always records the center cube id so history stays traceable even if a display name shifts after a dissolve.
  - Colors: fixed table of 6 province colors (deep teal, ochre, olive, sand-rose, slate blue, terracotta), assigned by the same sorted center order; the king's color is fixed for the palace province and never changes.
1.2 Stats are pure aggregation over existing state — no new economy numbers: population = citizens (Prompt 3 registry) whose homeCubeId is in the province; houseCount = house buildings on its cubes; staffedWorkplaces = buildings with >= 1 staffed slot (Prompt 2 computeStaffing); privatePlots = Prompt 4 private plots on its cubes. A province with 0 population still lists its cubes and houses.
1.3 Recompute triggers: every land ownership change (buy/join/defect/private sale/bank seizure/buy-back), every house built, and every load (hydrate). The recompute itself is cheap (<= 144 cubes) and runs synchronously in the reducer; never in a render loop.
HARDENING 1:
  - Mathematical logic: assignment is a total function — prove every king-owned cube lands in exactly one province (no cube unassigned, none in two). Test with a kingdom of 40 owned cubes incl. 6 sea cubes.
  - Determinism: same cubes + same palace -> byte-identical provinces, every time, including after save/load (fuzz: 50 random land shapes, recompute twice, compare).
  - Exploit hunt: a player cannot game province formation to duplicate stats — stats are sums over cubes/citizens, and a cube counted in two provinces would double-count population; the total-function proof above is the guard. A dissolve must never strand a citizen's homeCubeId pointing at a province that no longer exists (homeCubeId points at a CUBE, never at a province id — grep the diff for any stored province id on a citizen).
  - Integration: bank-owned cubes are excluded from provinces AND from province stats; private plots are included as land but flagged, so Prompt 4's 25% cap and Prompt 5's seizure logic keep reading the same cubes.

====================================================================
ELEMENT 2 — THE VISUAL MERGE (joining and defecting are seen, not just counted)
====================================================================
2.1 Province dressing (visual only, reads computeProvinces): each province center gets a flag pole with a pennant in the province color + a small banner on every house in the province (pennant mesh, same color). Dressing is re-rendered from the recompute output — it never stores its own province map.
2.2 Roads: a dirt road (flat terrain ribbon, 1.2 units wide, slightly above ground, following the Prompt 1 street lanes — A* path cells from the province center to the palace, never crossing a sea cell) is drawn from each non-palace province center to the palace. Roads are rebuilt on recompute; a road never draws a grid line or a cell border. When a province dissolves, its road fades out over 2s and is removed.
2.3 Join celebration: hook the EXISTING village-join event (the loyalty system that already transfers cubes + citizens — do not re-implement it). On join: the new cubes' pennants animate to the king's color over 2s, the road draws in from the palace toward the new center, a short particle celebration (gold dust, 2s, at the village center) plays, and ONE province event is recorded (Element 5). No popup, no auto-opened panel.
2.4 Defection: hook the EXISTING defection event. On defect: the lost cubes' pennants revert to wilderness neutral, their road fades over 2s, flags lower. Citizens who defect follow the EXISTING emigration path (walk to the map edge via streets if the base code does that, else the base teleport) — this prompt changes no citizen movement rule; it only guarantees the dressing update cannot lag the ownership change (dressing re-renders in the same frame as the recompute that follows the ownership change).
2.5 The palace province's own dressing never changes color (the king's color is fixed) — joining villages adopt it, they never recolor the capital.
HARDENING 2:
  - Truthfulness (the Prompt 1 lesson): dressing must be a pure view of ownership — after every join/defect/sale/seizure, assert pennant color of every dressed cube === the color of the province its cube is assigned to (or neutral if unowned). A cube that shows the king's color while unowned is the same class of lie as the swimming fisher.
  - Programming logic: roads use the Prompt 1 A* walkability (sea cells blocked, full buildings blocked) — a road through water or a wall is a failed element, not a cosmetic bug.
  - Performance: dressing rebuild is O(cubes); particle celebrations are capped (one at a time, 2s) and never spawn per-cube.
  - Philosophy: defection must LOOK like loss — the fade is slow and visible, not an instant vanish; the player must feel the province leave, because the whole game is about ruling people well enough that they stay.

====================================================================
ELEMENT 3 — THE ARRIVAL CAMP (newcomers arrive somewhere, then walk home)
====================================================================
3.1 State: camp: { cubeId: number | null, residentIds: string[] } (cap 6 residents; cube ids are numbers in this codebase, citizen ids follow the existing Citizen type). The camp is a VIEW over the housing queue, not a new queue: its residents are the first up-to-6 unhoused citizens at the head of the Prompt 3 housing queue (oldest waiting first, same priority order). When the Housing Office grants a house (existing monthly rule: households < house buildings, same priority), the granted resident leaves the camp and walks via Prompt 1 streets from the camp cube to his new house doorstep, then the next queued citizen enters the camp.
3.2 Camp placement: the camp cube is the free, unbuilt, king-owned LAND cube closest to the map border (min Chebyshev distance to any border cell; ties -> lowest cube id) that is not a sea cube and not occupied by a building. It is recomputed when the camp empties or when its cube is built on / sold / lost; if no free land cube exists, camp.cubeId = null and newcomers wait as pendingArrivals (a count, not bodies) until land frees. The camp renders as 2-3 tents + a small fire + the resident citizens standing/sitting by the tents (using existing citizen bodies and the Prompt 1 scale).
3.3 Camp truth: a resident's card text while in camp is "في مخيم الوصول ينتظر سكناً" and his body is AT the camp cube — never inside a house he does not own, never in water. Citizens beyond the cap (queue head beyond 6) are pendingArrivals: shown as a number in the camp UI ("{n} قادم في الطريق"), not as bodies, and not counted in population until they enter the camp (they are not yet in the Prompt 3 registry — reconcileCitizens is untouched).
3.4 Camp full signal: when pendingArrivals > 0, the camp UI shows it and the advisor briefing gains a medium line (Element 5). The camp never auto-grants housing and never changes queue priority.
HARDENING 3:
  - Programming logic: camp residents are a strict prefix of the housing queue — prove camp.residentIds === queue.filter(unhoused).slice(0, 6) after every processor step (invariant test). A citizen in the camp AND in a house at the same time is impossible by construction (grant removes him from the queue head first).
  - Mathematical logic: cap 6 is enforced at the array level (slice), not by UI hiding — a 7th body can never render.
  - Exploit hunt: no gold, house, or queue position can be gained by arriving — the camp confers nothing; it only displays waiting. A tampered save with camp residents not in the queue is repaired on hydrate (recompute the camp from the queue, discard the stored residents).
  - Integration: the camp cube is excluded from private-sale candidates and bank collateral while the camp sits on it (it is occupied land); when the camp moves, the old cube frees automatically.

====================================================================
ELEMENT 4 — THE PROVINCE PANEL (see your realm, province by province)
====================================================================
4.1 The map gains a "الولايات" chip (next to the existing panels; opens on click only, never auto-opens) listing provinces sorted by population desc: name + color dot, cubes, houses, population, housed share (population with a house / population), staffed workplaces, private plots. Clicking a province flies the camera to its center (the existing smart-navigation fly-to) and highlights its center flag for 3s.
4.2 Each province row shows its center village name and its distance from the palace in cubes ("على بُعد {n} مكعب من القصر") — distance is Chebyshev distance from center to palace, computed live.
4.3 A "أحداث الولايات" section lists provinceEvents (Element 5), newest first.
HARDENING 4:
  - Truthfulness: every number in the panel comes from computeProvinces / the registry — one source per number, shared selectors, no second computation that could drift (same rule as Prompt 6 H4).
  - Programming logic: the panel is read-only except camera flight — it dispatches no game action, so it cannot corrupt state; the only button that moves anything is the fly-to, which uses the existing camera control.

====================================================================
ELEMENT 5 — PROVINCE EVENTS, BRIEFING LINES & THE AWAY REPORT
====================================================================
5.1 State: provinceEvents: ProvinceEvent[] (cap 20, oldest dropped first) where ProvinceEvent { id, month, kind: 'village_joined' | 'village_defected' | 'province_formed' | 'province_dissolved' | 'camp_full', centerCubeId, labelAr }. Events are recorded by the reducer at the moment the ownership change / recompute detects the transition (join/defect from the loyalty system; formed/dissolved from recompute diffing the previous province list — keep the previous list in memory only during the recompute, never stored).
5.2 Advisor briefing (Prompt 6) gains province lines, evaluated from live state at month boundary: village joined this month -> positive "انضمت قرية جديدة — ولاية {name} كبرت" (action: fly to its center is NOT an AdvisorAction — use action 'none', the province panel is the way to visit); village defected -> critical "قرية انفصلت عنك — راجع رضا ولاية {name}" (action none); camp full (pendingArrivals > 0) -> medium "مخيم الوصول ممتلئ — {n} قادم ينتظر" (action arm_theme 'house'); new province formed -> info "تشكلت ولاية جديدة: {name}".
5.3 Offline parity: joins/defections during offline months follow the EXISTING loyalty rules and are recorded as events; on return, the away report gains ONE line per province event (not a replayed celebration — celebrations are never faked after the fact). Offline housing grants move camp residents to houses (existing Prompt 3 rule); on load they appear at their house doorsteps and the camp refills from the queue.
HARDENING 5:
  - Programming logic: event recording is idempotent per transition — the same join cannot log twice (keyed by centerCubeId + month + kind; the recompute diff compares against the pre-change province list, not against the event log).
  - Consistency: after offline simulation, recompute provinces from the loaded cubes and assert the stored provinceEvents still reference cubes that exist (events are history; a dissolved province's events stay, pointing at its center cube id, and never crash the panel).
  - Philosophy: a defection is recorded with the same dignity as a joining (Prompt 6 H3 rule) — the log never hides losses.

====================================================================
ELEMENT 6 — ASSEMBLY
====================================================================
6.1 The kingdom is now a realm of provinces: land changes -> recompute provinces -> re-dress the map + redraw roads -> record transitions as events -> the advisor briefing reads those events at month boundary. The camp is the visible head of the housing queue; the province panel is the read-only map of the realm.
6.2 Processor order final form: aging/milestones -> matching -> housing (camp residents are granted first, as queue head) -> marriages -> modifiers -> reconcile -> payroll (with tax transform) -> spending -> land requests -> private matching -> bank installments -> bank trades -> province recompute + events -> advisor briefing -> decree actuals -> trim. (Provinces are observers at the end — they never feed back into the same month's numbers; a province formed this month cannot change this month's payroll or satisfaction.)
6.3 Hydrate defaults: camp { cubeId: null, residentIds: [] }, pendingArrivals 0, provinceEvents []. Provinces themselves are NOT hydrated — they are recomputed on load from cubes.
HARDENING 6:
  - Programming logic: the recompute runs exactly once per land change and once per load — never per frame, never inside the briefing (the briefing reads the stored recompute output).
  - Integration: the full Prompts 1-6 regression suites must pass unchanged (payroll with policy 'none' bit-identical, satisfaction 85 fresh, housing priority order, private 3x, loan math, advisor truth). A province must never change a number it only displays.

====================================================================
ELEMENT 7 — FINAL SELF-REVIEW, NUMERIC TESTS & REPORT (mandatory, last)
====================================================================
7.1 tsc --noEmit = zero errors; npm run build succeeds; no @ts-ignore.
7.2 Numeric/behavioral tests (report outputs):
  (a) Total function: a kingdom of 40 owned cubes incl. 6 sea cubes -> every cube in exactly one province; sea cubes assigned but never centers.
  (b) Formation: 12 contiguous land cubes at Chebyshev distance >= 4 from the palace -> a second province forms with its center at the region centroid; 9 cubes -> no new province.
  (c) Dissolve: remove the second province's center cube (simulate defection) -> its cubes reassign to the palace province; exactly one 'province_dissolved' event, keyed once.
  (d) Visual truth: after a join, every dressed cube's pennant color === its assigned province color; after a defect, the lost cubes are neutral and their road is gone.
  (e) Camp invariant: housing queue of 9 unhoused -> camp holds exactly the first 6; grant 2 houses -> camp refills to 6 from the queue (7th and 8th enter); the 9th stays pendingArrivals = 1 with the camp-full briefing line present.
  (f) Camp walk: a granted resident's path from camp cube to house doorstep uses street A* waypoints only (no sea cell, no full-building cell) — assert on the waypoint list.
  (g) Offline: 3 offline months with a join + a defection + housing grants -> away report lists both province events; camp residents on load stand at house doorsteps (granted ones) or in the camp (waiting ones); provinces recomputed from loaded cubes match the pre-save recompute exactly.
  (h) Regression: Prompts 1-6 suites — citizen truth/geometry, payroll, lifecycle marathon spot-check (100 days), private sector, bank, advisor — all unchanged.
7.3 Report: one line per element "Element N: DONE / PARTIAL / FAILED — evidence", one line per hardening "H N: PASS / ISSUES FOUND+FIXED / FAILED — what was found", plus tsc/build verbatim and the outputs of 7.2. Never claim DONE or PASS without evidence.

Build Elements 1-7 now, in order, hardening each element right after building it.
```

## بعد ما يتبني — فحصي أنا
- اشتقاق الولايات: حتمية إعادة الحساب (نفس المكعبات = نفس الولايات بعد حفظ وتحميل)، عتبات التكوين/الانحلال، دالة كلية (كل مكعب في ولاية واحدة بالضبط)، واستبعاد مكعبات البنك.
- صدق بصري: لون علم كل مكعب مقابل ولايته الفعلية بعد كل انضمام/انفصال/بيع/حجز، وطرق لا تعبر ماءً ولا مبنى (نفس اختبار هندسة البرومبت 1).
- المخيم: لازمة البادئة الصارمة لطابور الإسكان، سقف 6 مفروض على مستوى المصفوفة، مشي المقيم من المخيم للبيت عبر شوارع A*، وإصلاح حفظة معطوبة عند التحميل.
- الأوفلاين: أحداث الولايات في تقرير العودة بلا احتفالات مزيفة، وإعادة حساب الولايات بعد التحميل مطابقة لما قبل الحفظ.
- كل فحوصات البرومبتات 1–6 ضد التراجع (وبالذات: أولوية الإسكان، وسعر الأرض 3×، ورياضيات القرض، وصدق المستشار).

## ملحوظة صريحة عن الترتيب (اقرأها قبل اللصق)
- البرومبتات 1–6 **اتبنت واتفحصت كلها عند بيرو** (آخر فحص 2026-11-25 على الكوميت abc669f): فحص الأنواع صفر أخطاء، البناء ناجح، فحوصات المنطق 53/54، فحوصات البنك 40/40، فحوصات المستشار/الضرائب/القرارات 34/34 — والاعتماديات اللي البرومبت ده مبني عليها (أولوية الإسكان، نظام الانضمام/الانفصال، الفاكسات بحالاتها، موجز المستشار، سجل القرارات) موجودة ومؤكدة في الكود.
- مراجعة ما قبل اللصق (بيرو، 2026-11-25): اتصحح في النص ده إن مالك مكعبات الملك في الكود هو `'player'` (مش `'king'`)، وإن معرّفات المكعبات أرقام (number) مش نصوص — عشان Gemini ما يخترعش لهجة تانية زي ما حصل في البنك.
- **الصق البرومبت ده دلوقتي** في نفس المشروع، ولما يخلص ارفع الكوميت وابعت التقرير للفحص قبل أي برومبت 8.
