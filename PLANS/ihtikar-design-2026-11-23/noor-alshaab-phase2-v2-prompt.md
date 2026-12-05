# نور الشعب — تقرير الاختبار الكامل + برومبت المرحلة 2 (النسخة المعدّلة بالطريقة المرقمة)

## أولاً: نتيجة الاختبار الكامل على GitHub (HEAD: b5bdc3c)

اتعمل الاختبار فعلياً بتشغيل الكود: تثبيت اعتماديات + فحص أنواع + بناء إنتاج + حزمة اختبارات منطق بتنفذ وحدات اللعبة الحقيقية.

| الاختبار | النتيجة |
|---|---|
| فحص أنواع TypeScript (`tsc --noEmit`) | ✅ صفر أخطاء — كل أخطاء الجولة اللي فاتت الـ7 اتصلحت فعلاً |
| بناء الإنتاج (`vite build`) | ✅ ناجح (ملحوظة أداء بس: ملف JS واحد 992KB، يستحسن تقسيمه لاحقاً) |
| اختبارات منطق اللعبة (54 فحص) | ✅ 53 ناجح + 1 «فشل» طلع غلطة في توقع الاختبار نفسه: قريتين مجاورتين انضموا مش واحدة — وده صح طبقاً للقواعد |

**اللي اتأكد إنه شغال بالقواعد المضبوطة:** حالة البداية (قصر وبيتين و500 ذهب) • أسعار الأرض بالمسافة عن القصر (40/45/75 في 3 عينات) • منع شراء القرى • قواعد البناء (مناجم على صخري فقط ومقفولة في مستوى 1) • الإنتاج عبر الزمن • مكافأة تجاور البحار (+50% = 3 سمك) • الرضا 85 في البداية وسقف الجوع 30 • ترحيل اليوم (جوع/حد أدنى 5 سكان في مستوى 1/نمو +2/استهلاك) • انحراف البورصة ±7% مستوى 1 و±15% مستوى 2 (300 عينة لكلٍّ) • انضمام القرى مجاناً بعد يومين • بوابة تكاليف المواد وخصمها • المسجد +30 ترفيه • محاكاة الغياب (36 يوم/3 ساعات، سقف 8 ساعات = 96 يوم، تغير سكان ±6 كحد أقصى) • حفظ/تحميل • أولوية التوظيف. ونماذج الـ3D بقت موجودة لكل الـ27 ثيماً وخامات المباني مرسومة، وقوائم البناء مصنفة، وبانلات القرية والقصر وأسعار المسافة موجودة في الـInspector.

**اللي لسه ناقص فعلاً (مؤكد بفحص الكود):**
1. **الشعب الحي ميت**: ملف `peopleAgents.ts` فيه كلاس `PeopleAgentsManager` جاهز (402 سطر) لكن **ولا سطر في المحرك بيستدعيه** — مفيش بني آدم واحد هيمشي في المملكة.
2. **الكاميرا مش بتظبط نفسها بعد الشراء**: دالة الضبط موجودة لكن مربوطة بس عند الفتح/إعادة الضبط/زر يدوي — مش بعد شراء أرض أو انضمام قرية.
3. **الأرض القابلة للشراء مش معلّمة دائماً**: مفيش لمعان ثابت ولا بطاقات أسعار عائمة فوق الأرض — التمييز بيظهر بس عند التحويم.
4. **التنقل الذكي مش مربوط**: الأهداف مش أزرار، والتوستات شايلة `focusCubeId` ومحدش بيستخدمه.
5. **القوائم لسه واخدة مساحة برنامج SaaS**: شريط بناء 210px + مفتش 260px مفتوحين دايماً على الديسكتوب — وده طلبك الجديد: قوائم مدمجة تنطوي وتكبر شاشة اللعب.

عشان كده البرومبت اللي تحت **مش إعادة** للمرحلة 2 — هو الجزء الناقص بس، مكتوب بطريقتك الجديدة: عناصر مرقمة بتتبني بالترتيب، وبعدها تجميع، وآخر عنصر مراجعة واختبار ذاتي.

