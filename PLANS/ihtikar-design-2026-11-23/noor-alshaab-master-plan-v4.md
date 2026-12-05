# نور الشعب — الخطة الكبرى v4: من لعبة بناء إلى عالم اقتصادي حي

## أولاً: تأكيد العيوب الجديدة (اتفحصت في الكود بنفسي)

1. **كلام المواطن «مش مظبوط» — مظبوط، وآليته كده:** جدول النصوص نفسه سليم (الصياد مكتوب له «رايح يصيد عند البحر») وكارت المواطن بيتحدث كل 350ms. الكذبة مش في النص — الكذبة في **الجسم**: النص بيوصف النية، والجسم بيعمل حاجة تانية:
   - المسارات خطوط مستقيمة عبر الخريطة، فالفلاح اللي رايح أرضه **بيمشي فوق مية البحر** لو البحر في طريقه (وارتفاع الأرض تحت المية منخفض فبيغوص فيها = «بيعوم») بينما كارته بيقول «رايح يشتغل في مزرعته».
   - الصياد في حالة الشغل واقف عند نقطة إزاحتها ثابتة (+4.8,+4.8) من مركز البحر — عملياً واقف **في المية** بيتمايل، فيبان بيسبح مش بيصيد.
   - «يستريح في بيته» وهو واقف جوه حيطة البيت (عيب التصادم المعروف).
   - ليه أنا ما اكتشفتش ده؟ فحصي كان: الكود موجود ومربوط + بوابات + اختبارات منطق — ومفيش اختبار عندي بيربط «النص × موضع الجسم على الخريطة». من الجولة دي كل فحص مواطنين هيشمل اختبار صدق: النص لازم يطابق الهدف الفعلي والموضع الفعلي.
2. **الحجم صغير — مظبوط بالأرقام:** طول المواطن ≈ 1.32 وحدة (طفل ≈ 0.79) وطول البيت ≈ 3.9 وحدة — النسبة 1:3، بينما سترونج هولد بترسم الإنسان ~1:2 من البيت وأعرض. ولما الكاميرا بتلم المملكة كلها بيبقى المواطن ~3% من ارتفاع الشاشة = نقطة متحركة.
3. **الإضاءة — محتاجة شغل فعلاً:** شمس واحدة + إضاءة محيطة، وخريطة ظل 2048 مفرودة على 190 وحدة (ظلال مغبشة)، ومفيش تدرج ذهبي ولا ظلال تماس قوية تحت المباني.

---

## ثانياً: خطة التقسيم — 8 برومبتات مترابطة (كل برومبت يتبني على اللي قبله، وبعده فحص مني)

