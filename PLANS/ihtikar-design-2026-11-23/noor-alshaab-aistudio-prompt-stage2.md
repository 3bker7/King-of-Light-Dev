# برومبت «نور الشعب» — المرحلة 2 لـ Google AI Studio
## المنافسون + الولاء والانشقاق + الترفيه والسمعة

**إزاي تستخدمه:** لا تلصق هذا البرومبت إلا بعدما يشتغل بناء المرحلة 0+1 ويجتاز قائمة القبول بتاعته. افتح نفس مشروع AI Studio اللي فيه لعبة المرحلة 0+1، والصق البرومبت الإنجليزي اللي تحت كله في نفس المحادثة/المشروع. البرومبت مكتوب بالإنجليزية (أوفر في التوكنز وأدق مع Gemini) لكنه بيطلب واجهة لعبة عربية RTL كاملة. **اقرأ أولاً ملفات المشروع الحالية (`constants.ts`, `gameState.ts`, باقي الملفات) قبل ما تعدّل أي حاجة، والتزم بأسماء الملفات والدوال الموجودة فعلاً — لو اسم مختلف عن المذكور هنا، استخدم الاسم الموجود وحدّث هذا البرومبت في ردك.**

**نطاق هذه المرحلة فقط:** مؤشر ولاء وانشقاق بتحذيرات بطيئة + 3 حكام منافسين AI + مسرح (ترفيه) + بئر بترول + جبل/محجر + مستويات سمعة + انضمام طوعي للقرى المحايدة + نقل الحفظ إلى Firebase مع ترحيل حفظ المرحلة 0+1. **ممنوع في هذه المرحلة:** مصنع، ميناء/سوق، ملابس/خبز كإنتاج (تظل بيانات فقط كما في المرحلة 0+1)، لعب شبكي حقيقي، قتال أو جنود.

---

