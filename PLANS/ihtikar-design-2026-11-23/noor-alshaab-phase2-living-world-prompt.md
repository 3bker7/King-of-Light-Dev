# برومبت المرحلة 2 — «نور الشعب»: الواقعية والشعب الحي وقصر الحاكم

**إزاي تستخدمه:** الصقه في نفس مشروع AI Studio (King-of-Light) بعد تطبيق الإصلاح البصري. البرومبت متقسم حزم شغل مرقمة بترتيب أولوية، وفيه قائمة ممنوعات وقائمة قبول. ملحوظة صدق من بيرو: «واقعية سترونج هولد» في متصفح معناها خامات مرسومة وإضاءة سينمائية وضل تقيل ودرجات ألوان أرضية — مش فوتورياليزم ألعاب AAA، والبرومبت بيستهدف أقصى درجة ممكنة هنا من غير ما يكسر الأداء.

---

```
PHASE 2 — Noor Al-Shaab: Realism, the Palace, Living People, Categorized Building.
This is an upgrade to the existing game (after the visual overhaul). Implement the work packages IN ORDER (WP1 -> WP6). Do not silently drop a package; if you must simplify inside a package, simplify its decoration, never its rules. All existing logic, numbers, saves (key "noor-alshaab-save-v1") and the Arabic RTL HUD stay valid; extend the save with a version field and migrate old saves by filling defaults.

GLOBAL HARD RULES (still in force, plus new ones):
- No visible grid/tile borders ever. No combat, weapons, armies, or anything war-related in content or naming. No emoji in UI (Lucide icons only). No dark dashboard look in the HUD.
- Panels, drawers, modals and accordions open ONLY on explicit user clicks. State changes (ticks, production, day rollover, objectives) must NEVER open, close, or switch any panel. (This fixes a reported bug: menus opening by themselves.)
- Performance is a rule, not a wish: visible people agents are capped (WP5), geometries/materials are shared, no per-frame allocations in the render loop, movement uses delta time. Target smooth 60fps on a mid-range phone.

====================================================================
WP1 — REALISM PASS (the world must stop looking like a flat cartoon)
====================================================================
The current 3D world uses flat untextured colors and weak light. Replace with textured, lit, grounded visuals:
- TEXTURES: generate canvas textures (512px) and use them as material maps: sand (already), plaster wall (warm off-white with subtle stains and cracks), wood planks (for doors, fences, stalls, awnings frames), stone blocks (wells, palace, mosque base), terracotta roof tiles (rows pattern), thatch (farm storage), marble-ish white stone (mosque/palace accents). Slight roughness variation via the same canvas as roughnessMap where cheap. Flat color materials are FORBIDDEN for buildings from now on.
- LIGHTING: renderer.toneMapping = ACESFilmicToneMapping, exposure 1.15. Sun DirectionalLight #FFDFB0 intensity 2.2, PCFSoft shadows, shadow camera fitted to the island. HemisphereLight sky #CFE8EF ground #C8A15C, 0.55. Add a very subtle warm fog. Add fake ambient occlusion: a soft dark radial-gradient disc texture under every building and person (blob shadows) in addition to real shadows.
- PALETTE SHIFT (world only, HUD unchanged): earthy, slightly desaturated, sun-baked: sand #DCC084, wood browns, stone greys, deep greens. Avoid bright candy colors in the 3D world.
- GROUNDING: every building sits on a dirt foundation patch (rounded shape, blended alpha edges, packed-earth texture) so structures look planted in the land, not floating on it. Add small props around buildings where cheap: barrels, crates, sacks, fences, a cart near shops, laundry line near houses (static, shared geometry).
- ATMOSPHERE: floating dust motes (one Points system, ~200 particles, slow drift) in sunlight; soft vignette via CSS radial overlay on the canvas container (very subtle).
- Water stays as WP-overhaul defined, but add: gentle shore foam animation (opacity oscillation) and sun glints (a moving specular highlight via the wave texture offset).

====================================================================
WP2 — LAND PURCHASE CLARITY + CAMERA THAT FITS THE KINGDOM
====================================================================
- Show ONLY what can be bought: neutral cells orthogonally adjacent to owned land get a soft golden shimmer outline ON THE GROUND (a flat ribbon following the cell area's rounded outline, pulsing opacity 0.25-0.5) plus a small floating price tag (canvas sprite: gold coin icon drawn + price number) above the cell. Non-adjacent wilderness gets NO markers, NO prices, nothing.
- Price is distance-based (see WP3 palace): the tag shows the exact computed price for that cell.
- Clicking a shimmering cell buys it (if gold suffices): tint/boundary updates, a new palace-centered camera refit triggers.
- CAMERA AUTO-FIT: on game load and after every land purchase, smoothly animate (0.9s ease) the camera target and zoom so the owned territory's bounding box fits the view with a comfortable margin of wilderness around it. Never auto-move the camera at any other time. The kingdom view grows with the kingdom.

====================================================================
WP3 — THE RULER'S PALACE (قصر الحاكم) + DISTANCE PRICING + FREE DEFECTION LAND
====================================================================
- The Palace is a unique, pre-built, non-demolishable landmark placed automatically at the CENTER cell of the player's starting 3x3 territory at new game (for existing saves: place it on the owned cell nearest the territory centroid that holds no theme; if all are occupied, replace nothing — place it on the centroid cell and refund any theme there at full cost). It is the visual heart of the kingdom: larger footprint (the full cell, grander scale ~1.6x a house), white stone + gold dome + banners, small courtyard, guards (see WP5 police role patrol from here).
- The Palace is the distance origin: buying a neutral cell costs base 30 gold x (1 + 0.15 x manhattanDistance(cell, palaceCell)), rounded to the nearest 5. The price tag (WP2) shows this exact price. Adjacent-to-palace land is cheapest; the frontier is expensive — expansion is an economic decision.
- FREE LAND BY LOYALTY (villages): some neutral cells (seeded, ~6 on the map, marked on the ground by a tiny independent village: 2-3 small grey-brown houses, no color banner) are INDEPENDENT VILLAGES with their own few people. A village joins the player AUTOMATICALLY AND FREE when ALL hold: (a) it is orthogonally adjacent to owned land, (b) player Reputation >= 55, (c) it has stayed adjacent while (b) held for 2 full game days. On joining: its cells become owned (village houses become normal Houses), a celebration toast + camera pulse to the village, ticker news "انضمت قرية ... إلى مملكتك طوعاً". This is the peaceful-expansion engine; full rival defection arrives in a later phase — do not add rival rulers now.
- Palace in the inspector: selecting it shows kingdom stats (territory size, population, reputation, villages joined).

====================================================================
WP4 — CATEGORIZED BUILD MENU + EXPANDED CATALOG + NEW RESOURCES
====================================================================
Replace the flat build dock list with CATEGORY accordions (one open at a time, user-controlled only). Categories, in this order, each with its own Lucide icon and parchment sub-panel:

CATEGORY A — الغذاء والزراعة (Food & Farming), icon Wheat:
  - مزرعة قمح (Wheat Farm): 1 cell, 30g, cycle 90s, +3 Wheat, consumes 1 Water/cycle, 2 workers. [Wheat is a NEW resource; in warehouse it counts as food.]
  - مزرعة خضروات (Vegetable Farm): the existing Farm, renamed: +3 Crops, same numbers as before.
  - بستان فواكه (Orchard): 1 cell, 55g, cycle 150s, +3 Fruit (new resource, food + counts as variety), 2 workers.
  - مرعى (Pasture): as before (+2 Meat, consumes 1 Crops).
  - بحر صيد (Sea): as before.
  - بئر ماء (Well): as before.
  - مخبز (Bakery): half cell, 70g, cycle 60s, consumes 2 Wheat -> +2 Bread (Bread already in data; best food: counts double toward food variety), 1 worker.
  - مطعم (Restaurant): half cell, 120g, cycle 120s, consumes 1 Bread + 1 Meat -> +14 gold and +Entertainment aura (counts as a food-service for WP5 routines), 2 workers.
  - مقهى (Café): half cell, 90g, cycle 120s, consumes 1 Water -> +6 gold + Entertainment aura (smaller than Restaurant), 1 worker.

CATEGORY B — المناجم والموارد (Mines & Raw Wealth), icon Pickaxe:
  - غابة أخشاب (Forest): as before (+2 Wood).
  - محجر حجر (Quarry): 1 cell, 50g, cycle 100s, +2 Stone (new resource, building material), 2 workers.
  - منجم حديد (Iron Mine): 1 cell, 110g, cycle 140s, +2 Iron (new resource), 3 workers. Buildable only on cells marked rocky (see note below).
  - منجم نحاس (Copper Mine): 1 cell, 130g, cycle 150s, +2 Copper (new), 3 workers. Rocky cells only.
  - منجم ذهب (Gold Mine): 1 cell, 220g, cycle 200s, +1 GoldOre (new; auto-sold at bourse as luxury or stored), 3 workers. Rocky cells only, rarer.
  - منجم أحجار كريمة (Gem Mine): 1 cell, 300g, cycle 260s, +1 Gem (new luxury), 2 workers. Rocky cells only, rarest.
  - بئر بترول (Oil Well): as previously specced in data (Oil), 1 cell, 180g, cycle 180s, +2 Oil, 2 workers.
  NOTE on rocky cells: at world generation, mark ~14 neutral/owned cells as ROCKY (subtle grey stony ground texture patch + small rocks). Mines (Iron/Copper/GoldOre/Gem) can be placed ONLY on rocky cells; the build card explains this and the smart-navigation (WP6) can fly to the nearest owned rocky cell. Rocky marking is visual texture only, NOT a grid overlay.

CATEGORY C — البناء والصناعة (Building & Industry), icon Hammer:
  - بيت (House): as before.
  - مخزن (Warehouse building): 1 cell, 80g — increases nothing numerically this phase except +storage pride; instead give it a real job: shops and restaurants within 2 cells get +25% gold output (logistics). 1 worker.
  - ورشة (Workshop): 1 cell, 160g, cycle 150s, consumes 1 Iron + 1 Wood -> +2 Tools (new resource, sells high at bourse), 3 workers.
  - صائغ مجوهرات (Jeweler): half cell, 200g, cycle 240s, consumes 1 GoldOre + 1 Gem -> +1 Jewelry (new top luxury, sells highest), 1 worker.

CATEGORY D — الاستثمار والتجارة (Investment & Trade), icon Store:
  - محل تجاري (Shop): as before.
  - سوق المدينة (Grand Market): 1 cell, 260g — aura: all Shops within 3 cells +50% gold conversion; sells surplus automatically at +10% prices for goods sold from this cell's UI... simplify: passive +10% sell prices kingdom-wide while built. 3 workers.
  - مكتب تجارة (Trade Office): half cell, 150g — Bourse buy prices -5% (negotiation), 1 worker.

CATEGORY E — الرفاهية والمجتمع (Welfare & Community), icon Heart:
  - مسجد (Mosque): 1 cell, 250g — the strongest welfare building: +15 Entertainment-equivalent "contentment" aura kingdom-wide... implement as: +12 points added to the ENTERTAINMENT component of Satisfaction (capped 100), plus people visit it in routines (WP5). White stone, dome + minaret, gold crescent finial (drawn geometry). 0 workers (caretaker counted in routines only).
  - مسرح (Theater): 1 cell, 200g, +Entertainment aura strong (replaces the "Shop exists" entertainment chunk with a bigger one — see formula note), 2 workers.
  - حديقة عامة (Public Garden): half cell, 60g, +small contentment aura, people rest there in routines, palms + benches + fountain disc.
  - عيادة (Clinic): half cell, 140g — slows population decline: when population would drop at rollover, Clinic halves the loss (rounded down), 1 worker.
  - مدرسة (School): 1 cell, 180g — +Reputation gain speed x1.5 (learning kingdom), children visit in routines, 1 worker.

FORMULA UPDATES (exact): ENTERTAINMENT component = min(100, (Sea-adjacent-to-House ? 25 : 0) + (any Shop or Grand Market ? 15 : 0) + (any Theater ? 30 : 0) + (any Mosque ? 30 : 0) + (food variety >= 2 ? 15 : 0) + (any Café ? 10 : 0) + (any Restaurant ? 15 : 0)) — note components are capped so the total never exceeds 100; Satisfaction weights unchanged (0.45/0.20/0.20/0.15). FOOD now includes Wheat and Fruit and Bread in warehouse sums and in the "30 food" objective (Bread counts as 1 unit). New resources join the Bourse in Level 2 with base prices: Wheat 5, Fruit 8, Stone 7, Iron 14, Copper 18, GoldOre 60, Gem 120, Tools 40, Jewelry 220, Oil 25. Level gating: Category A basics (Wheat Farm, Vegetable Farm, Sea, Well) in Level 1 as before (Orchard/Bakery/Restaurant/Café unlock Level 2); Categories B, C (except House), D, E unlock in Level 2. The Palace exists from the start.
BUILD COSTS IN MATERIALS (real-world logic, Level 2+ only): from Level 2, some buildings also cost materials in addition to gold: Factory-tier: Workshop needs 4 Wood + 2 Stone; Grand Market 6 Wood + 4 Stone; Mosque 6 Stone + 2 Wood; Theater 4 Wood. Show material costs on the card; disable when lacking; smart-navigation (WP6) points to the producing building when a material is missing. Houses/Shops keep gold-only costs. NO building may require anything war-related — there are no weapons or military goods in this game, ever.
```

