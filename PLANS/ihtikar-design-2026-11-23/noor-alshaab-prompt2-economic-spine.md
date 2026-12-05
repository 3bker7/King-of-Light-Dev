# نور الشعب — البرومبت 2: العمود الفقري الاقتصادي

## إيه اللي فيه وليه
المرحلة دي هي أساس كل اللي جاي (رواتب حقيقية، مواطن معاه فلوس، اقتصاد مش بيطبع ذهب من الهوا):
1. **مواد بناء لكل مبنى** (مش 4 بس زي دلوقتي) + كارت متطلبات واضح وزر «اشترِ الناقص» وزر «ابنِ منتج الناقص» — بمواصفة سترونج هولد: مفيش بناء من غير خاماته.
2. **نظام رواتب شهري**: كل وظيفة ليها أجر، بيتحسب من العمال المُعيّنين فعلياً وبيتخصم من الخزنة كل 30 يوم لعب، وبيروح لمحافظ المواطنين. الخزنة فاضية؟ متأخرات + سقف رضا لحد السداد — قرار له عاقبة.
3. **ضد التضخم**: البورصة بقت ترجع لأسعارها الأساسية (mean reversion) بدل المشي العشوائي، بسقوف صارمة، و«مؤشر غلاء» معلن في نشرة البورصة.
4. **سجل خزنة** (واردات/صادرات) جوه بطاقة القصر: كل ذهب داخل وخارج متسجل بسببه.
حماية المستوى 1 ثابتة: مفيش تكاليف مواد أصلاً في المستوى 1، وهدية خامات عند فتح المستوى 2 عشان اللاعب ما يتحبسش.

## البرومبت (الصقه في نفس المشروع — بعد البرومبت 1)

