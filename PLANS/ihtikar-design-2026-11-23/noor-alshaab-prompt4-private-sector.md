# نور الشعب — البرومبت 4: القطاع الخاص وإنفاق المواطنين

## اللي بيتبني هنا
المواطن بقى عنده فلوس وملف وقدرات (برومبت 2+3) — دلوقتي الفلوس دي **تتحرك**: المواطن بياكل من مخزون المملكة أو يستورد، بيصرف في المطاعم والترفيه حسب ثروته وذكاءه، والأغنى والأذكى فيهم بيطلب يشتري أرض داخلية من الملك بـ3 أضعاف قيمتها ويبني مشروعه الخاص، ويوظّف ناس عن طريق مكتب العمل براتب أعلى من الحكومي — والملك هو اللي يوافق أو يرفض بنفسه. بداية الرأسمالية الداخلية، بقواعد صارمة.

## قرارات قفلتها (فيتوك محفوظ)
1. **الأعمال الخاصة = خدمات وتجارة بس في الجولة دي** (محل/مطعم/مقهى/فندق) — دخلها ذهب من الزبائن فحسابها نضيف؛ المصانع والإنتاج يفضلوا ملكيين لحد ما السوق العالمي (برومبت 8) يديهم مشترين حقيقيين.
2. **الراتب الخاص = راتب التاج +15%** — كده السوق بينافس الملك على الكفاءات من غير مزايدات فوضوية.
3. **طلب أرض واحد بس في الشهر للمملكة كلها، وموافقة الملك شخصية** — مفيش بيع تلقائي ومفيش موافقات أثناء الغياب. قرارك هو صمام سرعة الرأسمالية.
4. **ثيم جديد: الفندق** — انت طلبته مرتين (إنفاق المواطنين + الزوار)، فبيتضاف هنا بتسجيل كامل في كل الجداول.

## البرومبت (الصقه في نفس المشروع — بعد البرومبتات 1 و2 و3)