| # | البرومبت | بيحتوي إيه (من كلامك) | بيعتمد على |
|---|---|---|---|
| 1 | **واقعية المواطن** | أبواب ومواضع وقوف حقيقية، اختفاء عند باب البيت، مسارات على الشوارع (ممنوع المشي في المية أو جوه مبنى)، كلام صادق مربوط بالموضع الفعلي، حجم ×1.6، تحسين إضاءة | — |
| 2 | **العمود الفقري الاقتصادي** | إعادة ضبط الاقتصاد ضد التضخم (صنابير ومصارف ذهب مدروسة، أسعار مربوطة بمؤشر أجور وتكلفة إنتاج)، تكاليف مواد لكل المباني + كارت متطلبات واختصارات «ابنِ الناقص/اشتريه»، أساس الرواتب (جدول أجر لكل وظيفة، خصم شهري من الخزنة، محفظة شخصية لكل مواطن)، سجل واردات/صادرات الخزنة | 1 |
| 3 | **دورة حياة المواطن والمكاتب** | مواطن بملف كامل (عمر + قدرات: بدنية/مهنية/اجتماعية/صحية/ذكاء — بتوزيعات مختلفة مش كلهم زي بعض، وبتتأثر بالمدرسة والعيادة)، ولادات في البيوت عبر الشهور، سن 14: سي في في مكتب العمل ومطابقة بالكفاءة، سن 15: طلب سكن من مكتب الإسكان (بيفحص شغله ومرتبه ويرفع فاكس للملك لو مفيش سكن)، زواج في مكتب الزواج بختم مكتب الشرطة | 2 |
| 4 | **القطاع الخاص والإنفاق** | المواطن بيصرف حسب حاجته وثروته وذكاءه (سوق/مطاعم/فندق/ترفيه)، مواطن يقدر ينشر إعلان وظيفة ومكتب العمل يرشح الأنسب، مواطن يشتري أرض داخلية من الملك بـ3 أضعاف قيمتها (حسب ثروته وذكاءه وموافقة الملك) ويبني عليها — بداية الرأسمالية الداخلية | 3 |
| 5 | **البنك الشرعي وبنك الشعب وقصر الشعب (نسخة محلية)** | قرض مقابل ضمان أراضٍ بنفس القيمة، تأخر 3 شهور = الضمان يروح لبنك الشعب؛ بنك الشعب لاعب اقتصادي ذكي (خزنة وأراضٍ وتداول في البورصة وإقراض — بيكسب وبيخسر وهدفه الاكتفاء الذاتي)؛ قصر الشعب = سلطة اللعبة (رسوم ونشرة وقوانين عالم) | 2 |
| 6 | **القصر: المستشار والضرائب والقرارات** | مستشار الملك: صندوق فاكسات من كل المكاتب والوزارات بالبيانات + توصية + قرار بضغطة؛ ضرائب على المرتبات (منح أو أخذ + نسبة %) وأثرها على السعادة والخزنة؛ نظام «كل قرار له عاقبة» (سجل قرارات بأثر متوقع مقابل فعلي وتقرير شهري) | 3+2 |
| 7 | **الولايات والقرى والاندماج البصري** | تقسيم ديناميكي لولايات حسب المسافة عن القصر وحجم الأراضي (لكل ولاية مركز وقرية وإحصاءات)، تدفق سكن القادمين الجدد (مخيم وصول ← طابور إسكان ← بيوت)، قرية تنضم أو تنفصل = **تصميمها بيندمج بصرياً** (أعلام وألوان وطرق بتتعاد رسمها واحتفال) مش أرقام بس | 1 (و3 للسكان) |
| 8 | **العالم متعدد اللاعبين** | مصادقة ودخول، لاعب جديد يظهر جنب أقرب مملكة، بورصة عالمية واحدة، **محل السوق العالمي** (سلع اللاعبين بتستنى مشتري حقيقي — مواطنو كل الممالك بيشتروا الأرخص والأجود حسب ثروتهم)، سفارات (طلب أرض في مملكة لاعب آخر بسعر يحدده المشتري وموافقة الملك الآخر، خصم تجارة 20% للحلفاء، رسم شهري لقصر الشعب بيتحرك مع اقتصاد العالم)، طرق سوداء بين الحلفاء + مكتب سفر وتأشيرات بشروط اقتصادية، نشرة بورصة موسعة (مؤشرات وتضخم واقتصاد البنك والقصر) | 5+7 |

قواعد ثابتة عبر الكل: كل برومبت بالطريقة المرقمة (عناصر ← تجميع ← مراجعة واختبار ذاتي)، وبعد كل برومبت أنا أفحص: بوابات (أنواع/بناء) + اختبارات منطق جديدة للنظام الجديد + اختبار صدق/هندسة للمواطنين، وأبلّغ عنصراً عنصراً قبل ما نكتب البرومبت اللي بعده. النص الكامل لكل برومبت بيتكتب في دوره — كتابته دلوقتي كلها هتهدر توكن على مواصفات هتتغير بنتائج الفحوصات.

---

## ثالثاً: البرومبت 1 كاملاً (جاهز للصق في نفس مشروع AI Studio)