```
====================================================================
WP5 — THE LIVING PEOPLE (شعب عايش بجد — أهم حزمة في هذه المرحلة)
====================================================================
The kingdom must feel inhabited like Stronghold / Age of Empires: little people with jobs and routines, walking WITH PURPOSE between real places. Not random wanderers.

AGENTS:
- Visible agents = min(population, 36). If population > 36, each agent represents several people (code comment; UI never mentions it). Agents exist only on owned land.
- Each agent is a tiny low-poly figure built from shared geometry: body (tapered cylinder or box tunic), head (sphere, skin tones varied), simple two-leg walk (two small boxes swinging) + gentle body bob; arms optional small boxes. Role clothing is color + one accessory:
  * Farmer (عامل مزرعة): green-brown tunic + straw hat (flat cylinder brim + dome).
  * Fisher (صياد): blue tunic + rolled sleeves color band.
  * Miner (عامل منجم): grey-brown tunic + tan helmet (half sphere).
  * Woodcutter (حطّاب): brown tunic + axe prop (tiny box+stick) on shoulder.
  * Baker/Shopkeeper (خبّاز/بائع): white/cream tunic + apron plane.
  * Manager (مدير): deep navy tunic + white collar, walks faster, upright.
  * Man (رجل): varied earth-tone tunics.
  * Woman (ست): long dress (cone) in varied colors + headscarf (sphere cap) in matching/white.
  * Child (طفل): scale 0.6, bright colors, quicker steps, occasional playful hop.
  * Elder (عجوز): scale 0.95, grey/white clothes + cane (thin cylinder), slowest walk, slight stoop (body tilted 8 degrees).
  * Internal Police (شرطي داخلي): navy uniform + cap (cylinder + brim), patrols; symbol of order, carries NO weapon (a lantern at night... there is no night; a small notebook box). Police are internal order/ceremony only — this game has no military.
- Agents have Arabic names (first-name lists for men/women in strings.ts, ~30 each) and a role tied to an actual workplace when employed.

ROUTINES (state machine per agent; this is the soul of the package):
- States: AT_HOME -> TO_WORK -> WORKING -> TO_BREAK -> TO_HOME (loop), with role variants.
- Assignment: employed agents are bound to their actual staffed building (the same staffing system as production). A farmer walks to HIS farm and performs a work loop there (bend/hoe animation = body pitch oscillation at the crop rows; fisher casts at shoreline; miner swings at the mine entrance; shopkeeper stands behind the counter... simplify: role-appropriate idle/work animation AT the building for the work duration ~ one production cycle), then takes a break.
- Breaks: the agent chooses the nearest available leisure destination that EXISTS: Mosque (pray: stand/kneel briefly in courtyard), Restaurant (sit: agent pauses at its front with a "meal" pause), Café, Garden (stroll/sit), Market/Shop (browse). If none exists, break = stroll to the Palace courtyard and back.
- Unemployed adults: home -> stroll to Palace/market area -> mosque/garden if exist -> home.
- Children: home -> play loop around houses/garden (short random hops between nearby points) -> School if built (stand in its yard) -> home.
- Elders: home -> Mosque or Garden (sit long) -> home. Slow.
- Police: patrol loop: Palace -> random owned street points -> Palace, pausing briefly at each (order rounds). 2 police agents once population >= 20, else 1, drawn from population count.
- MOVEMENT: agents walk on dirt paths: when a building is placed, a path ribbon (packed-earth texture strip) is drawn from the Palace to that building (recompute simply: an L-shaped or straight ribbon on the ground, faded edges). Agents travel along path polylines: home -> palace hub -> destination (two legs) — this makes movement look organized like Stronghold's roads, while individual timing/offsets keep it organic. Speeds: child 2.6, adult 2.0, manager 2.3, elder 1.1, police 1.9 (world units/s), with per-agent +-15% variation and small lateral offsets so they do not march in single file.
- FOLLOW A CITIZEN: clicking an agent selects him: a DOM citizen card (bottom sheet / inspector section) shows: name, role in Arabic, current destination in words ("رايح يشتغل في مزرعته", "رايح يصلي في المسجد", "راجع بيته", "بيتمشى في الحديقة"), and a mood line from kingdom Satisfaction (سعيد / راضٍ / قلق / جائع) — and the camera gets a "تتبع" (follow) toggle that keeps him centered until toggled off or another selection is made. This traceability is a REQUIRED feature, not decoration.
- Agents NEVER block gameplay, never collide-simulate (soft overlap allowed), and despawn/respawn cleanly at houses when population changes.

====================================================================
WP6 — SMART NAVIGATION (التنقل الذكي — كل شيء مربوط ببعضه)
====================================================================
Rule: whenever the game tells the player to do something, ONE CLICK takes him to the exact place/tool to do it. No hunting.
- Objective items are buttons: clicking an incomplete objective flies the camera smoothly (0.8s) to the relevant context AND opens the right build category with the needed theme card highlighted (gold pulse) — e.g., "ابنِ بحراً" -> camera to owned shore... to an owned empty cell near existing sea/water if any, build dock opens Category A with Sea card pulsing and placement mode armed.
- Shortage/problem alerts are buttons: "المزرعة متوقفة: لا توجد مياه" -> click flies to THAT farm and selects it; the inspector's fix suggestion ("ابنِ بئراً" button) arms Well placement and flies to a free half-cell near the farm if one exists.
- Material-missing states: a build card lacking Iron shows "ينقصك حديد — ابنِ منجم حديد" as a clickable hint -> opens Category B with Iron Mine pulsing and flies to the nearest owned rocky cell (or explains none owned yet + flies to nearest purchasable rocky cell with its price tag pulsing).
- Inspector cross-links: a Farm's inspector links to its water source status; a House links to its residents' workplace category; the Palace panel links to villages near joining ("قرية قريبة من الانضمام: ينقصها يوم واحد").
- Toasts that reference a place (village joined, building paused) are clickable and fly there.
- Keyboard: Esc closes topmost panel/selection in a strict stack order; it never opens anything.

====================================================================
BUG FIXES REQUIRED IN THIS PASS
====================================================================
- Menus/panels opening by themselves: root-cause and fix — panels respond ONLY to explicit user events; game-state subscriptions must not trigger open/close. Add a code comment marking this invariant.
- Sluggish movement/camera: profile the tick/render split — game logic tick stays 1s, but agent movement and camera animation run on requestAnimationFrame with delta time (they must NOT be tied to the 1s tick). Cap pixelRatio at 1.75. Reuse all geometries/materials; agents share one geometry set per role part.
- Placement mode must not fight the inspector: entering placement mode closes the citizen card; selecting a citizen exits placement mode.

====================================================================
ACCEPTANCE CHECKLIST — VERIFY BEFORE FINISHING
====================================================================
[ ] The world reads as textured, sun-lit and grounded: no flat-color buildings, visible soft shadows + blob AO, dust in the air, ACES tone mapping on.
[ ] Only purchasable (adjacent) land shows shimmer + price tags with DISTANCE-BASED prices from the Palace; other wilderness shows nothing.
[ ] After buying land, the camera smoothly refits to my grown kingdom. On load it frames my territory.
[ ] The Palace stands at my territory's center with guards patrolling from it; its panel shows kingdom stats.
[ ] An adjacent village with Reputation >= 55 for 2 days joins FREE with celebration; its houses become mine.
[ ] Build menu is 5 categories (غذاء وزراعة / مناجم وموارد / بناء وصناعة / استثمار وتجارة / رفاهية ومسجد...) — exactly: Food & Farming, Mines & Resources, Building & Industry, Investment & Trade, Welfare & Community — one accordion open at a time, opened only by my clicks.
[ ] New resources flow: Wheat/Fruit/Stone/Iron/Copper/GoldOre/Gem/Tools/Jewelry/Oil appear in warehouse + Level 2 Bourse at the specified base prices; mines only on rocky cells; material costs enforced for Workshop/Market/Mosque/Theater in Level 2.
[ ] The Mosque visibly raises the Entertainment/Contentment component per the formula; restaurant/café consume inputs and pay gold.
[ ] People live: farmers walk to their farms and hoe, fishers fish, elders stroll slowly to the mosque, children play, police patrol from the Palace; clothes match roles; clicking any person shows name + role + destination in Arabic, and Follow keeps him centered.
[ ] Every objective/alert/shortage hint is clickable and flies me to the right place with the right card pulsing. Esc never opens anything.
[ ] No panel ever opens or closes without my click. Movement is smooth (rAF, delta time) on a phone browser.
[ ] No weapons, no military content, no visible grid anywhere. Old saves load and migrate.

Implement WP1-WP6 now, in order, completely.
```