```
NOOR AL-SHAAB — PROMPT 4: THE PRIVATE SECTOR (citizen spending, a hotel, private land, private jobs).
Already DONE and verified — do not change their rules: Prompts 1-3 (citizen visuals; economy spine with WAGE_BY_THEME payroll, citizenWealth, ledger, anti-inflation bourse; citizen registry with reconcileCitizens, Labor/Housing/Marriage/Police offices, monthly processor order). Frozen: satisfaction weights, staffing priority for CROWN buildings, HOUSE_CAPACITY, MONTH_DAYS = 30, getCubePurchasePrice formula, save key "noor-alshaab-save-v1". Permitted amendments, only where an element explicitly says so: payroll splits crown vs private slots (Element 4); computeStaffing treats private buildings by their ad-filled workers (Element 4); PoliceRecord gains kind 'land_sale' (Element 3).

WORKING METHOD (mandatory):
- Build the NUMBERED ELEMENTS strictly in order. After EACH element, run its paired HARDENING block (H1, H2, ...) before the next element: examine the element through security, philosophical logic (fairness and coherence), mathematical logic, programming logic, and an exploit hunt with pre-emptive fixes.
- You have explicit freedom — and duty — to fix any problem a hardening block uncovers and to raise logic/math/economy/code quality, without violating frozen rules.
- Every gold movement in this prompt is double-sided or an explicit sink: citizen wealth, treasury gold and the citizenWealth aggregate must reconcile exactly (sum of citizens' wealth === citizenWealth after every month).
- Element 7 assembles; Element 8 is the final self-review with numeric tests and an honest per-element + per-hardening report.

====================================================================
ELEMENT 1 — NEW THEME: THE HOTEL (فندق), FULLY REGISTERED
====================================================================
1.1 Add theme 'hotel' and register it in EVERY table that other themes appear in — missing one is a crash:
  THEMES: category 'investment', footprint 'full', unlockLevel 2, goldCost 120, materialCosts { wood: 4, stone: 3 }, workers 3, goldPerCycle 9, cycleSeconds 90, shelters 0.
  WAGE_BY_THEME: hotel 14. MATCH_WEIGHTS: hotel joins the social group (social .50, professional .30, intelligence .20).
  Constants/strings: Arabic name "فندق", a lucide icon (BedDouble) in ResourceIcon, a BuildDock card in the investment category.
  world3d: a buildings.ts model (two-storey block, flat roof terrace, striped entrance awning, small sign board, warm window lights material) and an anchors.ts entry (doorstep on the south edge; staff stand at the doorstep).
  peopleAgents text: going-line "رايح يشتغل في الفندق", arrived-line "يستقبل ضيوف الفندق"; themeToWorkerRole('hotel') = 'manager'.
HARDENING 1:
  - Programming logic: write a completeness self-check — iterate all ThemeIds and assert each has name, icon, wage (or workers=0), match weights (or workers=0), anchors and a building model case; report any gap instead of shipping it.
  - Design coherence: the hotel must read as a hotel at a glance (sign + awning + lit windows), not a recolored house.

====================================================================
ELEMENT 2 — CITIZEN SPENDING ENGINE (monthly, inside the monthly processor AFTER payroll)
====================================================================
2.1 New state: lastMonthStats { foodRevenue: 0, leisureRevenue: 0, businessTax: 0, importSink: 0, leisureSink: 0 } reset each month, and accumulator monthlyBusinessTax = 0 (Element 4).
2.2 FOOD (every household, head pays; adult members contribute if the head is short — deduct in order head, spouse, adult children):
  unitCost = round(2 * clamp(state.inflationIndex, 80, 160) / 100) gold per citizen per month. Household cost = householdSize * unitCost.
  If a staffed shop or grand_market exists AND warehouse total food >= population: buy from the kingdom — warehouse food decreases by population units (consume from the largest food pile first among fish/crops/wheat/meat/bread), treasury += population * unitCost, foodRevenue += the same, citizens pay. One aggregated ledger entry { kind: 'shop', amount: +total, labelAr: "مبيعات غذاء للمواطنين" }.
  Otherwise: IMPORTS — citizens pay cost * 1.5 (rounded), the gold leaves the kingdom entirely (importSink += paid), no warehouse or treasury change.
  A household that cannot pay in full buys what it can (whole units only); unmet citizens are counted into lastMonthStats.unmetFood (default 0) — data for the future Advisor, no satisfaction change in this prompt.
2.3 LEISURE (per citizen aged 15+, at most one leisure spend per citizen per month, venues must be STAFFED — royal or private — and each staffed venue serves at most 20 leisure visitors per month):
  Dining: wealth >= 30 and social >= 40 -> restaurant spend 6, else cafe spend 4 (restaurant preferred if both exist).
  Theater: wealth >= 20 -> spend 3 (only if no dining happened).
  Hotel stay: wealth >= 200 -> 5% monthly chance, spend 15 (only if a staffed hotel exists).
  Every leisure spend splits: 70% to the venue owner (treasury if the venue cube is royal; the owner citizen's wealth if private — rounding: owner gets floor(0.7 * spend), sink gets the rest), 30% leaves the kingdom (leisureSink). leisureRevenue += owner share. One aggregated ledger entry for the treasury's leisure share { kind: 'shop', labelAr: "إنفاق المواطنين: مطاعم وترفيه وفنادق" } — private owners' shares are citizen-to-citizen (no ledger entry, but the aggregate invariant must still hold).
2.4 INTELLIGENCE SHAPES BEHAVIOR: citizens with intelligence >= 65 skip luxury (theater/hotel) spending while saving toward land (Element 3) — their surplus stays in their wealth. Citizens with intelligence < 35 take leisure chances TWICE (a second independent roll). Everyone else: normal.
2.5 Processing order inside the month: payroll (existing) -> food -> leisure -> land requests (Element 3) -> private matching (Element 4). All deductions clamp at the citizen's current wealth — wealth can NEVER go negative.
HARDENING 2:
  - Mathematical logic: prove conservation — for a test month, (sum of all citizen wealth losses) === (treasury gains) + (sinks) + (private owners' gains), to the gold piece; food units sold never exceed warehouse food; import path creates no gold and no food.
  - Exploit hunt: venue capacity (20/month) caps dining revenue farming; a citizen cannot spend the same gold twice across categories (sequential deductions on live balances); unmet-food counting cannot be farmed for future rewards (it is data only).
  - Philosophy: essentials before luxuries, always; the poor citizen's last coins are never taken by entertainment (leisure requires wealth thresholds above the food cost he just paid).
  - Programming logic: the spending step is idempotent per month (guarded by the processor's month marker) — re-running the month must not double-charge.

====================================================================
ELEMENT 3 — PRIVATE LAND PURCHASE (المواطن يشتري من الملك بـ3 أضعاف)
====================================================================
3.1 State: landRequests: LandRequest[] { id, citizenId, cubeId, price, month, businessThemeId }, and Citizen gains deniedLandMonth: number | null.
3.2 Eligibility (citizen): age >= 18, intelligence >= 50, employed OR wealth >= 2 * price, owns no private plot, no denial in the last 3 months. Target cube: owner 'player', privateOwnerId is null (add Cube.privateOwnerId: number | null, default null), has NO theme in either slot, is NOT rocky, is NOT the palace cube, and no other pending request targets it. price = 3 * getCubePurchasePrice(cubes, cube).
3.3 Generation (monthly, in the processor): at most ONE new request per month for the whole kingdom, and only while privatePlots < floor(ownedCubes * 0.25). Pick the eligible citizen with the highest (wealth * intelligence); his target = the eligible cube nearest to his home cube; his intended business by top attribute: social -> restaurant (cafe if wealth < restaurant goldCost + 40), intelligence -> hotel (shop if wealth < hotel goldCost + 60), otherwise shop. Requests expire unanswered after 2 months.
3.4 The king decides (the only player clicks in this prompt): the Palace panel gains a "طلبات شراء أراضٍ" section listing each pending request (citizen name, age, job, wealth, intelligence, cube location described as distance from the palace, price, intended business) with Approve / Reject buttons dispatching RESOLVE_LAND_REQUEST { requestId, approve }.
  On approve — RE-VALIDATE first (citizen alive in the kingdom, wealth >= price, cube still royal and empty, cap not reached); if validation fails the request lapses silently. On success: citizen.wealth -= price; gold += price; ledger { kind: 'land', amount: +price, labelAr: "بيع أرض للمواطن {name}" }; cube.privateOwnerId = citizenId; PoliceRecord { kind: 'land_sale', textAr naming citizen, cube and price }.
  On reject: request removed; citizen.deniedLandMonth = current month.
3.5 Construction (next monthly processor after approval): the owner builds his intended business on the plot: pays the theme's goldCost from his wealth and its materialCosts — materials are taken from the warehouse when available and charged to him at current bourse prices (paid to the treasury, ledger { kind: 'materials', amount: +charged, labelAr: "خامات بناء خاص" }); missing materials are imported at +25% (sink). If he can no longer afford construction, the plot stays empty and he retries next month (max 3 retries, then the plot reverts to the crown with no refund — stated in the request card text so the rule is known before approval).
HARDENING 3:
  - Security/logic: approval uses the price STORED in the request (no re-pricing between request and approval — no bait-and-switch in either direction); double-clicking approve cannot double-charge (the request is consumed by the first resolution).
  - Exploit hunt: a citizen cannot hold two plots, cannot request while a request is pending, and cannot be gifted a plot by save-editing without hydrate clamping (privateOwnerId pointing at a non-existent citizen is cleared on load).
  - Philosophy: once granted, property is real — the crown cannot seize a plot back; the ONLY reversion paths are owner emigration (Element 4 assembly rule) and the stated 3-retry construction failure. The king's power is the approval gate, not confiscation.
  - Mathematical logic: the 25% cap uses floor and live owned-cube counts at generation time — the kingdom can never drift majority-private by rounding.

====================================================================
ELEMENT 4 — PRIVATE JOBS & THE PAYROLL SPLIT (مكتب العمل يخدم القطاعين)
====================================================================
4.1 Citizen gains employerId: number | null (null = the crown). State gains privateAds: PrivateAd[] { id, ownerId, cubeId, themeId, wage, filledBy: number | null }.
4.2 Ads: when a private business exists with unfilled worker slots, one ad per slot is posted automatically (wage = round(WAGE_BY_THEME[themeId] * 1.15)). Ads close automatically if the building is demolished or the owner emigrates.
4.3 Matching (monthly, AFTER crown matching from Prompt 3): candidates = citizens with active CVs (unemployed). Score with the same MATCH_WEIGHTS as the crown, deterministic tie-break by citizen id. On fill: citizen.jobCubeId/jobThemeId set, citizen.employerId = ownerId, ad.filledBy = citizenId.
4.4 STAFFING TRUTH (permitted amendment): computeStaffing counts a PRIVATE building's staffed workers as exactly the citizens whose jobCubeId === cube.id AND employerId === cube.privateOwnerId. Crown buildings keep the existing population-priority staffing untouched. Production (including goldPerCycle) therefore only runs for private businesses whose ads are actually filled.
4.5 PAYROLL SPLIT (permitted amendment to Prompt 2/3 payroll): crown slots are paid by the treasury exactly as before. Private slots are paid by their owner at the same payroll moment: wage = the ad's wage; if owner.wealth >= wage -> owner.wealth -= wage, worker.wealth += wage; if not -> pay nothing, RELEASE the worker (job fields cleared, employerId = null, CV active, ad reopens). Private wages never touch treasury gold and never create arrears (arrears are a crown concept).
4.6 PRIVATE REVENUE: when production grants goldPerCycle for a private cube (shop/restaurant/cafe/hotel), split it: ownerShare = floor(gain * 0.9) credited to the owner citizen's wealth; tax = gain - ownerShare added to treasury gold and accumulated into monthlyBusinessTax; at month end, if monthlyBusinessTax > 0, one ledger entry { kind: 'shop', amount: +monthlyBusinessTax, labelAr: "ضرائب أعمال خاصة" } and the accumulator resets.
HARDENING 4:
  - Programming logic (the big invariant): treasury payroll total on a mixed kingdom === crown slots only — assert in tests; sum(citizen wealth) === citizenWealth still holds after a payroll with private payments and revenue splits (all flows are transfers or explicit sinks).
  - Exploit hunt: no poaching — private ads draw ONLY from the unemployed CV pool, so the crown never loses a worker mid-assignment to a higher private wage; changes happen at month boundaries only. An owner cannot employ himself or his spouse in his own ad (household labor is not a wage exploit).
  - Mathematical logic: the 90/10 split is computed per grant with floor on the owner share, so rounding always favors the treasury by < 1 gold per grant — bounded and declared.
  - Philosophy: the private wage premium (+15%) is the market's honest signal — the crown competes for talent by being the stable employer (arrears aside), not by banning competition.

====================================================================
ELEMENT 5 — VISIBILITY: THE KING SEES HIS CAPITALISTS
====================================================================
5.1 Labor Office tab gains "إعلانات القطاع الخاص": each ad (business, owner name, wage, filled by whom or "شاغرة").
5.2 Inspector on a private cube shows "ملكية خاصة" with the owner's name, his business, and its staffed state; the 3D world draws a small golden pennant sprite above each private building (reuse the price-tag sprite machinery, cached, rebuilt on the ownership signature like purchasable markers).
5.3 Palace treasury section gains two lines from lastMonthStats: citizen food+leisure revenue to the crown, and business tax collected.
HARDENING 5:
  - Truthfulness: every number shown (owner wealth excluded — private) must be the same number the logic used; the pennant appears if and only if privateOwnerId is set on a built cube.
  - Design rule: no panel auto-opens when a request arrives — a small badge count on the Palace chip is the only signal.

====================================================================
ELEMENT 6 — OFFLINE PARITY
====================================================================
6.1 simulateOfflineProgress runs the same monthly steps for crossed months (spending, private payroll, revenue splits, request generation and EXPIRY) — but land requests are NEVER approved offline: they wait for the king or expire. AwayReport gains { citizenSpentTotal, businessTaxTotal } and one line when non-zero: "أثناء غيابك: المواطنون أنفقوا {citizenSpentTotal} ذهب، وضرائب الأعمال {businessTaxTotal}".
6.2 Hydrate defaults: privateOwnerId null on all cubes, landRequests [], privateAds [], employerId null, lastMonthStats zeroed.
HARDENING 6:
  - Consistency: after offline simulation, sum(citizen wealth) === citizenWealth and no private slot is marked staffed without a living holder — assert in the self-review.

====================================================================
ELEMENT 7 — ASSEMBLY
====================================================================
7.1 The loop closes: wages (crown + private) -> citizen wealth -> spending (food from the kingdom's own shelves, leisure at royal and private venues) -> private revenue and taxes -> savings -> land at 3x -> new private employers. Every step is visible in the ledger, the offices, or the treasury panel.
7.2 Emigration cleanup (extends Prompt 3 reconcile): when a plot owner emigrates, his plot reverts to the crown (privateOwnerId = null, building becomes royal, his ads close, his workers are released to the CV pool, PoliceRecord kind 'land_sale' is NOT reused — write a 'dissolution'-free note via a housing-kind record with textAr "عادت أرض {name} للتاج لهجرته").

====================================================================
ELEMENT 8 — FINAL SELF-REVIEW, NUMERIC TESTS & REPORT (mandatory, last)
====================================================================
8.1 tsc --noEmit = zero errors; npm run build succeeds; no @ts-ignore. Run the Element 1 completeness self-check and report it.
8.2 Numeric tests (report outputs):
  (a) Spending conservation: fixed kingdom, one rich citizen (wealth 500, social 80), one staffed restaurant — after one month: his wealth fell by exactly 6 (dining) plus his food share; treasury gained floor(70%) shares; sinks match to the gold piece; sum invariant holds.
  (b) Food flows: warehouse food 100, population 10, staffed shop -> food becomes 90 and treasury += 10 * unitCost. Repeat with food 0 -> imports: treasury unchanged, citizens paid 1.5x, importSink > 0.
  (c) Land: eligible citizen (wealth 1000, intelligence 70) and a cube priced 40 -> request price exactly 120; approve -> citizen -120, treasury +120, privateOwnerId set, ledger + police record exist; a second request by the same citizen is never generated; reject path leaves all balances untouched and starts the 3-month cooldown.
  (d) Payroll split: mixed kingdom (one royal farm, one private shop with one filled ad at wage round(12 * 1.15) = 14) -> treasury pays only the farm wages; owner pays 14; insolvent owner (wealth 5) -> worker released, wealth stays 5, no negatives.
  (e) Staffing truth: private shop with an unfilled ad grants NO goldPerCycle over 200 ticks; after the ad fills, revenue splits 90/10 with the treasury tax accumulated.
  (f) Marathon: 300 simulated days on a growing mixed kingdom — after every month: sum(wealth) === citizenWealth; private plots <= floor(owned * 0.25); no citizen wealth < 0; treasury gold === starting gold + sum of all ledger amounts since (ledger reconciliation).
  (g) Regression: Prompt 2 payroll totals on a royal-only kingdom are unchanged; fresh satisfaction still 85; a village still joins after 2 loyal days.
8.3 Report: one line per element "Element N: DONE / PARTIAL / FAILED — evidence", one line per hardening "H N: PASS / ISSUES FOUND+FIXED / FAILED — what was found", plus tsc/build verbatim and the outputs of 8.2. Never claim DONE or PASS without evidence.

Build Elements 1-8 now, in order, hardening each element right after building it.
```

## بعد ما يتبني — فحصي أنا
- كل فحوصات البرومبتات 1-3 (بوابات + 54 منطق + اقتصاد + ماراثون مواطنين) ضد التراجع.
- فحوصات جديدة: حفظ الذهب في الإنفاق (ولا قطعة بتتخلق أو بتختفي من غير سبب)، تدفقات الغذاء والاستيراد، سعر الأرض ×3 بالضبط وإعادة التحقق عند الموافقة، فصل المرتبات حكومي/خاص، حقيقة التوظيف الخاص (مفيش إيراد من غير عمال فعليين)، ومصالحة سجل الخزنة مع رصيد الذهب عبر 300 يوم.
