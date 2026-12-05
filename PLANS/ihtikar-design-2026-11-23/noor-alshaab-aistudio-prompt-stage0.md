# برومبت «نور الشعب» — المرحلة 0+1 لـ Google AI Studio

**إزاي تستخدمه:** انسخ البرومبت الإنجليزي اللي تحت كله والصقه في مشروع جديد فاضي في AI Studio. البرومبت مكتوب بالإنجليزية (أوفر في التوكنز وأدق مع Gemini) لكنه بيطلب واجهة لعبة عربية RTL كاملة. البرومبت ده بيبني: عالم المكعبات + وضع الثيمات وتحوّلها البصري + الزمن المستمر ومحاكاة الغياب + الشعب واحتياجاته الأساسية + البورصة اليومية + المستوى الأول السهل كامل والمستوى الثاني. الانشقاق والمنافسون بييجوا في برومبت المرحلة 2 (متعرفين هنا كقواعد محجوزة عشان Gemini ميتخترعش نسخته).

---

```
You are building a web game called "Noor Al-Shaab" (نور الشعب). Read this entire specification before writing any code. Every number, name, and rule below is exact and mandatory. Where this spec is silent, choose the simplest option. Where this spec conflicts with your habits, this spec wins.

====================================================================
1. GAME IDENTITY
====================================================================
- Genre: persistent visual management / economic strategy game. NO combat, NO soldiers, NO weapons, NO real-time unit control.
- Fantasy: The player is a ruler on a shared world map made of square CUBES. Every cube starts as empty sand desert. The player spends gold to place THEMES (sea, farm, houses, shops...) on cubes; each placed theme visually transforms its cube. The player rules a PEOPLE who live on the cubes, eat, work, and need housing and entertainment. A happy people grows and raises the ruler's REPUTATION. Later stages (NOT this prompt) add rival rulers and a loyalty/defection system.
- The game runs CONTINUOUSLY in real time (production timers), saves progress, and simulates elapsed time when the player returns after being away. There are NO turns, NO rounds, NO match end in this design.
- The UI language is Arabic, right-to-left (dir="rtl", lang="ar"). All visible text is Arabic. Code and comments are English.

====================================================================
2. GLOSSARY — THESE DEFINITIONS ARE EXACT
====================================================================
- CUBE: one square cell of the world grid. A cube is either SAND (empty) or holds exactly ONE theme, OR exactly TWO half-size themes (see footprint rules). Nothing else is possible.
- THEME: a buildable placed on cubes (Sea, Farm, House, Well, Forest, Pasture, Shop). Placing a theme transforms the cube's appearance permanently until demolished.
- TICK: one real second. The game engine processes production and needs once per tick.
- CYCLE: a theme's production interval in seconds (see table). When a cycle completes, output is added to the warehouse and the cycle restarts automatically. Production NEVER stops and NEVER waits for the player to click "collect".
- GAME DAY: 5 real minutes (300 ticks). The BOURSE (market prices) updates once per game day. A visible day counter increments.
- WAREHOUSE: global storage per resource. Resources are numbers; they can never go below 0.
- PEOPLE: population living in Houses. Each House shelters exactly 5 people.
- SATISFACTION: a 0-100 score computed from needs coverage (formula in section 6).
- REPUTATION: a 0-100 score, slow-moving average of Satisfaction plus bonuses for completed objectives. Shown in UI; used for levels in later stages.
- BOURSE: the market. Every resource has a buy price and a sell price (sell = 70% of buy). Prices change only at game-day rollover, by the drift rule in section 7.

====================================================================
3. HARD RULES — NEVER DO THESE (MOST IMPORTANT SECTION)
====================================================================
1. NEVER make the map hexagonal. The map is a square grid of square cubes.
2. NEVER add turns, rounds, dice, or a "next turn" button. Time is continuous real time.
3. NEVER add combat, armies, soldiers, health bars, or damage.
4. NEVER add pathfinding, moving units with collision, or a 3D engine. Decorative animation only (CSS keyframes on tiles).
5. NEVER use emoji anywhere in the UI. Use Lucide icons and CSS/SVG tile art only.
6. NEVER build a dark admin-dashboard look. The visual spec in section 9 is mandatory, including colors.
7. NEVER let any resource, gold, or population go negative. Clamp at 0 and block the action that would overdraw.
8. NEVER invent additional resources, buildings, or currencies beyond this spec.
9. NEVER require the player to click to collect production. Output flows automatically.
10. NEVER reset or wipe the player's save except via an explicit "new game" button in settings, with a confirmation step.
11. NEVER pause production because a panel or modal is open.
12. The map is the hero of the screen: it must occupy at least 60% of the viewport width on desktop and be visible without scrolling on mobile.

====================================================================
4. WORLD AND MAP
====================================================================
- Grid: 12 columns x 12 rows = 144 cubes.
- At new game, ALL cubes are sand. The player OWNS a 3x3 block in the bottom-right corner (9 cubes, all sand). All other cubes are NEUTRAL (shown slightly darker/desaturated, not buildable yet).
- Expansion (simple, this stage): the player may buy any neutral cube directly adjacent to an owned cube for 30 gold. Bought cubes become owned sand.
- Each cube stores: id, row, col, owner ("player" | "neutral"), themeId or null, secondThemeId or null (only for a second half-size theme), builtAt timestamp.
- Adjacency bonus: a Sea cube produces +25% Fish for each orthogonally adjacent Sea cube, max +100%. (Connected seas are stronger — this rewards linked building.) Round production down to integers per cycle.

====================================================================
5. THEMES (BUILDINGS) — EXACT TABLE
====================================================================
name        | footprint | cost (gold) | cycle (s) | output per cycle        | workers | notes
Sea (بحر)   | 1 cube    | 40          | 60        | 2 Fish (+adjacency)     | 0       | also +Entertainment aura for adjacent Houses
Well (بئر)  | half      | 20          | 45        | 3 Water                 | 0       |
Farm (مزرعة)| 1 cube    | 30          | 90        | 3 Crops                 | 2       | consumes 1 Water per cycle; if no Water, cycle produces 0
Forest(غابة)| 1 cube    | 20          | 75        | 2 Wood                  | 1       |
Pasture(مرعى)| 1 cube   | 45          | 120       | 2 Meat                  | 2       | consumes 1 Crops per cycle; if no Crops, produces 0
House (بيت) | half      | 25          | -         | shelters 5 People       | -       | people move in automatically per section 6
Shop (محل)  | half      | 60          | 60        | converts 1 unit of any surplus food (Fish/Crops/Meat, in that order) into 4 gold | 1 | if no surplus food, idles

- Footprint rules: a 1-cube theme occupies the whole cube. A half theme occupies half; a cube may hold TWO half themes (shown side by side) or ONE half theme (other half stays sand). A cube may NEVER mix a 1-cube theme with anything.
- Demolish: player can demolish any own theme for 0 refund; cube returns to sand (or half-sand).
- Workers: total employed people cannot exceed population. If population drops below a theme's worker need, that theme pauses (shown greyed with a "no workers" badge). Priority order for staffing when short: Well, Farm, Sea, Pasture, Forest, Shop.

====================================================================
6. PEOPLE AND NEEDS — EXACT RULES
====================================================================
- Start: population 10, housed in starting Houses (the player begins with 2 Houses pre-built on owned cubes and 500 gold — see section 8).
- Needs, computed every tick as coverage ratios over the last game day:
  * FOOD coverage = (Fish + Crops + Meat + Bread in warehouse) / max(1, population). People consume 1 food unit per person per game day, taken evenly from available food types at day rollover. If warehouse food is 0 at rollover, a "hunger" flag is set for that day.
  * WATER coverage = Water in warehouse / max(1, population). Consumption: 1 Water per 2 people per game day at rollover, plus Farm consumption per cycle.
  * HOUSING coverage = (House capacity) / max(1, population). Over 100% counts as 100%.
  * ENTERTAINMENT (0-100): +40 if at least one Sea is adjacent to any House, +30 if at least one Shop exists, +30 if food variety >= 2 types in warehouse. (Theater comes in a later stage.)
- SATISFACTION = 0.45*FOOD + 0.20*WATER + 0.20*HOUSING + 0.15*ENTERTAINMENT, each component 0-100, result clamped 0-100. If the hunger flag is set, Satisfaction is capped at 30 for that day.
- Growth: at day rollover, if Satisfaction >= 60 and free House capacity exists, population += 2 (new families arrive — show a toast "وصلت عائلات جديدة"). If Satisfaction < 35, population -= 2 (people leave; never below 0; show toast "غادرت عائلات بسبب سوء الأحوال"). Between 35-59: no change.
- REPUTATION moves 10% of the distance toward current Satisfaction at each day rollover (slow average). Start: 50.

====================================================================
7. BOURSE (MARKET) — EXACT RULES
====================================================================
- Base buy prices (gold): Fish 6, Crops 5, Meat 9, Wood 4, Water 2, Bread 12, Cotton 8, Clothes 20, Oil 25, Stone 7.
- This stage TRADES only: Fish, Crops, Meat, Wood, Water. (Other resources exist in data for later stages; do not display them yet.)
- At each day rollover, each traded price drifts: price = clamp(round(price * (1 + r)), min 1, max 3x base), where r is random in [-0.15, +0.15]. Additionally, if the player sold more than 20 units of a resource yesterday, its price gets an extra -10% (flooding effect); if the player bought more than 20, +10%.
- Sell price = floor(0.7 * buy price). Buy/sell in quantities of 1 / 10 / Max via buttons. Trades are instant and unlimited by anything except gold/warehouse.
- A one-line news ticker announces the biggest price mover of the day in Arabic, e.g. "البورصة: البترول... " — for traded goods only this stage, e.g. "ارتفع سعر السمك 12% بسبب قلة المعروض".

====================================================================
8. NEW GAME STATE AND LEVELS (EASY START IS MANDATORY)
====================================================================
- New game: gold 500, warehouse all 0 except Food starter: 20 Crops, 10 Water units of Water. Population 10. Owned: 3x3 corner with exactly: 2 Houses (half themes sharing cubes as you choose), everything else sand.
- LEVEL 1 "البداية" (tutorial, forgiving): Available themes: Sea, Farm, House, Well. NO expansion beyond the starting 3x3 except the 8 adjacent cubes. Objectives checklist (visible, checkable, rewarding):
  1. ابنِ بحراً (build a Sea) -> reward 20 gold
  2. ابنِ مزرعة (build a Farm) -> reward 20 gold
  3. اجمع 30 وحدة طعام (hold 30 food total) -> reward 30 gold
  4. ارفع الرضا إلى 60 (Satisfaction >= 60) -> reward 50 gold
  Completing all 4 unlocks LEVEL 2 with a celebration modal.
- LEVEL 2 "أول مدينة": unlocks Forest, Pasture, Shop, cube expansion purchases, and the Bourse panel. Objectives: reach population 25; own 15 cubes; hold 200 gold at once. Completing unlocks a "coming soon" note for Level 3 (rivals and loyalty arrive in the next stage — do NOT implement rivals or defection in this stage).
- Difficulty rule: in Levels 1-2 there is NO way to lose. Population never drops below 5 in Level 1 (floor). Prices drift is halved in Level 1 (max ±7%).

====================================================================
9. VISUAL DESIGN — MANDATORY SPEC (DO NOT IMPROVISE THE LOOK)
====================================================================
Overall feel: a warm, sunny, storybook strategy game — like a living miniature kingdom on parchment and sand. Bright daylight, soft shadows, rounded shapes. NOT a spreadsheet, NOT a dark dashboard, NOT a sci-fi UI.

LAYOUT (desktop, RTL):
- Top bar (height 56px, deep teal #14524A, white/gold text): game logo "نور الشعب" right side; resource chips (gold, each warehouse resource with Lucide icon + amount); day counter "اليوم 3"; Satisfaction face meter; Reputation stars.
- Under it: a thin gold ticker strip (#C9962E bg, dark text) scrolling the bourse news.
- Main row: RIGHT side (start in RTL) = build dock, vertical, width 210px, parchment background #FBF3DF: theme cards (icon, Arabic name, cost, footprint) — disabled state greyed when gold is insufficient.
- CENTER = the map, flexible width, minimum 60% of viewport: the 12x12 grid with small gaps (4px) on a deep teal-green felt background #0E3A34 with a subtle radial vignette.
- LEFT side = inspector panel, width 260px, parchment: appears when a cube is selected (cube info, theme info, production progress bar, demolish button); when nothing is selected it shows the Objectives checklist and People summary (population, satisfaction breakdown bars).
- Toasts bottom-left. Modals centered with parchment cards and gold borders.

CUBES / TILES:
- Each cube: aspect-ratio 1, border-radius 10px, inner bevel via box-shadow inset, 2px darker bottom edge (miniature diorama feel).
- SAND (owned): base #E7C77E with a subtle diagonal grain (repeating-linear-gradient, low contrast). NEUTRAL sand: #CBB27F desaturated + 40% darker overlay.
- SEA: layered blues — base linear-gradient(160deg, #3FA7C4, #2E86AB); animated white wave stripes (repeating-linear-gradient at 45deg, keyframes translating background-position, 3s loop, low opacity). A small Lucide "Fish" or anchor watermark icon at 20% opacity.
- FARM: base #6FB457; crop rows via repeating-linear-gradient vertical stripes #4E944F; growth shimmer animation subtle.
- FOREST: base #3E7C4F with 2-3 Lucide "TreePine" icons arranged inside.
- PASTURE: base #8BC34A lighter green with a Lucide "Beef" or fence pattern (dashed border inset).
- HOUSE (half): warm terracotta roof triangle drawn with CSS clip-path on top half of its half-cell, walls #F3E2C7. Two half themes in one cube render side-by-side as two mini-cells with a 2px divider.
- WELL (half): stone grey #9AA3A7 circle (border-radius 50%) with a bucket icon.
- SHOP (half): striped awning (repeating-linear-gradient red/white at low saturation: #C96F4A / #F3E2C7) over a parchment base.
- Selected cube: 3px solid gold #C9962E outline + slight scale(1.04) + shadow lift. Hover (buildable): brightness(1.07) + translateY(-2px). Transition 150ms.
- Production-ready pulse: themes glow softly (box-shadow pulse keyframe) in the last 5 seconds of a cycle... simpler: a thin gold progress ring/bar at the cube's bottom edge showing cycle progress. Mandatory: cycle progress MUST be visible on every producing theme.
- Unstaffed/paused theme: grayscale(60%) + small amber badge with Lucide "UserX" icon.

TYPOGRAPHY AND COMPONENTS:
- Font: "Cairo" from Google Fonts for everything. Headings weight 800, body 600.
- Ink color #2B2118 on parchment; primary buttons deep teal #14524A with white text, radius 12px; gold reserved for rewards, selection, and the ticker.
- Panels: parchment #FBF3DF, 1px solid #E3D3AC, radius 16px, soft shadow.
- Satisfaction/Reputation bars: rounded, gradient fill green #3E9B4F -> amber #E8A33D -> red #C44536 by value.
- FORBIDDEN looks: purple or blue neon gradients; glassmorphism; dark mode; monospace fonts; tables for the map; emoji; stock photos. If unsure about a visual choice, choose the warmer, simpler, more "miniature kingdom" option.

ANIMATION BUDGET: CSS keyframes only (waves, pulse, ticker scroll, toast slide). No canvas, no WebGL, no animation libraries.

====================================================================
10. TIME, SAVING, OFFLINE SIMULATION — EXACT RULES
====================================================================
- Engine: a single setInterval of 1000ms (the TICK). On each tick: advance every producing theme's cycle timer by 1s (respecting worker staffing and input consumption); accumulate consumption; update UI.
- Day rollover every 300 ticks: apply food/water consumption, growth rules, reputation update, bourse drift, news generation.
- Save: localStorage key "noor-alshaab-save-v1", saved on every tick (throttled to at most once per 2s) and on visibilitychange/beforeunload. Save includes: full cube array, warehouse, gold, population, day, tick-in-day, prices, level, objectives state, and lastSavedAt (Date.now()).
- Offline simulation: on load, elapsed = now - lastSavedAt. Simulate at most 8 hours (28800 seconds) of production and consumption using the same cycle math in aggregate (do NOT loop per second for huge gaps; compute cycles = floor(elapsed / cycleSeconds) per theme). Apply day rollovers proportionally for consumption/growth but cap population change from offline at +/-6. Then show the "بينما كنت غائباً" (While You Were Away) report modal summarizing: gold earned by shops, resources produced, population change, biggest price move. If elapsed < 60s, skip the modal.
- Anti-cheat note (code comment only): production timestamps derive from Date.now deltas; a future stage will move to server time.

====================================================================
11. TECH AND STRUCTURE
====================================================================
- React + TypeScript + Tailwind CSS (the AI Studio default stack). Single-page app, no router.
- State: one central game state object (useReducer or zustand-style store in a single file `gameState.ts`); pure helper modules: `economy.ts` (bourse), `production.ts` (cycles), `people.ts` (needs/satisfaction), `save.ts` (persistence + offline sim). Components: `Map.tsx`, `CubeTile.tsx`, `BuildDock.tsx`, `Inspector.tsx`, `TopBar.tsx`, `Ticker.tsx`, `AwayReport.tsx`, `Objectives.tsx`.
- All game constants (costs, cycles, prices, thresholds) in ONE file `constants.ts`, taken verbatim from this spec. No magic numbers inside components.
- Arabic strings in one `strings.ts` file. Numbers displayed with Latin digits (0-9) for clarity.

====================================================================
12. ACCEPTANCE CHECKLIST — VERIFY BEFORE YOU FINISH
====================================================================
[ ] New game shows a 12x12 sand world, my 3x3 corner owned, 2 Houses, 500 gold, 10 people.
[ ] Clicking a sand cube with a theme selected places it, deducts the exact gold, and the cube VISUALLY transforms (sea animates, farm is striped green...).
[ ] Two half themes can share one cube; a 1-cube theme can never share.
[ ] Sea next to Sea produces more Fish (adjacency bonus visible in inspector).
[ ] Production flows automatically every cycle with a visible progress bar; no collect clicks.
[ ] Farm with 0 Water produces 0 and shows why. Pasture with 0 Crops produces 0.
[ ] Satisfaction matches the section 6 formula; population grows at >=60 with free housing and shrinks below 35 (Level 1 floor = 5).
[ ] Day rollover every 5 minutes: consumption, bourse drift within limits, news ticker updates, day counter increments.
[ ] Shop converts surplus food to gold automatically.
[ ] Closing and reopening after 10+ minutes shows the Away Report with correct offline production (8h cap).
[ ] Level 1 objectives check off in order with gold rewards; finishing all 4 unlocks Level 2 content (Forest, Pasture, Shop, Bourse, expansion).
[ ] No emoji anywhere; no hexagons; no turn button; UI fully Arabic RTL with Cairo font; map >= 60% width.
[ ] Resources/gold/population never display negative values.

Build the complete game now, in one coherent codebase, following this spec exactly.
```

