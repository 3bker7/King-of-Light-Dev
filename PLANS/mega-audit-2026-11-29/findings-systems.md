# Mega-Audit 2026-11-29 — Workstream 4: Systems, Visibility & Visual-Critic Evidence + Character-Depth Measurement

Repo: `~/workspace/king-of-light-review/repo` @ `f5c90f1` (verified `git rev-parse HEAD` = f5c90f1cac09ca09d0e4aca0dc7a88f2be9a0381). Read-only audit; no source modified. Every claim below carries a file:line citation or a counted measurement.

---

## PART A — VISIBILITY CLASSIFICATION

Classes: **VISIBLE-IN-WORLD** = a body/object in the 3D scene changes · **PANEL-ONLY** = state shown only in a UI panel · **INVISIBLE** = computed (or promised) but never surfaced anywhere.

| # | System | Class | Evidence |
|---|--------|-------|----------|
| 1 | Clock / prayer | **VISIBLE-IN-WORLD** | Sky/sun/moon/lamps driven by clock (`src/world3d/skyCycle.ts:85` `evaluateSkyState`; applied `src/world3d/WorldEngine.ts:934-994`); citizens physically walk to mosque, pray, return (`src/world3d/peopleAgents.ts:1539-1665` prayer flow, `:3227-3233` prayer destination texts). Plus panel: `src/components/PrayerBanner.tsx` (50 lines), TopBar clock `src/components/TopBar.tsx:143-178`. |
| 2 | Gold audit / ledger | **PANEL-ONLY** | Ledger computed in `src/game/goldLedger.ts:69-190` (`appendGoldLedgerEntry`, `totalWorldGold`); displayed only as text rows: last-8 ledger rows `src/components/Inspector.tsx:1061,1713`, month summary `src/components/AdvisorOverlay.tsx:174`. Grep for ledger in `src/world3d/` = **1 incidental hit, no visual**. No coin, vault, or treasury object changes in the scene. |
| 3 | Mortality / eternal record | **VISIBLE-IN-WORLD** (body/grave) — record text PANEL-ONLY | Dead agents are removed and graves appear (see #10). The record itself is read only in panels: `src/components/PalaceOfficesOverlay.tsx:693-698,1456` (eternal-record list, capped display rows), family resolution `src/components/CitizenCard.tsx:152`. |
| 4 | Personality / memory | **PANEL-ONLY** | Traits/memories/opinion computed `src/game/personality.ts:107-529`; displayed only in CitizenCard personality block `src/components/CitizenCard.tsx:362-430`. World grep: `personality` in `src/world3d/` = **1 hit**, `memory` = **0 hits**. No body, face, gait, or colour changes with any trait. |
| 5 | Needs (food/leisure) | **PANEL-ONLY** | Scores computed `src/game/needs.ts`; surfaced as one text line in CitizenCard `src/components/CitizenCard.tsx:432-443` (`formatCitizenCardNeeds`). No hunger/thirst/satisfaction change on any body: grep `need\|hunger\|food` in `src/world3d/peopleAgents.ts` returns only an unrelated exit-flag (`:1331`) and a synthetic-citizen stub (`:1471`). Indirect effect only: needs bend production pace (Part C.1) and leisure venue choice — the *need itself* is never seen. |
| 6 | Production chains 1+2 (food + clothing) | **VISIBLE-IN-WORLD** | Transport sacks/crates walk the real street route per job (`src/world3d/transportVisuals.ts:8-17` header contract, `:123-168` sync/update); chain buildings, per-building stores and progress mirror onto the world's ground progress ring (`src/game/chains.ts:1171-1176`). YES to sore spot (5): sacks are visible, colour-coded per resource (`transportVisuals.ts:19-28`), 2nd sack at amount ≥4 (`:140-146`). |
| 7 | Clothing / wardrobe | **VISIBLE-IN-WORLD** (partial) | Owned outfit colour is rendered on the body via `getCitizenRenderWardrobe` (`src/world3d/peopleAgents.ts:922-948` `wardrobeRobeMaterial`). **Exclusions coded at `:933-942`: police, child, farmer, fisher, miner, woodcutter, miller, baker always return `null`** — i.e. 8 of 13 roles never show their wardrobe. Also suppressed entirely while the complete Pharaonic package is active (`:1015-1019`). CitizenCard wardrobe text: `CitizenCard.tsx:445-475`. |
| 8 | Classes (wealth classes) | **PANEL-ONLY** | Derived class `src/game/classes.ts` (785 lines) shown only as label + reasons text in CitizenCard (`CitizenCard.tsx:477-515`, `explainClassAr`). World grep for `wealthClass` in `src/world3d/` = **0 hits**. The body does NOT wear its class: what the body wears is wardrobe tier (band at purchase time, `src/game/types.ts:392-400`), not current class — a citizen who falls from rich to working keeps wearing the fine outfit he bought when rich. Sore spot (3) answer: **class = text only**. |
| 9 | Family | **PANEL-ONLY** | Links computed `src/game/family.ts` (`getFamilyView`); displayed only as a name list in CitizenCard (`CitizenCard.tsx:640-710`). In the world, family members are independent agents: no co-walking, no grouping, no shared marker — grep in `peopleAgents.ts` shows `spouseId: null` hardcoded in its synthetic-citizen stub (`:1450`) and no spouse/family routing anywhere. Children exist as bodies (role `child`) but nothing in the scene says whose they are. |
| 10 | Inheritance / cemetery | **VISIBLE-IN-WORLD** (cemetery) — estate PANEL-ONLY | Every assigned grave renders a mound + headstone from the real `GraveRecord` (`src/world3d/cemeteryVisuals.ts:15-79`; stone 0.55×0.85, mound 0.7×1.7 at `:22-23`); kin physically visit graves (destination text `peopleAgents.ts:275` cemetery in THEME_GOING_TEXT, `:310` arrived text). Sore spot (4) answer: the *grave* is the only world manifestation of inheritance — the estate itself (gold shares, plots, outfits, `src/game/inheritance.ts`, 1240 lines) appears only as CitizenCard text (`CitizenCard.tsx:571-625`) and office panels. No procession, no transfer moment, no house/plot change is staged in the world at settlement. |
| 11 | Health / disease | **PANEL-ONLY** | 7-disease model computed `src/game/health.ts` (1253 lines); displayed in CitizenCard health block (`CitizenCard.tsx:518-565`) and clinic panel view (`health.ts:551+` `getClinicPanelView`, used by Inspector). **Sore spot (1) CONFIRMED: sick citizens' bodies are NOT sent home or to a clinic.** `grep -c illness src/world3d/peopleAgents.ts` = **0**; exhaustive grep for `illness\|sick\|fell_ill` across `src/world3d/`, `WorldCanvas.tsx`, `App.tsx` = **0 hits**. The only clinic routing in peopleAgents is the clinic *worker's* job texts (`:271,310`). A stage-3 critical patient walks to work exactly like a healthy citizen; only his production pace silently drops (`health.ts:511-520` `sickWorkFactor`). |
| 12 | Taxes | **PANEL-ONLY** | Policy + mood delta `src/game/taxPolicy.ts:97-134`; shown in Inspector tax preview (`Inspector.tsx:1053,1463-1472`) and AdvisorOverlay (`:178,349-359`). World grep `tax` in `src/world3d/` = **0 hits**. No tax collector, no coin movement, no reaction on any body. |
| 13 | Bank | **PANEL-ONLY** | Loans/deposits computed `src/game/bank.ts` (717 lines); UI is `src/components/BankOverlay.tsx` (474 lines). There is no bank building theme (`grep "'bank'" src/game/types.ts` finds only the cube-owner literal `'bank'` at `:1` and an office-fax kind at `:541`). A "bank pennant" group exists in WorldEngine for bank-owned *land* (`WorldEngine.ts:841` scene list), but banking activity itself — a loan granted, interest paid — changes nothing in the scene. |
| 14 | Bourse | **PANEL-ONLY** | `src/components/BoursePanel.tsx` (285 lines) + ticker text (`src/components/Ticker.tsx`). World grep `bourse` in `src/world3d/` = **0 hits**. Full mechanics in Part D. |
| 15 | Provinces | **VISIBLE-IN-WORLD** | Dressing plan, house banners, centre flags, roads computed in `src/world3d/provinceVisuals.ts:59-237` (`computeProvinceDressingPlan`, `computeProvinceRoads`, `getCubePennantColor`) and rendered by WorldEngine (province dressing/highlight groups in scene list, `WorldEngine.ts:840-855`). Plus `ProvincePanel.tsx`. |
| 16 | Advisor | **PANEL-ONLY** | `src/game/advisor.ts` (718 lines) → `src/components/AdvisorOverlay.tsx` (640 lines). World grep `advisor` in `src/world3d/` = **0 hits**. The advisor has no body, no office scene presence; he is a modal. |
| 17 | Decrees | **PANEL-ONLY** | `src/game/decrees.ts` (163 lines); listed only as a tab inside AdvisorOverlay (`AdvisorOverlay.tsx:35,194,572-579`) and a count in Inspector (`:1360`). World manifestation: none found. |
| 18 | Visas / arrivals | **VISIBLE-IN-WORLD** (arrivals) — visas PANEL-ONLY | Arrival camp is built in the scene when residents exist: tents + camp flame + point light (`src/world3d/WorldEngine.ts:1212-1241+` `syncArrivalCampVisuals`, camp group `:468,841`). Visa grants themselves are office-panel only (`PalaceOfficesOverlay.tsx`, `src/game/visas.ts`). |
| 19 | Housing | **VISIBLE-IN-WORLD** | Houses are bodies in the scene; citizens route to their own home's doorstep, enter and disappear (`peopleAgents.ts:1509-1521` `routeAgentHome`, `:3303-3307` ENTERING_HOME→AT_HOME), sleep invisibly indoors (`:1883-1888`). Housing *queue/requests* are panel-only (PalaceOfficesOverlay), but housed-vs-homeless is world-readable (a citizen has a home spot or the fallback, `:2361-2362`). |
| 20 | Marriage | **PANEL-ONLY** | Computed `src/game/marriageOffice.ts` (339 lines); surfaced in CitizenCard family block (spouse line), AwayReport and PalaceOfficesOverlay (component grep). No wedding, no world event, no behavioural change visible in the scene: spouses do not walk together, greet, or move house on screen as an event. |
| 21 | Police | **VISIBLE-IN-WORLD** | Dedicated uniform body: navy uniform + cap + visor (`peopleAgents.ts:663-667` cap geometry, `:810-811` materials, `:1095-1099` assembly), patrol lantern tool (`:1203-1205`), patrol routing and palace guard posting (`:1966,2401-2406` — 1–2 officers by population), Pharaonic variant recolours the uniform to lapis (`:2158`). Police *records* are panel-only (PalaceOfficesOverlay). |
| 22 | Private jobs / land | **VISIBLE-IN-WORLD** (land) | Citizen-owned plots carry a floating private pennant sprite in the scene (`WorldEngine.ts:1879-1900`, group `:470,842`, signature from `privateOwnerId` `:1144-1147`); citizens work at private plots via the normal agent system. The job/land *paperwork* (applications, denials) is Inspector/Palace-panel only, and `privateJobs`/`privateLand` have **0 component files of their own** (grep across `src/components/` = no dedicated panel). |
| 23 | Theme packages / skins | **VISIBLE-IN-WORLD** | Package reskins buildings (Pharaonic variants `buildings.ts:1226-1992`), ground vertex tints (`WorldEngine.ts:2062-2075`), and citizen outfits (`peopleAgents.ts:2110+` `setPharaonicOutfits`). Selection/ownership UI is panel (`WorldCanvas.tsx`, Inspector). This is the most thoroughly world-visible "system" in the game. |
| 24 | Minister | **INVISIBLE — DOES NOT EXIST** | `grep -rn -i "minister\|وزير" src/` = **0 hits in the entire codebase** (game, components, world3d, net). The owner's corrected minister design (autonomous AI stabiliser) has no compute site, no panel, and no body. There is nothing to classify beyond absence. |

### Counts

- **VISIBLE-IN-WORLD: 11 / 24** — clock/prayer, mortality (grave/body), production chains, wardrobe (partial), inheritance/cemetery (grave only), provinces, visas/arrivals (camp only), housing, police, private land, theme packages.
- **PANEL-ONLY: 12 / 24** — gold ledger, personality/memory, needs, classes, family, health/disease, taxes, bank, bourse, advisor, decrees, marriage.
- **INVISIBLE: 1 / 24** — minister (non-existent, not merely hidden).

Pattern: everything about *what a citizen is inside* (personality, needs, class, health, family, marriage) is text in one card; everything about *places and things* (provinces, skins, camps, graves, sacks, pennants) is in the world. The inner life of the citizen — the owner's stated #1 concern — is exactly the half that never reaches the scene.

### Sore-spot verdicts (explicit)

1. **Sick bodies not sent home/clinic — CONFIRMED.** `peopleAgents.ts` contains zero references to illness (count above). Prompt 12's admission is still true at f5c90f1.
2. **Mood — PARTIALLY surfaced, panel-only, two disconnected displays.** Mood is computed purely from memories (`src/game/decisions.ts:108-121` `computeCitizenMood`). In CitizenCard it appears twice: as the header mood label/icon fed from the *agent snapshot* (`CitizenCard.tsx:53-54,299-310,357-358`) and as `مزاجه: {moodBandAr}` inside the why-line block (`CitizenCard.tsx:613`). In the world: **nothing** — no posture, colour, speed, or speech change; the only behavioural traces are invisible monthly ones (mourning skips leisure `src/game/spending.ts:655-657`; opinion pull ±4 `monthlyProcessor.ts:1150-1162`). A mourning citizen and a celebrating citizen are pixel-identical.
3. **Class — text only** (see #8). Wardrobe shows *purchase-time band*, not current class.
4. **Inheritance — grave only** (see #10). The transfer itself has no world moment.
5. **Chain transport sacks — YES, visible** (see #6). This is the model the other systems fail to follow.

---

## PART B — VISUAL CRITIC EVIDENCE (construction only — no render was performed)

### B.1 Citizen vs house scale — measured from geometry code

Citizen (adult), `src/world3d/peopleAgents.ts`:
- Head sphere: centre y=1.12, radius 0.21 → top **1.33** (`:614-615`); turban top 1.26+0.07=**1.33** (`:617-618`); straw-hat top 1.32+0.07=**1.39** (`:623-624`) — the tallest pre-scale point.
- All geometry is then scaled ×1.6: `ADULT_MESH_SCALE = 1.6` (`:56`), applied at `:978-980`. **Adult total height = 1.33×1.6 ≈ 2.13 units (2.22 with straw hat).** Child = ×0.6 on top (`CHILD_RELATIVE_SCALE`, `:57`) ≈ 1.28 units.

House (base), `src/world3d/buildings.ts:1993-2044`:
- Walls: BoxGeometry height 2.2 centred y=1.38 → top **2.48** (`:2006-2009`).
- Prism roof: base y=2.46, height 1.48 → **apex 3.94** (`:2011-2014`, prism fn `:181-197`).
- Chimney top: 3.3+0.45 = **3.75**.

**Ratio: citizen : house(apex) = 2.13 : 3.94 ≈ 1 : 1.85** — close to the ≈1:2 standing target against the full silhouette. **But citizen : wall/eaves height = 2.13 : 2.48 ≈ 1 : 1.16**, and the **door is 1.12 high, top at y=1.40** (`buildings.ts:2023-2027`) — i.e. **the door reaches only 66% of an adult citizen's height (1.40 / 2.13)**. Citizens enter only via a coded shrink-to-5% door animation (`peopleAgents.ts:58` `ENTER_DOOR_DURATION`, `:1395-1407` scale 1→0.05). The Pharaonic house is worse: total height ≈2.71 (pergola shade y=2.68, `buildings.ts:1260-1264`) → ratio 2.13:2.71 ≈ **1:1.27**, same 1.12-high door (`:1276-1280`). From construction, the "citizens too big for their houses" complaint has a precise address: it is the door and eaves, not the roof apex.

### B.2 Palace vs house — triangle estimate

Counted `new THREE.Mesh` creations per builder function (script count over `buildings.ts`):
- Base palace (`buildPalace`, `:743-1155`): **46 meshes**; Pharaonic palace (`:1579-1992`): **43 meshes**.
- Base house (`buildHouse`, `:1993-2044`): **6 meshes**; Pharaonic house (`:1226-1315`): **11 meshes**.

Triangle estimate (method: Box=12 tris; 10-segment Cylinder ≈40 tris incl. caps; 10-seg Cone ≈30; low-seg Sphere ≈100; prism Extrude ≈20-36): palace ≈ **900–1,400 triangles** (6 columns × 3 parts, 4 turrets × 3 parts, two hall tiers, portico, god-ray planes, banners) vs house ≈ **100 triangles** (4 boxes + prism + props). **Palace ≈ 10–13× the house's triangle budget.** The palace is genuinely built like a landmark; the house is a 6-mesh box assembly. (Estimate, not a GPU count — instancing/merging in the render path can shift the drawn total; the *construction* ratio is what is cited.)

### B.3 Materials / textures — textured, not flat

- `src/world3d/textures.ts` (986 lines) exports **24 procedural CanvasTexture factories** (`:26-986`: sand + sand-bump, plaster, wood planks, stone blocks, terracotta, thatch, marble, packed earth, rocky ground, water waves, awning, Pharaonic stripe, royal banner, royal plaza, light beam, sky, etc.).
- Building library (`buildings.ts:200-500` region): ~36 `MeshStandardMaterial`s, and **every one carries a `map:`** (counted: 36 materials / 36 map mentions) — plaster/stone/marble/wood/thatch textures tinted per material. There is no flat-colour building material in the library.
- Citizens are the opposite: `peopleAgents.ts` contains **72 MeshStandardMaterial creations with exactly 1 `map:` mention** — citizen bodies are flat colour + roughness/metalness variation only (skin/robe/hat palettes `:761-836`). Buildings are textured; people are not. That asymmetry is a construction fact, not an impression.

### B.4 Lighting rig

- ACES: `renderer.toneMapping = THREE.ACESFilmicToneMapping`, exposure 1.12 (`WorldEngine.ts:581-582`), exposure then driven per-frame by sky cycle (`:950`).
- Shadows: `PCFSoftShadowMap`, enabled unless software GL (`:586-587`); sun shadow camera near 15 / far 260 (`:659-660`).
- PMREM / environment: `PMREMGenerator` + `RoomEnvironment` → `scene.environment` (`:2,643-645`); `environmentIntensity` sky-driven (`:951`).
- Sky dome: custom ShaderMaterial gradient dome, horizon colour = fog colour for a seamless melt (`:601-640,958-968`); 600-star Points field (`:349`), moon sprite, fog 148–295 (`:598`).
- Sun/moon: DirectionalLight + HemisphereLight repositioned/recoloured continuously from `evaluateSkyState` (`:905-951`).
- God rays: NOT a post-process — a palace-only prop rig: 6 crossed additive beam plane pairs + glow halo hanging from the palace finial at T+7.0 (`buildings.ts:1000-1058`), rotated slowly and opacity-driven by the golden-hour factor, max beam opacity 0.5 (`WorldEngine.ts:2973-2985`). No other building has one.
- Night windows: `warmWindow` material (emissive 0xe8a430, intensity 0.72, `buildings.ts:387-390`) is used by ordinary buildings statically; only the **palace's** cloned window material is registered in `nightGlowMaterials` and animated at night (0.3 + lampGlow×1.7, `WorldEngine.ts:2966-2972`; registration `buildings.ts:749-752,3830-3841`). Street lamps have their own glow system (`streetLamps.ts`, `WorldEngine.ts:980`).

### B.5 Terrain / grid safeguards

Continuous vertex-coloured terrain, no tile rendering: vertex colours blend owned/wilderness/sea-bed/wet-sand by distance functions with the explicit code rule "no tile borders are ever drawn (Round 1 rule)" (`WorldEngine.ts:2055-2075`); hover feedback is an "organic feathered placement hover decal (never a square border)" (`:752`) and a feathered shimmer plane for selection (`:1831`); rocky texture patch documented "never a square grid!" (`textures.ts:532`). No `GridHelper` exists anywhere in `src/world3d/` (grep = 0). The no-visible-grid rule is enforced in code comments and in the colour-blend construction itself.

### B.6 Camera defaults

Orthographic camera (`WorldEngine.ts:419,649`: frustum ±50 initial, near 1 far 600) — isometric-style, matching the Stronghold framing decision. On load it frames **owned territory only**: `frameOwnedTerritory(..., immediate=true)` (`:856-858`), span ×1.35 clamped to max frustum 84, with the coded rule that land purchases never re-frame ("camera stays put on purchase", `:875-882`). Damped pan/zoom, pinch zoom, WASD/arrows, citizen-follow (`:2625,2712,2791-2836`).

### B.7 Citizen articulation & tools

- Articulation: separate hip pivots at y=0.58 with hanging leg geometry, shoulder pivots at (±0.27, 1.1) (`peopleAgents.ts:1132-1146`); walk swing counterphase legAmp 0.55 / armAmp 0.38 (`:1233-1234`); elder stoop rotation.x=0.14 (`:1093,1669`). Tools are parented into the arm pivot so they swing with the arm (`:1160-1178`).
- **Professions with a visible held tool: 7 of 13 roles** — farmer (hoe: handle+blade `:1181-1182`), miner (pickaxe `:1186-1187`), baker (tray + 2 loaves `:1191-1193`), shopkeeper (ledger book `:1197`), manager (scroll `:1201`), police (glowing lantern `:1205`), woodcutter (log `:1209`). Fisher has a body-attached rod (`:659-661` geometry) + raised-arm pose (`:1213`) — count him as equipped but not arm-tool. **No tool for: miller, woman, man, child, elder** (elder has a cane, `:655-656,1217` — an aid, not a profession tool; miller gets a flour-dusted apron + grain basket as static kit, `:1056-1057`, but nothing held).

### B.8 Package coherence (Pharaonic)

The Pharaonic variants share one material language, all defined once in the library (`buildings.ts:414-470`): **sandstone** (stone-block texture, tint 0xe8d09a), **sandstoneDark** (0xc7a468), **lapis** (marble texture, 0x2c56a8), **turquoise** (0x2fa3a0), **goldAccent**, **pharaonicAwning** (stripe texture), **darkWood**, **thatch**. House (`:1226+`: sandstone walls, lapis trim band, gold lintel, sandstoneDark roof slab), mosque, shop, grand market and palace (`:1315-1992`) all draw from this same set; signature devices recur across buildings (sun disc = gold cylinder + lapis torus ring, `:1206-1224`; obelisks with gold pyramidions, `:1184-1204`). Ground skin and citizen outfits switch with the same package (`WorldEngine.ts:2062-2063`; `peopleAgents.ts:2110+`). Verdict from construction: **coherent** — one palette, one texture family, shared ornaments. The known cost: while the complete package is active, per-citizen wardrobe colours are suppressed (`peopleAgents.ts:1015-1019`) — package coherence is bought by erasing individual clothing identity.

### B.9 UI SaaS-feel evidence

- **TopBar: 341 lines** (`TopBar.tsx`), containing **8 buttons and 12 `title=` tooltips** (counted), and simultaneously displaying: gold, population, every warehouse resource count (mapped over resource keys `:104-135`), day + live clock readout + day-progress (`:143-178`), satisfaction, reputation stars (`:213-216`), plus world/market/embassy/map/advisor/bourse/settings buttons (`:236-340`). It is a global KPI strip + app launcher — the single most dashboard-like element in the game, by count.
- **Overlay/panel components: 22 component files** in `src/components/`, of which **9 are full overlays/panels** (Advisor, Bank, Embassy, Market, PalaceOffices, SharedWorld, WorldMap, ProvincePanel, BoursePanel) plus the 2158-line `Inspector.tsx`, 717-line `CitizenCard.tsx`, `AwayReport`, `Modals`, `Objectives`, `BuildDock`.
- **Anchoring is mixed, not building-true:** the Inspector IS anchored to the selected cube/citizen (`Inspector.tsx:112,782,1953+` — palace selected → palace offices, cube selected → cube panel), and PalaceOfficesOverlay groups offices. But the TopBar buttons open the bourse, bank, advisor, market, embassies and world map **globally, from anywhere, regardless of what is built or selected** (`TopBar.tsx:236-340`) — the advisor is one click from the top bar even with no palace interaction, and the bourse opens without visiting a market building. The owner's "every feature lives in its natural building" rule is honoured by the Inspector path and violated by the TopBar path, in the same build.

### B.10 Visual-critic verdict

**Judgeable from construction (this audit settles these):** the door/eaves-vs-citizen scale defect is real and located (door top = 66% of adult height; Pharaonic house ratio 1:1.27 vs base house 1:1.85 at the apex); the palace is built to landmark weight (~10–13× house triangles, god-ray rig, animated night windows) while houses are 6-mesh assemblies; buildings are fully procedurally textured while citizens are flat-coloured; the lighting rig is complete on paper (ACES + PCFSoft shadows + PMREM environment + shader sky dome + continuous sun/moon/hemi cycle); the no-grid rule is structurally enforced; 7/13 roles carry a real tool; the Pharaonic package is one coherent material language; the TopBar is measurably a dashboard strip (8 buttons, a dozen simultaneous readouts).

**Needs the owner's eyes in preview (construction cannot settle these):** (1) whether 2.13-unit citizens *read* as too big in motion despite the near-1:2 apex ratio — perceived scale depends on camera frustum (×1.35 framing) and animation, not geometry alone; (2) whether flat-colour citizens against textured buildings read as "cartoonish" at play distance; (3) whether the god-ray crown reads as majestic or as a special effect pasted on; (4) night readability — lamp glow + warm windows + star field balance at 22:00–05:00; (5) terrain blend quality at owned/wilderness borders (vertex-colour melt vs visible patchiness); (6) whether the Pharaonic reskin feels like one civilisation or like the same boxes repainted; (7) walk-cycle believability (limb swing amplitudes are numbers here; stiffness is only visible in motion); (8) mobile readability of the TopBar's dozen readouts. No verdict on any of these is offered — they require the live preview.

---

## PART C — CHARACTER DEPTH MEASUREMENT

### C.1 SKILLS — ABSENT

- `grep -rn -i "skill\|مهارة\|مهارات" src/game src/components src/world3d` = **exactly 1 hit in the whole codebase**: a label string `'المهارة المهنية'` in `src/components/PalaceOfficesOverlay.tsx:103`. There is no per-citizen skill value, no practice counter, no growth.
- What exists instead: static `attrs` — `physical / professional / social / health / intelligence`, each a plain number (`src/game/types.ts:333-340` `CitizenAttrKey`/`CitizenAttrs`, carried on Citizen at `:415`). Nothing in the audit found these growing with practice; `professional` is a fixed attribute, not an earned skill.
- **What actually multiplies production today** (the complete list): pace per slot = `combinedPaceFactorForWorkers` (`src/game/health.ts:539-549`) = **livingFactor × healthFactor**, where livingFactor = mean of workers' food-history efficiency (`src/game/needs.ts:260-272` `livingFactorForWorkers`, from `needHistory7`) and healthFactor = mean of workers' `sickWorkFactor` (`health.ts:523-537`: 1 healthy, disease productivityFactor when sick, ≤0.2 at stage 3). This single factor is the only pace input in both engines: `src/game/production.ts:599-615` and `src/game/chains.ts:1181-1198`. Plus the prayer bonus pool adding bonus *units* (not pace) in production (`production.ts:580-597`). **Experience, tenure, and talent multiply nothing.** A citizen's first day and his 500th day at the mill produce at identical rates, given equal food and health.

### C.2 SPEECH / THINKING diversity

- The why-line (`explainCitizenDrive`, `src/game/decisions.ts:225-338`) can produce **7 base sentence structures**: one per drive factor — food, work-employed, work-jobless, prayer, leisure-with-venue, leisure-without-venue, family, rest-elder, rest-weak-health — strictly that is **6 factors → 8 surface templates** (work and leisure and rest each have 2 variants), plus **2 optional mood suffixes** (mourning `:324-325`, celebration `:326-327`) appended to any of them. Inputs that vary it: argmax over 6 weights computed from food score, employment + ambition trait, piety trait + mosque existence, sociability + preferred venue + mood/5, spouse/children count + recent family memory, age + `attrs.health` (`:228-285`). It is truthful (the cited factor is provably the argmax) but it is **one sentence, from 8 templates, forever** — the citizen's entire expressible inner life.
- Agent speech (destination text, `peopleAgents.ts`): THEME_GOING_TEXT has **36 entries** (one per theme, `:237-275`), THEME_ARRIVED_TEXT **36** (`:276-314`), plus 3-variant rotation only for to-work / working-fallback / to-home (`:315-385`, hash-selected per citizen+day `:329-347`). Everything a citizen can ever "say" is a destination or an activity label from these fixed tables. There is no speech about family, illness, class, money, opinion, or mood anywhere in the world layer.

### C.3 RPG PROFILE — CitizenCard inventory

CitizenCard (`src/components/CitizenCard.tsx`, 717 lines) shows today, in order: (1) name + role label (`:317-330`); (2) live destination text (`:339-347`); (3) daily schedule line (`:349-355`); (4) mood label + icon (`:357-359`); (5) personality traits + last memory + opinion of the king (`:362-430`); (6) needs line + preferred venue (`:432-458`); (7) wardrobe: tier, wear %, owned count (`:460-475`); (8) economic class + reasons (`:477-515`); (9) health: band, score/100, factors, illness + treatment lines (`:518-565`); (10) inheritance received + trust (`:571-625`, only if non-empty); (11) why-line + mood band (`:627-638`); (12) family: stage/age, household size, spouse/parents/children/household lists with click-through (`:640-710`); (13) follow toggle (`:702-716`).

**Missing from the owner's list:** skills (none exist — C.1), relationship circle/graph (no such UI anywhere — C.4), influence (does not exist — C.5), life book / full biography (only "last memory" — one memory of max 12 kept, `personality.ts:236` `MAX_CITIZEN_MEMORIES = 12`; no life timeline view for the living, and the dead get the thin record of C.6). Also absent from the card: wealth amount, wage, home address/plot, employer name (role label only), class *history* (exists in data, `types.ts:458-460` `classHistory`, never displayed on the card).

### C.4 RELATIONSHIP CIRCLE — family links only

- `src/game/personality.ts` contains **no friend/opinion-of-peer data**: its exports are traits (`:26-206`), memories (`:236-334`), and `opinionOfKing` — the citizen's opinion of **the king only** (`:368-458`). Citizen data model (`types.ts:402-470`) has exactly three relationship fields: `spouseId`, `parentIds`, `householdId`. There is no friend, rival, mentor, neighbour-opinion, or affinity value between two citizens anywhere in `src/game/` (grep for friend/relation in personality.ts = 0 data structures; family.ts resolves only kin + household).
- Displayed as a circle/graph: **nowhere.** The only relationship display is the linear family name list in CitizenCard (`:663-700`). No component renders a graph/circle (no such component exists among the 22 in `src/components/`).

### C.5 INFLUENCE + KINGDOM REPUTATION

- `grep -rn -i "influence\|تأثير\|نفوذ" src/` = **0 hits.** No per-citizen influence is computed, stored, or displayed. Zero.
- Kingdom reputation exists but is a single scalar, not an aggregation of citizens: `state.reputation` (`types.ts:973`), starting 50 (`constants.ts:57` `STARTING_REPUTATION`), computed in `src/game/people.ts:270-300` as a **drift of reputation toward aggregate satisfaction** (10% of the gap per evaluation, ×1.5 faster positive drift with a school; `constants.ts:98` `REPUTATION_DRIFT_FACTOR = 0.1`, `:69` school multiplier). It does not read any citizen's `opinionOfKing`, memories, class, or standing — a kingdom of furious notables and a kingdom of furious nobodies drift identically if satisfaction matches. There are **no reputation levels/ranks** in code — it is a 0–100 number with display bands only in the world-map colour function (`WorldMapOverlay.tsx:51-54`: ≥75 / ≥50 / ≥30 colours) and gates: village-join at ≥55 (`constants.ts:29`), visas require a neighbour at ≥60 and +15 over you (`visas.ts:18,91-116`). Displayed in TopBar as stars (`TopBar.tsx:75,213-216`), Inspector (`:1889-1909`), world map/shared-world panels. Per-citizen `opinionOfKing` (−100..+100, `personality.ts:368-392`) exists but **nothing aggregates citizens → reputation**; the two systems never touch.

### C.6 THE BOOK — eternal record vs "his book"

`DeceasedRecord` (`src/game/types.ts:593-620`) — the complete, counted field list (17 fields): citizenId, name, gender, birthMonth, deathMonth, ageAtDeath, cause (3-value enum: old_age/health/disease), lastJobThemeId, homeCubeId, spouseId, parentIds, childrenCount, monthsWorked, estateAmount, wasMarried, deathDetailAr (disease name, Prompt 12, optional), estateOutfits (Prompt 11, optional).

**What it does NOT carry:** no memories (the citizen's 12 memories die with the living object), no traits/personality, no opinionOfKing, no mood, no class or class history, no wealth trajectory, no needs/health history, no illness history beyond the death-cause string, no relationships beyond spouse/parents/children-count, no events timeline. Against the owner's "his book" expectation — a full life story the player can open and read — the eternal record is a **17-field death certificate / estate stub**, sufficient to settle inheritance and label a grave, and nothing more. The grave joins to it by citizenId alone (`types.ts:674-686` `GraveRecord`), so even at the cemetery the player can be shown at most these 17 fields.

---

## PART D — ACCOUNTANT EVIDENCE: BOURSE / MARKET MECHANICS

### D.1 How prices actually move

`rolloverBoursePrices` (`src/game/economy.ts:74-124`), once per day rollover, per traded resource:

```
raw = prev + (base − prev)×0.1  +  prev × (pressurePct + noisePct)      (economy.ts:93-97)
pressurePct = clamp(−netSold × 0.004, −0.06, +0.06)                     (economy.ts:95)
  where netSold = dailySold − dailyBought (today's trade volumes)       (economy.ts:94)
noisePct = uniform random in ±0.035 (level 1) or ±0.07 (level 2)        (economy.ts:84,96)
next = clamp(round(raw), floor(base×band.lo), ceil(base×band.hi))       (economy.ts:98-100)
```

So: 10%/day mean-reversion to the base price, a volume-pressure term capped at ±6%/day, and pure random noise of the same order as the pressure term (±3.5–7%). Sell price is a fixed derivative: `floor(buy × SELL_PRICE_RATIO)`, with a grand-market bonus (`economy.ts:27-32`); effective buy price gets a trade-office discount (`:21-25`). Inflation index = weighted basket of current/base ratios (`:47-64`).

### D.2 Volume, history, chart — what the player can see

- **Volume IS tracked, but only for today and only as engine input:** `dailyBought`/`dailySold` (`TradeVolumeMap`) are accumulated by `executeTrade` (`economy.ts:187,235` increments) and consumed by the rollover. They are **not displayed** in BoursePanel (no volume figure anywhere in its 285 lines).
- **Price history: NONE.** State keeps exactly two price maps: `prices` and `previousPrices` (one day back) (`types.ts:980`; rollover `:80`). No history array exists anywhere — grep for `priceHistory` / price-history / chart / sparkline / trend in `src/` = **0 data structures** (only icon imports named TrendingUp). Yesterday is the deepest past the game remembers.
- **What BoursePanel shows per resource** (`BoursePanel.tsx:112-135`): current stock, buy price, sell price, and **one-day % change vs previousPrices** with an up/down/flat arrow. No chart, no trend, no multi-day direction, no volume, no advice. The player is asked to trade a mean-reverting random walk while being shown only today's step.

### D.3 PRICE-ADVICE RULE — PROPOSAL (grounded in the mechanics above, not present in game)

> **Proposal — implementable with two small state additions (a ring buffer of the last N=7 daily prices per resource, and the existing dailyBought/dailySold already computed at `economy.ts:94`).**
>
> Inputs per resource, at each daily rollover: `Δ7 = (price_today − price_7d_ago) / price_7d_ago`; stock trend `ΔS = warehouse_today − warehouse_7d_ago` (both already knowable: warehouse is in state; only the 7-day snapshots need storing); and distance from base `D = price_today / BASE_BUY_PRICES[resource]` (the mean-reversion anchor the engine itself uses, `economy.ts:93`).
>
> - **ADVISE RAISE / HOLD-OFF BUYING (accumulate, don't sell cheap):** if `D ≤ 0.90` (price ≥10% below base — the engine's own 10%/day reversion makes a rise the mechanical expectation) **and** `ΔS ≥ 0` (stock not draining) → "السعر تحت قيمته الأساسية — اشترِ/خزّن، ولا تبع الآن".
> - **ADVISE LOWER / SELL INTO STRENGTH:** if `D ≥ 1.10` **and** `Δ7 > +5%` **and** `ΔS > 0` (stock building while price is above anchor) → "السعر فوق الأساس والمخزون يتراكم — بِع الآن قبل أن يعود السعر للأساس".
> - **ADVISE URGENT SELL / STOP BUYING:** if `ΔS` rises for 3 consecutive rollovers while `Δ7 < 0` (accumulating stock in a falling market — the pressure term at `economy.ts:95` means your own selling will push it further, so sell gradually in the panel's existing batch sizes, never 'max').
> - **HOLD:** otherwise (|D−1| < 0.10 and |Δ7| ≤ 5%) → "لا حركة — السعر قرب الأساس والضجيج (±3.5–7%/يوم) أكبر من أي إشارة".
>
> Honesty note the advisor must print with any advice: because noise (±7% at level 2) is capped at the same magnitude as the maximum real pressure signal (±6%), **no rule can beat the noise on a 1-day horizon** — the rule above works only because it keys on the one deterministic force in the formula, mean-reversion to base (`economy.ts:93`), over a 7-day window. Any advice feature claiming more precision than that would be lying to the merchant in exactly the way this game's truthfulness rules forbid.

---

*End of Workstream 4 findings. All counts were taken by grep/script over the tree at f5c90f1; no rendering was performed and no source was modified.*