```
NOOR AL-SHAAB — PROMPT 2: THE ECONOMIC SPINE (building materials, monthly payroll, anti-inflation bourse, treasury ledger).
Already DONE and verified — do not rebuild or change their rules: game core, villages, palace pricing, Prompt 1 citizen realism (anchors, street paths, truthful text, scale, lighting). Frozen: satisfaction weights, staffing priority order, village join rule, sell price = 70% of buy, the four existing materialCosts values (workshop {wood:4, stone:2}, grand_market {wood:6, stone:4}, mosque {stone:6, wood:2}, theater {wood:4}), save key "noor-alshaab-save-v1".

WORKING METHOD (mandatory):
- Build the NUMBERED ELEMENTS strictly in order; finish each before the next.
- Element 7 assembles everything; Element 8 is a mandatory self-review: re-read each element, run the numeric self-tests defined there, report per-element status honestly.
- Every number in this prompt is exact. Do not invent different values.

====================================================================
ELEMENT 1 — DATA: FULL MATERIAL COSTS + WAGE TABLE + MONTH (src/game/constants.ts)
====================================================================
1.1 Add materialCosts to EVERY buildable theme (keep the existing four values untouched):
  house {wood:2} | well {stone:1} | farm {wood:1} | wheat_farm {wood:1} | orchard {wood:1} | pasture {wood:1} | sea {} | forest {} |
  bakery {wood:2, stone:2} | restaurant {wood:3, stone:2} | cafe {wood:2, stone:1} |
  quarry {wood:2} | iron_mine {wood:3} | copper_mine {wood:3} | gold_mine {wood:4} | gem_mine {wood:4} | oil_well {wood:3, iron:2} |
  warehouse_bldg {wood:3, stone:1} | jeweler {wood:1, stone:2} | shop {wood:2, stone:1} | trade_office {wood:3, stone:1} |
  garden {wood:1} | clinic {wood:2, stone:3} | school {wood:3, stone:2} | palace: never player-built (no costs).
1.2 Export WAGE_BY_THEME (monthly gold per staffed worker, by workplace theme):
  well 8 | farm 10 | wheat_farm 10 | orchard 10 | pasture 10 | forest 10 | sea 12 | quarry 12 | bakery 12 | restaurant 12 | cafe 12 | shop 12 |
  grand_market 14 | school 14 | theater 14 | trade_office 16 | workshop 16 | clinic 16 | iron_mine 16 | copper_mine 16 |
  gold_mine 18 | gem_mine 18 | oil_well 18 | jeweler 18 | warehouse_bldg 10. Themes with workers = 0 pay nothing.
1.3 Export MONTH_DAYS = 30 and PRICE_BANDS = { level1: { lo: 0.8, hi: 1.25 }, level2: { lo: 0.6, hi: 1.6 } }.

====================================================================
ELEMENT 2 — MATERIAL COSTS ENFORCED + REQUIREMENTS CARD
====================================================================
2.1 Rule: material costs apply ONLY in Level >= 2. In Level 1 they are waived completely (canPlaceThemeOnCube / checkMaterialCosts must treat every material cost as satisfied in Level 1). The existing deduction on successful placement stays.
2.2 When Level 2 unlocks (the existing level-up flow), grant a one-time materials gift: +8 wood, +4 stone, with a toast "هدية المستوى الثاني: +8 خشب، +4 حجر".
2.3 Requirements card: in BuildDock's theme cards AND in the Inspector placement panel, show each material cost as a chip "🪵 خشب 2/5" — green when the warehouse covers it, red when short. (Use the existing ResourceIcon, no emoji.)
2.4 When a selected theme is short on materials, show two buttons under the card:
   - "اشترِ الناقص من البورصة": computes the missing amounts, total = sum(missing x current bourse price). If gold >= total: dispatch new action BUY_MATERIALS { items } which deducts gold, adds the resources, records a ledger entry (Element 4). If gold < total: button disabled with the needed total shown.
   - "ابنِ منتج الناقص": for wood arms Forest, for stone arms Quarry, using the existing arm-theme + focusOnCube navigation (focus nearest owned empty cell for forest; nearest owned rocky cell for quarry, else nearest purchasable rocky cell). If both are missing, it targets the first missing one.
2.5 New reducer action BUY_MATERIALS in gameState.ts: validates gold, applies atomically (all items or none).

====================================================================
ELEMENT 3 — MONTHLY PAYROLL + CITIZEN WALLETS (new src/game/payroll.ts)
====================================================================
3.1 New GameState fields (with hydrate defaults for old saves): citizenWealth = 0, arrears = 0, lastPayroll = null, dailyShopGold = 0, inflationIndex = 100, ledger = [].
3.2 computeMonthlyPayroll(cubes, population): reuse computeStaffing so ONLY actually-staffed workers are paid. Return { workers, due, perTheme } where due = sum over staffed slots of WAGE_BY_THEME[theme of that slot].
3.3 Payroll moment: inside the TICK day-rollover branch in gameState.ts, AFTER processDayRolloverPeople and the bourse rollover, when the NEW day satisfies (newDay - 1) % MONTH_DAYS === 0 and newDay > 1 (days 31, 61, 91...), run payroll exactly once:
   owed = arrears + due; paid = min(gold, owed); gold -= paid; citizenWealth += paid; arrears = owed - paid;
   lastPayroll = { day: newDay, workers, due, paid }; ledger entry { kind: 'payroll', amount: -paid }; toast: paid in full -> "تم صرف رواتب الشهر: {paid} ذهب لـ{workers} عامل"; short -> "تحذير: الخزنة لم تكفِ الرواتب — متأخرات {arrears} ذهب".
3.4 Arrears consequence: while arrears > 0, the satisfaction stored by the reducer is capped at 50 (apply Math.min(50, satisfaction) alongside the existing hunger cap). The cap lifts automatically the month arrears reach 0.
3.5 Shop gold accounting: wherever shop/grand_market gold is granted during production application in the reducer, also add the same amount to dailyShopGold. At each day rollover, if dailyShopGold > 0 push ledger entry { kind: 'shop', amount: +dailyShopGold } and reset it to 0.

====================================================================
ELEMENT 4 — TREASURY LEDGER (سجل الخزنة)
====================================================================
4.1 Type LedgerEntry { id: string, day: number, kind: 'land'|'build'|'trade'|'shop'|'objective'|'payroll'|'materials'|'gift', amount: number, labelAr: string }. state.ledger is capped at the last 80 entries (drop oldest).
4.2 Record entries in the reducer at the exact points gold moves: BUY_CUBE -> { land, -price, "شراء أرض" }; PLACE_THEME gold part -> { build, -goldCost, "بناء {theme name}" } (materials are resources, not gold — no entry); TRADE (executeTrade) -> { trade, net gold delta, "بورصة" }; objective reward granted -> { objective, +reward, "مكافأة هدف" }; BUY_MATERIALS -> { materials, -total, "شراء خامات" }; Level-2 gift is resources, not gold — no entry. Payroll and shop entries come from Element 3.
4.3 Palace treasury UI: in the Inspector's palace panel add a "خزنة المملكة" section: this month's total IN, total OUT and NET (sum ledger entries whose day falls in the current month window: days (floor((day-1)/30)*30 + 1) .. day); last payroll line (workers/due/paid or "لا توجد رواتب بعد"); average citizen wealth = floor(citizenWealth / max(1, population)) shown as "متوسط ثروة المواطن"; a red arrears warning when arrears > 0; and the last 8 ledger entries (day, label, signed amount colored).

====================================================================
ELEMENT 5 — ANTI-INFLATION BOURSE (rewrite internals of rolloverBoursePrices, same signature)
====================================================================
5.1 Per resource, per day: base = BASE_PRICES[resource]; revert = (base - price) * 0.10;
   pressurePct = clamp(-(dailySold - dailyBought) * 0.004, -0.06, +0.06) (heavy player selling pushes the price DOWN);
   noisePct = random in ±3.5% (Level 1) or ±7% (Level 2) — exactly half the old drift;
   raw = price + revert + price * (pressurePct + noisePct);
   newPrice = clamp(round(raw), max(1, floor(base * band.lo)), ceil(base * band.hi)) using PRICE_BANDS for the level.
5.2 Inflation index: basket weights { fish: 3, crops: 3, wheat: 2, meat: 2, bread: 2, wood: 2, stone: 1 }; index = round(100 * sum(w * price/base) / sum(w)). Store into state.inflationIndex at each rollover (gameState wires the returned value).
5.3 BoursePanel header gains one line: "مؤشر الغلاء: {inflationIndex}" colored green < 110, amber 110-130, red > 130. Once per month, if index > 130 at rollover, toast "تحذير الخزنة: مؤشر الغلاء مرتفع ({index}) — راجع نشرة البورصة". No other newsletter changes in this prompt.

====================================================================
ELEMENT 6 — OFFLINE PARITY + SAVE MIGRATION
====================================================================
6.1 simulateOfflineProgress: for each full 30-day block inside the offline span (at most 3, matching the 96-day cap), apply one payroll computed from the SAVED cubes/population staffing: gold floor 0, shortfall accumulates into arrears, citizenWealth += paid. AwayReport gains payrollPaid (total) and arrearsAdded; the Away Report UI shows a line "رواتب دُفعت أثناء غيابك: {payrollPaid}" when > 0.
6.2 hydrateGameState: default every new field from Element 3.1/4.1 when absent; old saves must load with zero behavior change beyond the new systems starting empty.

====================================================================
ELEMENT 7 — ASSEMBLY
====================================================================
7.1 One coherent flow: place building (materials gate + card + buy/build-missing) -> staffing pays wages monthly -> wages become citizenWealth -> ledger explains every gold movement -> bourse prices stay anchored and the inflation index is visible in both the Bourse and the Palace treasury section.
7.2 Nothing from Prompt 1 regresses: anchors, street paths, truthful citizen text, scale and lighting untouched.

====================================================================
ELEMENT 8 — SELF-REVIEW, NUMERIC TESTS & REPORT (mandatory, last)
====================================================================
8.1 tsc --noEmit = zero errors; npm run build succeeds. Fix in files you touched; no @ts-ignore.
8.2 Numeric self-tests (dev self-test or temporary harness — report the outputs):
   (a) Payroll math: craft a Level-2 state with known staffed buildings; assert computeMonthlyPayroll due equals the hand sum of WAGE_BY_THEME x staffed workers from computeStaffing.
   (b) Arrears: same state with gold = 0 -> after a payroll day, paid = 0, arrears = due, and stored satisfaction <= 50; then grant gold, next payroll clears arrears to 0 and the cap lifts.
   (c) Materials: in Level 2, placing a house with wood = 0 is rejected; with wood = 2 it succeeds and wood becomes 0; in Level 1 the same placement ignores materials entirely.
   (d) Bourse bands: run rolloverBoursePrices 1000 times with dailySold = 10000, dailyBought = 0 at Level 2: every price stays inside [0.6x, 1.6x] of base and the final price is BELOW the start (selling pressure works); with zero trades for 60 days the price ends within 10% of base (mean reversion works).
   (e) Ledger: perform buy-cube, place-theme, trade, and a payroll on a test state — exactly one entry of each kind with correct signed amounts.
   (f) Offline: a save simulated 65 days offline applies exactly 2 payrolls and reports payrollPaid > 0 when buildings are staffed.
8.3 Final report: one line per element "Element N: DONE / PARTIAL / FAILED — evidence", plus tsc/build results verbatim and the numeric outputs of 8.2. Never claim DONE without evidence.

Build Elements 1-8 now, in order.
```

## بعد ما يتبني — فحصي أنا
- بوابات: tsc + build + اختبارات المنطق الـ54 (منع أي تراجع).
- حزمة اختبارات جديدة للاقتصاد: حساب رواتب يدوي مقابل الدالة، متأخرات وسقف رضا، بوابة مواد في المستويين، نطاقات البورصة تحت ضغط بيع شديد 1000 مرة، سجل الخزنة لكل حركة، وأوفلاين 65 يوم = مرتبين بالضبط.
- تقرير عنصراً عنصراً قبل كتابة البرومبت 3 (دورة الحياة والمكاتب).