---

## ملاحظات سريعة من بيرو (مش جزء من البرومبت)

- **الموارد اللي ضفتها من عندي:** مية (آبار — احتياج أساسي ومُدخل للمزارع)، لحوم (مراعي بتاكل محاصيل — سلسلة صغيرة)، وقطن وملابس وبترول وحجر وخبز في البيانات جاهزين لمراحل جاية من غير ما يزحموا البداية.
- **التحصين ضد فهم Gemini الغلط:** قسم «Hard Rules» بقائمة ممنوعات صريحة (لا سداسي، لا أدوار، لا إيموجي، لا داشبورد غامق)، تعريفات دقيقة لكل مصطلح، كل الأرقام في جداول ملزمة، وقائمة قبول في الآخر يراجع بيها شغله.
- **التصميم:** بما إن AI Studio ضعيف تصميمياً وبيعكس المطلوب، البرومبت مش بيقترح شكل — بيفرضه: ألوان بـ Hex، مقاسات بالنسب، شكل كل مكعب مرسوم بـ CSS، وقائمة «ممنوعات بصرية» صريحة.
- **السهولة في الأول:** المستوى 1 من غير خسارة أصلاً (حد أدنى للسكان) وأهداف تعليمية بمكافآت، والبورصة والمنافسون بيتفتحوا تدريجياً.