```
NOOR AL-SHAAB — PROMPT 1: CITIZEN REALISM (bodies, doors, streets, truthful words, scale, light).
The game logic, economy and saves are DONE and verified — do not alter src/game/* rules, numbers or the save key. This prompt fixes how citizens MOVE, STAND, SPEAK and LOOK in src/world3d/peopleAgents.ts, src/world3d/WorldEngine.ts, src/world3d/buildings.ts (anchor data only) and src/components/CitizenCard.tsx (display only).

WORKING METHOD (mandatory):
- Build the NUMBERED ELEMENTS strictly in order; finish each before the next.
- Element 7 assembles everything; Element 8 is a mandatory self-review that re-reads each element, runs the geometric self-tests defined there, and reports per-element status honestly.
- Hard rules: no visible grid; no weapons; Arabic RTL; panels never open by themselves; old saves keep loading.

====================================================================
ELEMENT 1 — BUILDING ANCHORS (every building gets a door and work spots)
====================================================================
1.1 In buildings.ts (or a new src/world3d/anchors.ts), export getBuildingAnchors(themeId, footprint, slot, cellWorldPos) returning:
   - doorstep: a ground point OUTSIDE the building's footprint, on its south edge, at distance (footprintHalfDepth + 0.9) from the slot center, plus a small per-slot lateral jitter from a fixed table (no randomness at runtime).
   - workSpots: 1-3 points where a worker of this building visibly works, per theme:
     farm/wheat_farm/orchard: INSIDE the plot is correct (field rows: two points offset (±1.8, ±1.2) from center).
     pasture: inside the fence near the animals. forest: at the tree line edge. mines/quarry/oil_well: at the plot front edge beside the structure, NOT inside the shaft building.
     sea: a SHORELINE point ON LAND at the water's edge (the landward corner of the sea cell, on sand, never over the water plane) — the fisher stands on the beach.
     shop/grand_market/bakery/restaurant/cafe/jeweler/workshop/trade_office/warehouse_bldg/clinic/school/theater/mosque/garden: the doorstep itself (staff stand at the entrance/counter front).
     house: doorstep only. palace: courtyard point (existing break spot).
   - Every anchor must satisfy: NOT inside any building footprint rectangle (except the explicitly allowed field/pasture/forest interiors above), NOT over water.
1.2 PeopleAgentsManager stops using raw slot centers for homes/breaks: houseSpots, breakSpots and workSpots are rebuilt from these anchors.

====================================================================
ELEMENT 2 — STREET PATHING (nobody walks through water or walls)
====================================================================
2.1 Build a walkability grid over the 12x12 cells from the current cubes: a cell is BLOCKED for transit if it holds a full-footprint building (any theme with footprint 'full' except farm/wheat_farm/orchard/pasture/forest plots which are walkable fields), and ALWAYS blocked if it is a sea cell (water is never walkable). Half buildings block only their slot's half — approximate: the cell stays walkable but the path must pass through the cell's street lane (see 2.2).
2.2 Streets: citizens travel along cell-edge lanes. Implement A* over cells (12x12, trivial cost) from origin cell to destination cell where entering a blocked cell is forbidden; convert the cell path into waypoints at cell centers of FREE cells, then a final approach segment to the destination anchor. If origin and destination are in the same or adjacent cells, go straight to the anchor.
2.3 The palace-hub detour is REMOVED as the default; it remains only as the visual courtyard crossing when the A* path naturally passes the palace cell.
2.4 Terrain height while walking = land height everywhere on the path (agents never dip into the sea bed, because sea cells are unreachable).
2.5 If no path exists (isolated by buildings/water), the agent walks to the nearest reachable free cell center, then to the anchor only if the anchor's own cell is reachable; otherwise he waits at that cell (state text must then say he is waiting — see Element 4).

====================================================================
ELEMENT 3 — DOOR BEHAVIOR (arrive, enter, disappear; leave by appearing)
====================================================================
3.1 AT_HOME: the agent walks to his house DOORSTEP, plays a 250ms fade-out (scale down + opacity via material transparency on his group is forbidden — instead sink him 0.0->hidden: set group.visible=false after a short step-forward shrink animation of 200ms), and stays INVISIBLE for the whole AT_HOME duration. When leaving, he reappears at the doorstep (visible=true) and starts his next leg.
3.2 ON_BREAK at mosque/restaurant/cafe/theater/shop/grand_market: stand AT the doorstep anchor (outside), never inside. Garden/palace courtyard spots are open-air: standing there is fine.
3.3 WORKING: stand at the theme's workSpots from Element 1 (rotate among them slowly for field themes; face the building for doorstep themes; face the water for the fisher at his shoreline spot, with a casting-arm bob animation).
3.4 PLAYING children: keep to house doorsteps, school and garden anchors — never inside plots of full buildings.

====================================================================
ELEMENT 4 — TRUTHFUL WORDS (the card describes the body, not the intention)
====================================================================
4.1 CitizenInfo.destinationAr must be generated from the agent's ACTUAL current leg: (state, current target anchor's theme, current cell theme under the agent). Rules:
   - TO_WORK / TO_BREAK / TO_HOME while walking: "في طريقه إلى ..." naming the ACTUAL destination theme (full per-theme table — every theme incl. 'well' gets its own line; NO generic fallback like "عمله" is allowed anywhere).
   - If the agent is currently crossing a notable cell (sea-adjacent beach lane, palace courtyard, another village's land), the text stays about his destination — but he will never be IN water or IN a building anymore (Elements 2-3), so words and picture cannot contradict.
   - WORKING at sea = "يصيد على شاطئ البحر" (he is on the beach). WORKING at farm = "يحرث أرض مزرعته" etc. — one arrived-line per theme.
   - AT_HOME (invisible, inside) = "في بيته يستريح" — now literally true.
   - Waiting because no path (Element 2.5) = "ينتظر — لا يوجد طريق سالك الآن".
4.2 Add a self-check table in code review (Element 8): for every ThemeId, both a going-line and an arrived-line exist.

====================================================================
ELEMENT 5 — SCALE & READABILITY (Stronghold-sized people)
====================================================================
5.1 Scale every agent mesh x1.6 (adult total height ~2.1 world units; child keeps 0.6 relative scale on top). Widen robe/dress geometries by x1.25 for chunkier silhouettes. Blob shadows scale with the agent (1.1 -> 1.7 plane) and selection ring radius grows to match (0.9 -> 1.4 outer).
5.2 Walk bob amplitude and stride scale with the new size; speeds stay as they are (units/sec) so routines keep their timing.
5.3 Raycast hit cylinder grows to the new body (radius 0.95, height 2.9).

====================================================================
ELEMENT 6 — LIGHTING PASS (golden, grounded, crisp shadows)
====================================================================
6.1 Sun: warm golden-hour DirectionalLight (0xffd9a0, 2.3) at a lower angle (position (70, 78, 40)) for longer Crusader-like shadows; HemisphereLight (0xcfe8ef sky, 0xcaa96a ground, 0.75).
6.2 Shadow camera FOLLOWS the owned territory: on every frameOwnedTerritory / owned-signature change, refit the sun's ortho frustum to the owned bounds + 12 units margin (instead of a fixed 190-wide frustum) and set shadow.mapSize 2048 (4096 when the frustum is under 70 units wide). This makes shadows crisp where the player actually looks.
6.3 Renderer: ACES tone mapping exposure 1.12; scene fog color warmed to match the horizon (0xe8d9b0); every building group gets its existing dirt foundation patch slightly darkened (multiply color 0.92) for contact grounding; agents keep blob shadows (now larger, opacity 0.55).
6.4 Noon-flat look is forbidden: if any of 6.1-6.3 conflicts with an existing setting, the new values win.

====================================================================
ELEMENT 7 — ASSEMBLY
====================================================================
7.1 Wire Elements 1-6 together: PeopleAgentsManager consumes anchors + A* paths; WorldEngine passes cubes/seas as today; CitizenCard unchanged except it displays the new truthful strings; follow mode and citizen click keep working with the new scale.
7.2 Regression guard: routines, role clothing, names, cap 36, police patrol and the day rhythm must behave as before — only positions, paths, words, size and light change.

====================================================================
ELEMENT 8 — SELF-REVIEW, GEOMETRIC TESTS & REPORT (mandatory, last)
====================================================================
8.1 Run tsc --noEmit (zero errors) and npm run build (success); fix in the files you touched, no @ts-ignore.
8.2 Geometric self-tests (add a temporary console self-test or a small dev function and report its output): (a) for a fresh kingdom, every home/break/work anchor lies OUTSIDE every building footprint (except allowed field interiors) and NOT over water; (b) simulate 20 random citizen trips on a kingdom that includes a sea between home and work: assert no path waypoint or segment passes through a sea cell or a full-building cell.
8.3 Truth test: print the going-line and arrived-line for every ThemeId from the text tables — none may be the generic fallback.
8.4 Visual test in the preview: watch one full routine cycle of a farmer and a fisher; confirm: farmer walks streets to his field and works in it; fisher stands ON THE BEACH; a citizen disappears at his own front door and reappears there later; nobody crosses water or walls.
8.5 Final report, exactly one line per element: "Element N: DONE / PARTIAL / FAILED — one-sentence evidence", plus tsc/build results verbatim and the outputs of 8.2 and 8.3. Never claim DONE without evidence.

Build Elements 1-8 now, in order.
```

---

## ملاحظات بيرو
- البرومبت 1 بيعالج العيوب الأربعة اللي انت مسكتها (تصادم/كلام/حجم/إضاءة) كحزمة واحدة لأنها كلها في نفس الملفات — تقسيمها أصغر من كده هيعمل تعارضات.
- البرومبتات 2-8 هكتب كل واحد فيهم كامل في دوره بعد فحص اللي قبله؛ لو عايز تعدّل ترتيب أو محتوى أي مرحلة، قولّي قبل ما نوصل لها.
- نقطة البنك: صممته بصيغة شرعية (تمويل مقابل ضمان أراضٍ، ومصادرة الضمان عند التعثر) من غير فوائد ربوية صريحة في النصوص — التفاصيل الدقيقة هنثبتها في برومبت 5.