```
You are extending an EXISTING web game called "Noor Al-Shaab" (نور الشعب) that you already built in this project from a Stage 0+1 specification. FIRST read all existing source files in this project (constants.ts, gameState.ts, economy.ts, production.ts, people.ts, save.ts, Map.tsx, CubeTile.tsx, BuildDock.tsx, Inspector.tsx, TopBar.tsx, Ticker.tsx, AwayReport.tsx, Objectives.tsx, strings.ts). Keep every existing feature, number, and rule from Stage 0+1 exactly as it is, unless this prompt explicitly changes it. Where this prompt conflicts with your habits, this prompt wins. Where this prompt is silent, keep the existing code unchanged and choose the simplest option.

====================================================================
1. WHAT STAGE 2 ADDS (AND ONLY THIS)
====================================================================
- Loyalty per inhabited cube + slow, announced defection to the best neighbouring ruler.
- 3 rival AI rulers sharing the same 12x12 map, each with a personality, visible satisfaction, and simple daily decisions.
- 3 new themes: Theater (مسرح), Oil Well (بئر بترول), Mountain/Quarry (جبل/محجر).
- Reputation levels that unlock a cube cap and new content.
- Neutral villages that can voluntarily join the ruler with the highest reputation.
- Firebase persistence (Firestore + anonymous auth + server time) replacing localStorage as the primary save, with automatic migration of the Stage 0+1 localStorage save ("noor-alshaab-save-v1").
- NO combat, NO soldiers, NO weapons, NO turns, NO rounds, NO hexagons, NO pathfinding, NO real-time unit control. Defection is the ONLY way land changes ruler in this stage.

====================================================================
2. GLOSSARY — NEW DEFINITIONS ARE EXACT (Stage 0+1 definitions still apply)
====================================================================
- LOYALTY: a 0-100 score stored per owned cube that contains a House (an inhabited cube). It measures how happy that cube's people are with THEIR ruler compared with neighbouring rulers. Loyalty is NOT global satisfaction; satisfaction is global, loyalty is per-cube.
- UNREST: loyalty below 50. DEMANDS: loyalty below 35 for 2 consecutive game days. DEFECTION: a cube whose Demands countdown reached 0 transfers to the neighbouring ruler with the highest satisfaction.
- RIVAL: one of 3 AI rulers. Each rival has: name, colour, gold, cubes owned, satisfaction (0-100, simulated), and a personality target satisfaction. Rivals NEVER fight; they build, trade, expand, and receive defecting cubes.
- REPUTATION LEVEL: Local (سمعة محلية) while Reputation < 60; Regional (إقليمية) at 60-79; Global (عالمية) at 80+. Level changes only at day rollover.
- CUBE CAP: the maximum number of cubes the player may own. Local: 25. Regional: 40. Global: 60. The player starts Stage 2 owning 9 cubes (unchanged from Stage 0+1). Expansion purchases beyond the cap are blocked with an Arabic message.
- VILLAGE: a neutral cube with a small independent settlement (3 people, 1 House visual, no owner). Villages appear only in Stage 2 (see section 6).
- GAME DAY: still 5 real minutes (300 ticks), unchanged.

====================================================================
3. HARD RULES — STAGE 0+1 RULES STILL APPLY, PLUS THESE
====================================================================
1. NEVER remove or change any Stage 0+1 number (costs, cycles, outputs, prices, satisfaction formula, bourse drift) except where this prompt explicitly changes it. Add new numbers only to constants.ts.
2. NEVER let defection happen suddenly or silently. Every defection must be preceded by visible Unrest, then Demands with a countdown the player saw in at least one previous session.
3. NEVER complete a defection while the player is away (offline simulation). The Demands countdown PAUSES during offline time and only advances while the app is open (ticks while present). Unrest may advance offline, defection may not.
4. NEVER let a rival take a player cube by any means other than defection. Rivals may only buy NEUTRAL cubes, never player cubes.
5. NEVER let rivals build on the player's cubes or the player build on rival cubes. Ownership is exclusive.
6. NEVER add a Factory, Port/Market, Clothes, or Bread production in this stage. Oil and Stone exist as tradable resources only (see section 5). Do NOT invent other themes or resources.
7. NEVER use emoji anywhere. Use Lucide icons and CSS/SVG tile art only, as in Stage 0+1.
8. NEVER change the visual spec (colours, Cairo font, parchment panels, map >= 60% of viewport width). Rival colours are the ONLY new colours (see section 8).
9. NEVER reset or wipe the player's save except via the existing "new game" button with confirmation. Migration must preserve gold, warehouse, population, cubes, day, level, and objectives.
10. NEVER pause production because a panel or modal is open (unchanged).

====================================================================
4. LOYALTY AND DEFECTION — EXACT RULES
====================================================================
- Every owned cube containing a House gets loyalty = 70 at the moment the House is built (new Houses start loyal).
- At each day rollover, for each inhabited player cube: loyalty moves 10% of the distance toward current global Satisfaction (same slow-average idea as Reputation). Then apply the neighbour comparison: if any orthogonally adjacent cube belongs to a rival whose satisfaction is at least 15 points higher than the player's current Satisfaction, loyalty -= 5 that day. If no rival neighbour exists, no comparison penalty.
- Loyalty is clamped 0-100 and NEVER goes below 0.
- UNREST (loyalty < 50): the cube shows an amber badge (Lucide "AlertTriangle") and a small amber corner flag on the map; the Inspector shows "اضطراب: سكان هذا الحي غير راضين" plus the loyalty number.
- DEMANDS (loyalty < 35 for 2 consecutive game days): the cube shows a red badge (Lucide "Megaphone"), a toast appears once per session "سكان حي يطالبون بتحسين الأحوال — بقي 3 أيام قبل أن يقرروا مصيرهم", and the Inspector shows a countdown "سينشق بعد: N أيام" starting at 3. The countdown decreases by 1 at each day rollover WHILE THE APP IS OPEN. It NEVER decreases during offline simulation.
- DEFECTION (countdown reaches 0 and loyalty is still < 35): at that day rollover, the cube (with its theme, House, and its 5 people) transfers to the orthogonally adjacent rival with the highest satisfaction. If no rival is adjacent, the cube becomes NEUTRAL instead (it does not defect to nobody — it becomes an independent Village, see section 6). Population decreases by 5 for the losing ruler and increases by 5 for the gaining rival (rivals track population as a simple number). Show a modal "انشق حي عن حكمك وانضم إلى <rival name>" with the reason (lowest need shown: food, water, housing, or entertainment — compute which coverage was lowest that day). The transferred cube keeps its theme; only its owner and colour change.
- RECOVERY: if loyalty rises back to >= 50 before the countdown ends, Demands are cancelled, the countdown resets, and a toast says "هدأت الأحوال في الحي".
- The same rules apply to RIVAL inhabited cubes, computed with the rival's own satisfaction and the player's satisfaction as the comparison: a rival cube adjacent to the player defects to the PLAYER if the player's Satisfaction is at least 15 points higher than that rival's satisfaction and the rival cube went through Unrest + Demands. This is how the player gains land by good governance. Rival defection countdowns also advance only while the app is open.
- Level 1-2 protection (unchanged from Stage 0+1): defection NEVER happens before Level 3. Loyalty is computed and shown from Level 3 onward only.

====================================================================
5. NEW THEMES — EXACT TABLE (add to constants.ts; same footprint rules as Stage 0+1)
====================================================================
name                  | footprint | cost (gold) | cycle (s) | output per cycle | workers | notes
Theater (مسرح)        | 1 cube    | 80          | -         | none (passive)   | 2       | +30 Entertainment while it exists (replaces the +30 Shop bonus in the Entertainment formula: Entertainment = +40 Sea-adjacent-to-House, +30 if any Shop exists, +30 if food variety >= 2 types, +30 if any Theater exists; cap Entertainment at 100)
Oil Well (بئر بترول)  | 1 cube    | 120         | 120       | 1 Oil            | 2       | Oil is tradable on the Bourse (base buy price 25, already in data). Oil gives NO food, NO water, NO housing, NO entertainment.
Mountain/Quarry (جبل) | 1 cube    | 70          | 100       | 2 Stone          | 2       | Stone is tradable on the Bourse (base buy price 7, already in data). Stone gives no food.

- Bourse: Oil and Stone become tradable in this stage (buy/sell 1 / 10 / Max, same drift rule as Stage 0+1, same flooding rule). Bread, Cotton, and Clothes REMAIN data-only: do not display or trade them yet.
- Unlock: Theater, Oil Well, and Mountain unlock at Level 3 (see section 7). They must NOT appear in the Build Dock before Level 3.

====================================================================
6. NEUTRAL VILLAGES AND VOLUNTARY JOINING
====================================================================
- When Level 3 starts, place exactly 6 Villages on neutral cubes that are orthogonally adjacent to at least one owned cube (player or rival). Each Village: 3 people, 1 House visual (terracotta roof, as in Stage 0+1), loyalty N/A (shown as "قرية مستقلة" in the Inspector).
- At each day rollover, for each Village: look at orthogonally adjacent rulers (player + rivals). If the highest adjacent Reputation (player Reputation, or rival reputation — rivals have a reputation number equal to their satisfaction) is >= 70 AND is at least 10 points higher than the second-highest adjacent ruler, the Village joins that ruler: owner changes, its 3 people add to that ruler's population, and a toast says "انضمت قرية إلى حكم <name> طوعاً". If no ruler qualifies, the Village stays independent.
- Villages never defect away once joined; after joining, the cube follows the normal loyalty rules of section 4 (its House gets loyalty 70 at joining).

====================================================================
7. REPUTATION LEVELS AND LEVEL 3
====================================================================
- LEVEL 3 "الجيران" unlocks when Level 2 objectives are complete (unchanged Level 2 objectives from Stage 0+1). On unlocking: show a celebration modal explaining rivals, loyalty, and villages in 3 short Arabic lines; place the 3 rivals and the 6 Villages (sections 6 and 8); unlock Theater, Oil Well, Mountain, and Bourse trading of Oil and Stone.
- Reputation Levels (computed at day rollover from Reputation): Local < 60 (cube cap 25), Regional 60-79 (cube cap 40), Global 80+ (cube cap 60). Show the current level name and cap in the TopBar next to Reputation. When the level increases, show a celebration modal with the new cap.
- Level 3 objectives (visible checklist, same style as Stage 0+1): 1. ارفع سمعتك إلى 60 (Regional) -> reward 100 gold. 2. اكسب قرية واحدة بانضمام طوعي -> reward 80 gold. 3. امتلك 25 مكعباً -> reward 120 gold. Completing all 3 shows a "coming soon" note for Level 4 (factories and production chains — do NOT implement them in this stage).

====================================================================
8. THE 3 RIVAL RULERS — EXACT PERSONALITIES
====================================================================
- Placement at Level 3 start: each rival owns a 3x3 corner block: Rival A top-left, Rival B top-right, Rival C bottom-left. The player keeps bottom-right. All other cubes stay neutral. Rival cubes render in the rival colour with the same tile art as player themes.
- Rival A "الموسّع" (The Expander): colour #A63D2F (deep muted red). Satisfaction target 45 (builds fast, neglects needs). Starting gold 400. Behaviour each game day: buys one adjacent neutral cube if gold >= 30 (cost 30, same as player expansion); builds the cheapest theme it can afford, preferring Sea/Farm; never builds Theater.
- Rival B "المُطعِم" (The Beloved Provider): colour #5B7A3A (muted olive green). Satisfaction target 80 (slow expansion, high needs). Starting gold 350. Behaviour each game day: buys an adjacent neutral cube only every OTHER day and only if gold >= 60; builds House/Farm/Well first; builds a Theater as soon as it can afford one.
- Rival C "تاجر البترول" (The Oil Trader): colour #3A5A7A (muted slate blue). Satisfaction target 55, starting gold 600. Behaviour each game day: builds Oil Well whenever it owns a free cube and gold >= 120; sells 5 Oil on the Bourse each day (this counts as rival selling and applies the same -10% flooding effect to Oil price if the player also sold Oil that day — do NOT double-apply; one -10% maximum per resource per day).
- Rival satisfaction: each rival's satisfaction moves 10% of the distance toward its personality target at each day rollover (same slow-average idea as Reputation). Rivals have NO population simulation beyond the simple number (start: A 12, B 15, C 10 people) and NO warehouse simulation: their gold changes only by: -30 per cube bought, -theme cost per theme built, +20 gold per game day per Shop they own (abstract income), +Oil sales (5 Oil x current Oil sell price, once per day for Rival C only).
- Rival decisions happen ONLY at day rollover (not every tick). Rival actions are announced in the news ticker in one short Arabic line per day at most (e.g. "الموسّع اشترى مكعباً جديداً في الشمال").
- Rival cubes: show the rival name and satisfaction in the Inspector when clicked. Rival cubes cannot be selected for building or demolishing.
- Rivals respect the same cube cap rule as the player by reputation level? NO — rivals have a fixed cap of 30 cubes each. If a rival reaches 30 cubes it stops expanding.

====================================================================
9. FIREBASE PERSISTENCE AND MIGRATION — EXACT RULES
====================================================================
- Add Firebase to the project (Firestore + Anonymous Auth). Put the Firebase config in a clearly marked placeholder object `firebaseConfig` in a new file `firebase.ts` with a comment in Arabic: "ضع بيانات مشروع Firebase هنا — بدونها تعمل اللعبة بالحفظ المحلي فقط".
- Primary save: one Firestore document per anonymous user: collection "saves", document id = anonymous uid. Save the SAME game state object as Stage 0+1 plus the new Stage 2 fields (loyalty per cube, rivals, villages, reputation level, demands countdowns). Save throttled to at most once per 5 seconds and on visibilitychange/beforeunload, as in Stage 0+1.
- Server time: use Firestore serverTimestamp for lastSavedAt. Offline simulation uses the server timestamp difference when available; if Firebase is unreachable, fall back to Date.now() exactly as Stage 0+1 did.
- Migration: on load, FIRST read the Stage 0+1 localStorage key "noor-alshaab-save-v1". If it exists and no Firestore save exists, import it, add default Stage 2 fields (loyalty 70 for every inhabited cube, rivals NOT placed yet — rivals are placed only when Level 3 unlocks, villages not placed yet), write it to Firestore, and keep the localStorage copy untouched as a backup. If a Firestore save exists, use it and ignore localStorage.
- Offline fallback: if Firebase is not configured (placeholder config) or unreachable, the game MUST still work fully on localStorage with key "noor-alshaab-save-v2" and show a small non-blocking note in Settings "الحفظ السحابي غير مفعّل — التقدم محفوظ محلياً". NEVER block play on Firebase failure.
- Offline simulation cap stays 8 hours (28800 seconds), unchanged from Stage 0+1. The "بينما كنت غائباً" report now lists FIRST any cube in Demands with its remaining countdown days, then production/gold as before. Defection countdowns never decrease in this report's simulation.

====================================================================
10. VISUAL ADDITIONS — SAME SPEC AS STAGE 0+1, PLUS
====================================================================
- Rival colours (muted, flat, no neon): A #A63D2F, B #5B7A3A, C #3A5A7A. Rival-owned sand uses the same desaturation treatment as neutral sand in Stage 0+1, tinted with the rival colour at 25% opacity. Player colour stays gold #C9962E.
- Loyalty badges on inhabited cubes: amber "AlertTriangle" (Unrest), red "Megaphone" (Demands) with the countdown number "3/2/1" in white on the badge. Badges are small (18px), top-left corner of the cube, and never cover the theme art.
- Defection animation: the transferring cube flashes its old colour then new colour twice (CSS keyframes, 1.2s total), then settles in the new ruler colour. No canvas, no WebGL, CSS keyframes only (same animation budget as Stage 0+1).
- New panel: "الجيران" (Neighbours) — a small parchment panel under the Inspector (or a tab in it) listing the 3 rivals with colour dot, name, satisfaction bar, cubes owned, and gold (rounded). The player row is listed first with the same layout. Keep the panel compact: 3 rows + player row.
- Village cubes: House visual + a small white flag icon (Lucide "Flag") at 40% opacity to mark independence.
- Theater tile: deep teal stage curtain drawn with CSS (two #14524A triangles top corners) over a parchment base + Lucide "Drama" icon watermark at 20% opacity. Oil Well tile: dark sand base #8A7A5A with a black pumpjack silhouette drawn with CSS borders (simple vertical + diagonal bars) + Lucide "Fuel" watermark at 20% opacity. Mountain tile: grey gradient #9AA3A7 -> #6E7A80 with a white triangle peak (clip-path) + Lucide "Mountain" watermark at 20% opacity.
- Everything else keeps the Stage 0+1 visual spec exactly (top bar, ticker, dock 210px, inspector 260px, map >= 60%, Cairo font, parchment #FBF3DF).

====================================================================
11. ACCEPTANCE CHECKLIST — VERIFY BEFORE YOU FINISH
====================================================================
[ ] The Stage 0+1 game still loads from its save (migration works): gold, warehouse, population, cubes, day, level, and objectives are preserved; no reset.
[ ] Level 3 unlocks only after Level 2 objectives complete; on unlock, rivals appear in 3 corners and 6 Villages appear adjacent to owned cubes.
[ ] Loyalty starts at 70 on every House cube; Unrest badge appears below 50; Demands badge + 3-day countdown appears below 35 for 2 days; recovery to >= 50 cancels Demands.
[ ] Neglecting a House cube next to a higher-satisfaction rival through Unrest + Demands ends in defection: cube, theme, and 5 people transfer to that rival, with a modal naming the lowest need.
[ ] A rival cube next to the player can defect TO the player under the same rules when player Satisfaction is 15+ higher.
[ ] Defection countdown NEVER decreases while the app is closed (test: set a cube to Demands with 1 day left, close for 10 minutes, reopen — still 1 day left, no defection happened offline).
[ ] A Village joins the adjacent ruler with Reputation >= 70 and 10+ above the next ruler; joining adds 3 people and the cube follows loyalty rules after.
[ ] Rival A expands fast and neglects (satisfaction drifts toward 45); Rival B is slow and beloved (toward 80); Rival C builds Oil Wells and sells Oil daily.
[ ] Theater adds +30 Entertainment (cap 100); Oil Well produces 1 Oil per 120s and Oil trades on the Bourse; Mountain produces 2 Stone per 100s and Stone trades on the Bourse. Bread/Cotton/Clothes still not displayed or traded. No Factory, no Port.
[ ] Cube cap blocks expansion above 25/40/60 by reputation level, with an Arabic message; rivals stop at 30 cubes.
[ ] The "بينما كنت غائباً" report lists Demands cubes first; offline production still caps at 8 hours.
[ ] With Firebase unconfigured, the game still plays fully on localStorage and shows the Settings note; with Firebase configured, the save is in Firestore and server time drives offline simulation.
[ ] No emoji anywhere; no hexagons; no turn button; UI fully Arabic RTL with Cairo font; map >= 60% width; no resource/gold/population ever negative.

Build this extension now, in the existing codebase, following this spec exactly. After building, list any place where the existing Stage 0+1 code forced you to adapt a name or number from this spec, and what you chose.
```