---

## ملاحظات بيرو (مش جزء من البرومبت)

- **الواقعية:** البرومبت بيفرض خامات مرسومة (جبس وخشب وحجر وطوب) على كل مبنى، وإضاءة ACES سينمائية بضل ناعم + ضل تلامس تحت كل مبنى وشخص، وغبار في الهوا — دي أقصى «واقعية» متاحة في متصفح من غير أصول خارجية، وهتنقل الشكل من كرتون فلات لعالم ملموس.
- **الأرض اللي مش للبيع اختفت من وشك:** بس اللي جنب أرضك فعلاً هو اللي بيتلألأ بسعر — وسعره بيزيد كل ما بعدت عن قصرك (قاعدة 15% لكل خطوة) — والكاميرا بتظبط نفسها على مملكتك بعد كل شراء وعند الفتح.
- **القصر بقى قلب المملكة فعلياً:** أصل حساب الأسعار، ومقر حرس الشرطة الداخلية، ولوحة إحصائيات مملكتك. والقرى المستقلة اللي جنبك بتنضم لك **مجاناً وتلقائياً** لو سمعتك ≥ 55 وفضلت جنبك يومين — دي نسخة مبكرة من انشقاقك الشهير، والانشقاق من منافسين بعينهم بييجي مع مرحلة المنافسين.
- **الشعب الحي:** كل شخصية مربوطة بشغل حقيقي في مبنى حقيقي، بيمشي على طرق ترابية بتترسم من القصر للمباني، بياخد بريك في المسجد أو المطعم أو الحديقة، ولبسه بيقول مهنته — وتقدر تدوس على أي واحد فيقولك اسمه ورايح فين وتتابعه بالكاميرا.
- **التنقل الذكي:** أي هدف أو تنبيه نقص أو مادة ناقصة — دوسة واحدة تطيرك للمكان وتفتح القائمة الصح وتنوّر الكارت المطلوب.