---

## البرومبت (الصقه في نفس مشروع AI Studio)

```
NOOR AL-SHAAB — PHASE 2 COMPLETION (v2). The game core, economy, categorized build data, all 27 building models and textured materials are DONE and verified — do not rebuild or alter them. This prompt implements ONLY the missing pieces listed below.

WORKING METHOD (mandatory — this is how you must work in this prompt):
- The work is split into NUMBERED ELEMENTS. Build them strictly in order: Element 1, then 2, then 3, and so on. Finish each element completely before starting the next.
- After all elements are built, Element 6 assembles and integrates them together.
- Element 7 is a mandatory self-review: re-read every element, verify it actually exists and works, run the checks, and report errors honestly per element.
- Keep each element's code in its own file(s) where specified, so a failure in one element never corrupts another.
- Frozen files (do not modify unless an element explicitly says so): src/game/* (all game logic), src/world3d/worldMath.ts, src/world3d/textures.ts, src/world3d/wilderness.ts, src/world3d/buildings.ts.
- Hard rules still in force: no visible grid ever; no weapons/military content; Arabic RTL UI; panels NEVER open or close except on explicit user clicks; saves (key "noor-alshaab-save-v1") must keep loading.

====================================================================
ELEMENT 1 — COMPACT GAME HUD (the map is the game, not a dashboard)
====================================================================
Goal: the 3D world must own the screen. Current desktop layout wastes 210px (build dock) + 260px (inspector) permanently. Redesign the shell in src/App.tsx + the two panel components:
1.1 TopBar: keep, but slim (48px). Resource strip becomes horizontally scrollable chips; nothing else changes.
1.2 Build menu becomes a slim ICON RAIL (56px wide, right side in RTL) with one icon per category (Wheat, Pickaxe, Hammer, Store, Heart from lucide) + the Palace/kingdom icon. The rail is ALWAYS visible; the categorized panel (existing BuildDock content) is CLOSED by default and slides out (260px, overlaying the map edge with shadow, NOT shrinking the canvas) only when a category icon is tapped. Tapping the same icon or choosing a theme collapses it back to the rail. On mobile: the rail becomes a bottom icon bar (56px tall) and the panel becomes a bottom sheet (max 45% height).
1.3 Inspector becomes a floating overlay CARD (max-width 300px, anchored bottom-left on desktop / bottom sheet on mobile) that exists ONLY while a cube or a citizen is selected. It unmounts completely on deselect. Nothing is shown in its place when nothing is selected — the map breathes.
1.4 Objectives become a compact collapsible stack: a single chip (target icon + "الأهداف 2/4") at the top-left of the map; tapping expands the list as an overlay card; tapping again or selecting a target collapses it.
1.5 Toasts stay bottom-left but above the (now absent) inspector space; ticker and top bar unchanged in behavior.
1.6 Acceptance for this element: with nothing selected and panels closed, the visible map area is at least 78% of the window on a 1440px desktop; no panel ever opens due to a state change (verify by letting the game tick through a full day with hands off: zero panels open).

====================================================================
ELEMENT 2 — LIVING PEOPLE, WIRED (bring PeopleAgentsManager to life)
====================================================================
src/world3d/peopleAgents.ts already contains a PeopleAgentsManager class that NOTHING imports. Your job is integration + completion, not a rewrite:
2.1 In src/world3d/WorldEngine.ts: instantiate PeopleAgentsManager, add its group to the scene, call its sync/update API from syncState and from the render loop's stepSimulation with delta time. Extend WorldSyncPayload with: population, satisfaction, and the staffing result (staffedSlots + a cubeId->themeId lookup is already derivable from cubes).
2.2 Audit the manager against this spec and complete whatever is missing, keeping its public API stable:
   - Visible agents = min(population, 36), on owned land only.
   - Roles with distinct clothing colors + one accessory: farmer (green-brown + straw hat), fisher (blue), miner (grey-brown + helmet), woodcutter (brown), baker/shopkeeper (cream + apron), manager (navy), man (earth tones), woman (long dress cone + headscarf), child (scale 0.6, bright, quick), elder (grey/white + cane, slowest, slight stoop), internal police (navy + cap, NO weapon).
   - Routine state machine: AT_HOME -> TO_WORK -> WORKING (role animation at the agent's real staffed building) -> TO_BREAK (nearest existing mosque/restaurant/cafe/garden/market; else palace courtyard) -> TO_HOME. Children play near houses/school; elders go to mosque/garden; police patrol Palace -> owned street points -> Palace.
   - Movement along dirt paths via the Palace hub (building -> palace -> building), per-role speeds (elder 1.1, adult 2.0, manager 2.3, child 2.6) with +-15% variation and lateral offsets.
   - Arabic names (name lists in the file or strings.ts) assigned per agent.
2.3 Citizen selection: WorldEngine raycast must also test agent meshes; onCitizenClick(agentId) flows through WorldCanvas to App; App shows the citizen card inside the Element-1 overlay card: name, role in Arabic, current destination in words (e.g. "رايح يشتغل في مزرعته", "رايح يصلي في المسجد", "راجع بيته"), mood from satisfaction, and a "تتبع" follow toggle that makes the camera keep the agent centered until toggled off or another selection occurs (implement follow in WorldEngine as a followTarget updated per frame).
2.4 Acceptance: agents visibly walk with purposes (a farmer reaches HIS farm and works there); clicking any agent shows his card with a live destination; follow mode tracks him smoothly; agent count never exceeds 36; removing population despawns agents cleanly with no console errors.

====================================================================
ELEMENT 3 — PURCHASABLE LAND, ALWAYS VISIBLE (shimmer + price tags)
====================================================================
3.1 In WorldEngine: for every neutral cube where isPurchasableNeutralCube(cubes, cube) is true, show a soft golden ground shimmer (reuse the footprint decal texture as a flat plane per cell, gentle opacity pulse in stepSimulation) AND a floating price-tag sprite above the cell: a canvas texture (coin circle + the exact getCubePurchasePrice number) generated per distinct price value and cached. Sprites face the camera automatically (THREE.Sprite).
3.2 Rebuild these markers inside syncState ONLY when the owned-set or village-set signature changes (same signature pattern already used for seas/boundary). Non-adjacent wilderness shows NOTHING.
3.3 Clicking a shimmering cell or its tag buys through the existing onCubeClick flow (App already handles BUY_CUBE); after purchase the markers rebuild (ownership changed) and Element 4 refits the camera.
3.4 Acceptance: from a fresh game, exactly the purchasable ring around the 3x3 start shows shimmer + correct distance prices (e.g. the cell two steps north of the palace shows 40); far desert is clean; buying one cell updates the ring immediately.

====================================================================
ELEMENT 4 — CAMERA THAT FITS THE KINGDOM (wire the existing function)
====================================================================
4.1 WorldEngine.frameOwnedTerritory already exists and works. Wire it: in WorldCanvas, add an effect that calls engineRef.current?.frameOwnedTerritory(cubes, false) whenever the OWNED-CELL COUNT changes (purchases and village joins), and never for any other state change. On load it already frames immediately — keep that.
4.2 Acceptance: buy a cell -> camera smoothly refits to include the new land within ~1s; place buildings / trade / tick for a full day -> camera never auto-moves.

====================================================================
ELEMENT 5 — SMART NAVIGATION (every instruction is one click from its place)
====================================================================
5.1 WorldEngine: add public focusOnCube(cubeId) that sets desiredTarget to the cell center (keeping current zoom) using the existing damping — no instant jumps.
5.2 Objectives (Element 1.4 list) become buttons with this exact target mapping:
   - build_sea -> arm Sea in the build panel (open rail category Food with Sea card pulsing) + focusOnCube(nearest owned empty full cell).
   - build_farm -> same with Farm.
   - hold_30_food -> open the overlay card on the kingdom summary (people/food section).
   - reach_60_satisfaction -> open the overlay card on the people section.
   - reach_25_pop / own_15_cubes / hold_200_gold -> focusOnCube(palace cell) + open palace panel.
5.3 Toasts carrying focusCubeId (the reducer already sets it, e.g. village joined) render as buttons: clicking selects that cube, opens its overlay card, and focusOnCube(it). Toasts without focusCubeId stay passive.
5.4 Inspector shortage box gets its fix button (already specced in strings as selectProducer): clicking arms the producing theme in the build rail; if the missing input is a mine resource, also focusOnCube(nearest owned rocky cell) or, if none owned, focusOnCube(nearest purchasable rocky cell).
5.5 Acceptance: from the objectives chip, one click on "ابنِ بحراً" leaves the Sea card pulsing with placement armed and the camera gliding to a buildable cell; clicking the village-joined toast flies to the village.

====================================================================
ELEMENT 6 — ASSEMBLY & INTEGRATION
====================================================================
6.1 Integrate Elements 1-5 into the running app: single source of selection state in App (selected cube OR selected citizen OR nothing), Esc closes in stack order (citizen card -> cube card -> build panel -> objectives), placement mode cancels citizen selection and vice versa.
6.2 Mobile pass: map stays above the fold; rail is the bottom icon bar; overlay cards are bottom sheets; pinch/pan still work; no horizontal scroll.
6.3 Performance pass: agent updates and marker pulses run on delta time; sprite textures cached; pixelRatio cap stays; target smooth 60fps on a mid-range phone with 36 agents walking.

====================================================================
ELEMENT 7 — SELF-REVIEW, ANALYSIS & TESTING (mandatory, do this last)
====================================================================
Re-read Elements 1-6 one by one and verify each against its acceptance lines, in this order:
7.1 Run the type check (npm run lint / tsc --noEmit): must be ZERO errors. Run npm run build: must succeed. Fix errors in the files you touched; never use @ts-ignore or any-casts to silence them.
7.2 Hands-off test: load a fresh game, touch nothing for one full game day (300s) — no panel opens, no camera moves, no console errors.
7.3 Interaction test: open/close every rail category; select and deselect a cube; buy a cell (camera refits, ring updates, price tags correct); click a farmer and follow him for 20 seconds; click each objective and confirm it lands where Element 5 says; dismiss a village toast by clicking it and confirm the camera flies there.
7.4 Save test: reload the page — kingdom, people and markers restore; old saves still load.
7.5 Final report format (exactly this): one line per element — "Element N: DONE / PARTIAL / FAILED — one-sentence evidence" — plus the tsc result and the build result verbatim. If anything is PARTIAL or FAILED, state the exact error or missing piece. Never claim DONE without the evidence from 7.2-7.4.

Build Elements 1-7 now, in order.
```

---

## ملاحظات بيرو (مش جزء من البرومبت)
- البرومبت ده بيطبق قاعدتك الجديدة حرفياً: عناصر مرقمة (1 قوائم مدمجة، 2 شعب حي مربوط، 3 أرض معلّمة بأسعارها، 4 كاميرا تظبط نفسها، 5 تنقل ذكي) وبعدها عنصر تجميع (6) وعنصر مراجعة واختبار ذاتي (7) بيجبر Gemini يقرا ويحلل ويختبر كل عنصر ويبلّغ بحالته بصدق.
- مفيش فيه إعادة بناء لأي حاجة الاختبار أثبت إنها شغالة — كده التوكن بيتصرف على الناقص بس.
- الشعب الحي بقى عنصر لوحده برقمه (2) لأن الكلاس بتاعه مكتوب أصلاً وناقصه الربط والاستكمال — مش إعادة كتابة من الصفر.