---

## ملاحظات سريعة من بيرو (مش جزء من البرومبت)

- **لا تلصق ده قبل ما المرحلة 0+1 تشتغل وتجتاز قائمة قبولها** — البرومبت مبني على ملفاتها وأرقامها، ولو غيّر Gemini أسماء الملفات أو الأرقام في المرحلة 0+1، لازم تصلّحها الأول أو تقولي وأنا أظبط البرومبت ده عليها.
- **سقف الغياب 8 ساعات متاخد زي ما هو من المرحلة 0+1** — أنت ما اعترضتش عليه لما اتسألت مرتين، فثبّته هنا كمان؛ لو حابب رقم تاني، غيّر رقم واحد في السطر بتاع `28800` في البرومبتين.
- **اللي اتأجّل للمرحلة 3 عمداً:** المصنع والميناء/السوق وسلاسل الإنتاج (خبز/ملابس) ومستويات السمعة الأعلى — البرومبت ده بيمنع Gemini يخترعهم دلوقتي عشان المرحلة 2 تفضل قابلة للاختبار.
- **أخطر حاجة للاختبار في المرحلة دي:** إن الانشقاق مبيكملش وأنت غايب (العد التنازلي واقف أوفلاين) — ده في قائمة القبول مرتين عمداً، لأنه لو اتكسر هتخسر أرضك وأنت نايم.
