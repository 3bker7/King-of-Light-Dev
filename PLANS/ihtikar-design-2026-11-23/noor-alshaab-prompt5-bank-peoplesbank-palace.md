# نور الشعب — البرومبت 5: البنك الشرعي، بنك الشعب، قصر الشعب (النسخة المحلية)

## اللي بيتبني هنا
اقتصاد العالم كان ناقصه الطرف التاني: مين بيقرض، ومين بياخد الأراضي المحجوزة، وفين بتروح فلوس الاستيراد والترفيه اللي كانت «بتختفي». البرومبت ده بيقفل الدايرة:
- **البنك الشرعي** بيقرض الملك بضمان أراضٍ فاضية بقيمة القرض — بربح ثابت معلوم 10% **لا يزيد مع التأخير أبداً** (مفيش فوائد ولا غرامات ربوية؛ العقوبة الوحيدة: حجز الضمان بعد 3 شهور تخلف).
- الأراضي المحجوزة بتروح لـ**بنك الشعب**: بوت اقتصادي بخزنة ومحفظة بورصة وصافي ثروة معلن — بيشتري الرخيص ويبيع الغالي (وتداوله بيحرّك أسعار بورصتك فعلاً)، وبيبيعك أراضيك المحجوزة بسعر أعلى. بيكسب وبيخسر قدام عينك.
- **قصر الشعب** هو سلطة اللعبة وخزنتها المركزية: بيستقبل مصارف الاستيراد والترفيه (اللي كانت بتتبخر)، ومنه البنك الشرعي بيقرض — فلو اللاعبين اتخلفوا كتير، سيولته بتنزف فعلاً.

## قرارات قفلتها (فيتوك محفوظ)
1. **القروض للملك بس في النسخة المحلية** — قروض المواطنين ولاعبين آخرين هتيجي مع بنك الشعب في متعدد اللاعبين (برومبت 8)، عشان ما نبنيش نظامين ائتمان في جولة واحدة.
2. **مفيش حجز أراضي أثناء غيابك**: شهور الأوفلاين بتتأجل أقساطها مش بتتحسب تخلف — انت اخترت القرض وانت صاحي، والعقاب على الإهمال وانت بتلعب بس.
3. **سعر استرداد الأرض المحجوزة 1.2× قيمتها** وبينزل تدريجياً لـ1.0× بعد 12 شهر — البنك مش جمعية خيرية، بس مش هيخنقك للأبد.

## البرومبت (الصقه في نفس المشروع — بعد البرومبتات 1 إلى 4)

```
NOOR AL-SHAAB — PROMPT 5: THE ISLAMIC BANK, THE PEOPLE'S BANK BOT & THE PALACE OF THE PEOPLE (local edition).
Already DONE and verified — do not change their rules: Prompts 1-4 (citizen visuals; economy spine; citizen registry & offices; private sector with citizen spending whose import/leisure sinks currently leave the kingdom). Frozen: satisfaction weights, staffing rules, payroll rules, MONTH_DAYS = 30, getCubePurchasePrice, save key "noor-alshaab-save-v1". Permitted amendments, only where an element says so: Prompt 4's sinks now credit the Palace of the People instead of vanishing (Element 1); Cube.owner gains the value 'bank' (Element 3); OfficeFax.office gains 'bank' (Element 3).

WORKING METHOD (mandatory):
- Build the NUMBERED ELEMENTS strictly in order. After EACH element, run its paired HARDENING block (H1, H2, ...) before the next element: security, philosophical logic, mathematical logic, programming logic, and an exploit hunt with pre-emptive fixes.
- You have explicit freedom — and duty — to fix any problem a hardening block uncovers and to raise logic/math/economy/code quality, without violating frozen rules.
- WORLD MONEY CONSERVATION is the supreme law of this prompt: the financing system creates NO gold. Every gold piece moves between named accounts (king treasury, citizens, People's Bank, Palace of the People) or is a previously-declared production faucet / sink. If a flow cannot name its source and destination, it is a bug.
- Element 7 assembles; Element 8 is the final self-review with numeric tests and an honest per-element + per-hardening report.

====================================================================
ELEMENT 1 — THE PALACE OF THE PEOPLE (قصر الشعب): THE WORLD'S TREASURY
====================================================================
1.1 State: palaceOfPeople { gold: number } starting at 1000 on fresh games and on hydrate-migration.
1.2 Reroute the sinks (permitted amendment to Prompt 4): wherever citizen import spending and leisure sink shares were destroyed, they now credit palaceOfPeople.gold by the same amounts. Kingdom-side totals (what citizens paid, what the treasury earned) do not change by a single gold piece — only the destination of the sink changes, and lastMonthStats keeps reporting the amounts.
1.3 The Palace is the Islamic Bank's liquidity source (Element 2) and the future receiver of world fees (embassy fees arrive in a later prompt — do not build them here).
HARDENING 1:
  - Mathematical logic: rerouting must be a pure destination change — write the conservation check: for a fixed test month, citizens' total paid and treasury's total gained are IDENTICAL before/after this element; only palaceOfPeople.gold differs (+sink total).
  - Programming logic: palaceOfPeople.gold is a single field updated in exactly the sink sites and the loan flows of Element 2 — grep your diff and prove no other writer exists.

====================================================================
ELEMENT 2 — THE ISLAMIC BANK (البنك الشرعي): FINANCING AGAINST LAND
====================================================================
2.1 Sharia structure (hard rules, reflected in UI wording): financing profit is a FIXED, pre-agreed 10% of the principal, declared at signing; the total repayable NEVER grows with time, lateness or anything else; there are no late fees and no compounding — the only consequence of default is collateral seizure (Element 3). UI wording uses "تمويل" and "ربح معلوم ثابت", never "فائدة".
2.2 State: bankTrust: number (0..100, starts 70); bankLoans: BankLoan[] with at most ONE active loan. BankLoan { id, principal, repayable, paidSoFar, termMonths, monthsElapsed, missedCount, deferredDue, collateralCubeIds: number[], status: 'active'|'repaid'|'defaulted', startMonth }.
   Cube gains collateralLoanId: number | null (default null) marking locked collateral cubes.
2.3 Taking financing — reducer action TAKE_LOAN { principal, termMonths, collateralCubeIds }, validated inside the reducer (UI validation is not trusted):
   - principal between 100 and maxLoan = 100 + bankTrust * 19 (trust 70 -> 1430, trust 100 -> 2000); termMonths in {3, 6, 12}; no other active loan.
   - Collateral: every listed cube is owner 'player', EMPTY (no theme in either slot), NOT rocky, NOT the palace cube, privateOwnerId null, collateralLoanId null; the SUM of getCubePurchasePrice over the list >= principal.
   - Liquidity: palaceOfPeople.gold >= principal, else the action is rejected (no partial loans).
   - On success: palaceOfPeople.gold -= principal; gold += principal; repayable = round(principal * 1.10); each collateral cube.collateralLoanId = loan.id; ledger { kind: 'trade', amount: +principal, labelAr: "تمويل البنك الشرعي" } (kinds are frozen — reuse 'trade').
2.4 Installments (inside the monthly processor, AFTER payroll and citizen spending, only for months processed during ACTIVE play — see Element 6 for offline): monthly due = deferredDue + (installment for this month), where the scheduled installment = ceil(repayable / termMonths) except the final month which is exactly (repayable - paidSoFar). If treasury gold >= due: pay (gold -= due; palaceOfPeople.gold += due; paidSoFar += due; deferredDue = 0). If not: pay nothing, missedCount += 1, deferredDue += this month's scheduled installment, and push an officeFax { office: 'bank', textAr: "البنك الشرعي: تعذّر سداد قسط هذا الشهر ({missedCount}/3) — الأراضي المرهونة في خطر" } (at most one per month). Loan completes when paidSoFar >= repayable: status 'repaid', collateral unlocked, bankTrust = min(100, bankTrust + 10), toast of thanks. Early settlement: action REPAY_LOAN_FULL pays (repayable - paidSoFar) at once if affordable, same completion effects.
2.5 Default: when missedCount reaches 3 -> Element 3 seizure executes immediately in the same processor step; bankTrust = max(0, bankTrust - 40).
HARDENING 2:
  - Exploit hunt: collateral cubes are LOCKED — PLACE_THEME, private land requests (Prompt 4), and any ownership change must refuse cubes with collateralLoanId set (check inside the reducer/helpers, not only the UI); a cube cannot collateralize two loans (there is only one active loan, and the field proves it); the player cannot take a loan, spend the gold, and sell the collateral — the lock is the fix, verify it.
  - Mathematical logic: sum of all scheduled installments === repayable EXACTLY (final-month adjustment); paidSoFar never exceeds repayable; maxLoan formula is monotone in trust.
  - Philosophy: the bank never profits from your lateness (the 10% is fixed at signing — time is not sold); punishment is losing the pledged land, exactly as agreed. The contract is the contract.
  - Security: TAKE_LOAN re-validates EVERYTHING from state (a forged UI state with someone else's cube ids or an inflated principal must fail closed).

====================================================================
ELEMENT 3 — SEIZURE & THE PEOPLE'S BANK (بنك الشعب): A BOT WITH A BALANCE SHEET
====================================================================
3.1 Cube.owner gains 'bank' (permitted amendment). Seizure: for each collateral cube — owner = 'bank', collateralLoanId = null; the loan's status = 'defaulted', its remaining debt is written off (the Palace absorbs the loss: nothing is credited back); each seized cube records bankSeizedMonth and bankAskPrice = round(getCubePurchasePrice * 1.2). officeFax { office: 'bank', textAr: "بنك الشعب استلم {n} أرض محجوزة من البنك الشرعي" } + a toast. Audit the owner ripples: 'bank' cubes are not purchasable-neutral, not staffed, not counted as owned (camera fit, private caps, household counts), and citizens' pathing treats them like neutral land (not enterable kingdom ground — they are simply no longer yours).
3.2 State: peoplesBank { gold: number (starts 5000), portfolio: Partial<Record<ResourceId, number>> } — its lands are the 'bank' cubes themselves (single source of truth, no duplicate list).
3.3 Buy-back: Inspector on a 'bank' cube shows "أرض لدى بنك الشعب" with the current ask price: askPrice = bankAskPrice while held < 12 months, decaying linearly to round(price * 1.0) at month 12, floor at the plain price. Action BUYBACK_CUBE { cubeId }: if gold >= ask -> gold -= ask; peoplesBank.gold += ask; owner = 'player'; ledger { kind: 'land', amount: -ask, labelAr: "استرداد أرض من بنك الشعب" }.
3.4 The bot trades the bourse (monthly, inside the processor, AFTER the month's last bourse rollover values are known — implement as: compute trades from current prices, then add the volumes into today's dailyBought/dailySold so the NEXT rollovers feel the pressure):
   For each resource with a BASE_PRICES entry: if price <= 0.85 * base AND peoplesBank.gold - cost > 1000 (reserve floor) AND portfolio[res] < 50 -> buy 10 units at the current price (gold -= 10 * price; portfolio += 10; dailyBought[res] += 10).
   Else if price >= 1.20 * base AND portfolio[res] >= 10 -> sell 10 units at the standard sell rule (proceeds = 10 * round(price * 0.7); gold += proceeds; portfolio -= 10; dailySold[res] += 10).
   At most one trade per resource per month. The bank uses ONLY the public current price — the same information the player has.
3.5 The bank's scoreboard: netWorth = gold + sum(portfolio[res] * current price) + sum(ask prices of its cubes). If netWorth > 3 * max(1, king gold) at a month boundary, push one officeFax { office: 'bank', textAr: "تحذير: ثروة بنك الشعب ({netWorth}) تجاوزت 3 أضعاف خزنتك — البوت يكسب" } (at most once per 3 months).
HARDENING 3:
  - Mathematical logic: the bot is bounded — reserve floor 1000, portfolio cap 50/resource, one trade/resource/month; simulate 24 months of random prices in the self-review and prove the bank can neither go negative nor exceed 40% of any resource's monthly trade volume.
  - Philosophy: the bot plays by the player's rules (same prices, same 70% sell rule, no insider data) — it wins by patience, not by cheating. If it could not lose money on a bad trade, the design is wrong: verify a forced bad trade (buy at 0.85, price falls to band floor) reduces its net worth.
  - Programming logic: seizure is atomic — either every collateral cube transfers and the loan closes, or nothing does (no half-seized states even if a cube was somehow already transferred — re-validate each cube at seizure time and skip-report anomalies in the self-review).
  - Exploit hunt: defaulting on purpose to dump worthless far cubes on the bank and rebuying the good ones must not profit: the king loses the installments already paid, 40 trust, and faces 1.2x buy-backs — walk the numbers for a 1000-principal default in the self-review and show the king's net position is strictly worse than repaying.

====================================================================
ELEMENT 4 — THE BANK PANEL (واجهة البنك): ONE OVERLAY, EVERY NUMBER TRUE
====================================================================
4.1 The Palace panel gains a "البنك الشرعي وبنك الشعب" chip opening ONE overlay (like the offices overlay; never auto-opens) with three sections:
  - قصر الشعب: current liquidity (palaceOfPeople.gold) and one line explaining it ("سيولة قصر الشعب — مصدر التمويلات ومستقبِل رسوم العالم").
  - تمويلك: bankTrust with a small bar; if a loan is active — principal, repayable, paidSoFar with progress, next installment amount, missedCount as warning pips (●●○), collateral cubes listed by distance-from-palace description, buttons: "سداد كامل مبكر" (REPAY_LOAN_FULL, disabled when unaffordable). If no loan — the financing form: principal input (bounded by maxLoan, shown), term select (3/6/12), a collateral picker listing every eligible cube with its value and a running selected total vs required (red until >= principal), a live preview (repayable = principal x 1.10, installment), and "طلب التمويل" (TAKE_LOAN, disabled until valid).
  - بنك الشعب: gold, portfolio value at current prices, lands held (count + total ask), net worth — and a line for its last trade ("اشترى 10 خشب" / "باع 10 حجر" / "لم يتداول هذا الشهر") stored as peoplesBank.lastTradeAr at each monthly processing.
4.2 On the map, 'bank' cubes get a silver pennant sprite (reuse the Prompt 4 pennant machinery, silver material) and the Inspector panel from 3.3.
HARDENING 4:
  - Truthfulness: every displayed number is read from the same state fields the logic mutates (no recomputed look-alikes); the collateral picker's values come from getCubePurchasePrice itself.
  - Design rule: the overlay never opens by itself — a missed-installment fax is a badge + toast, never a forced panel.

====================================================================
ELEMENT 5 — LEDGER & RECORDS COMPLETENESS
====================================================================
5.1 Every flow in this prompt writes its record: TAKE_LOAN (2.3), each installment (one ledger entry per month paid, { kind: 'trade', amount: -due, labelAr: "قسط تمويل البنك الشرعي" }), full repayment remainder, buy-back (3.3), seizure (a PoliceRecord is NOT used for finance — instead an officeFax + a ledger note is forbidden to fake gold: seizure writes NO ledger gold entry because no gold moved; it writes the bank fax only). Bank bourse trades write no king-ledger entries (they are not the king's money) — they surface via peoplesBank.lastTradeAr.
HARDENING 5:
  - Programming logic: reconcile in tests — king gold === starting gold + sum(king ledger amounts) must survive a full loan lifecycle (take, 3 installments, early repay) exactly.

====================================================================
ELEMENT 6 — OFFLINE FAIRNESS (الحجز لا يحدث وأنت غائب)
====================================================================
6.1 simulateOfflineProgress passes an isOffline flag into the monthly processing for bank steps: offline months AUTO-PAY installments when the treasury can afford them; when it cannot, the amount is added to deferredDue and missedCount is NOT incremented — seizure can never trigger offline. On return, if deferredDue > 0, one officeFax warns "تراكمت أقساط بقيمة {deferredDue} أثناء غيابك — تُدفع مع قسط الشهر القادم". The People's Bank still trades during offline months (the world does not sleep), and the Away Report gains lines when relevant: installments auto-paid total, deferred total, bank trades count.
6.2 Hydrate defaults: palaceOfPeople { gold: 1000 }, peoplesBank { gold: 5000, portfolio: {} }, bankTrust 70, bankLoans [], collateralLoanId null on cubes; a save containing owner 'bank' cubes keeps them (with bankAskPrice defaulted from the formula if absent).
HARDENING 6:
  - Fairness proof (philosophical + programming): simulate a broke king offline for 3 months with an active loan — assert status still 'active', missedCount unchanged, deferredDue === 3 scheduled installments; then one active-play month without funds -> missedCount becomes 1 (not 4).

====================================================================
ELEMENT 7 — ASSEMBLY
====================================================================
7.1 The world's money loop is now closed and auditable: production faucets -> king/citizens -> sinks to the Palace -> financing to the king -> repayments back to the Palace -> defaults move LAND to the People's Bank -> the bank trades the bourse and sells land back. Every arrow is a named transfer in code.
7.2 Processor order gains the bank steps in their declared places (installments after spending, bank trades after installments, bank scoreboard last) — one heartbeat, no parallel timers.

====================================================================
ELEMENT 8 — FINAL SELF-REVIEW, NUMERIC TESTS & REPORT (mandatory, last)
====================================================================
8.1 tsc --noEmit = zero errors; npm run build succeeds; no @ts-ignore.
8.2 Numeric tests (report outputs):
  (a) Loan math: principal 1000, term 6 -> repayable exactly 1100; installments 184,184,184,184,184,180 (sum 1100); after 3 paid installments paidSoFar = 552.
  (b) Validation: TAKE_LOAN rejected for each of — principal above maxLoan, collateral sum < principal, a collateral cube with a building, a privately-owned cube, palace gold < principal, a second active loan.
  (c) Collateral lock: PLACE_THEME and a Prompt 4 land request on a locked cube both refuse.
  (d) Default: active-play king with 0 gold misses 3 months -> all collateral cubes owner 'bank' with ask = 1.2x, trust dropped by 40, loan 'defaulted', palace kept the installments paid and lost the rest (conservation holds); the same king OFFLINE for 3 months -> no seizure, deferredDue accumulated (Element 6 proof).
  (e) Buy-back: at month 0 ask = 1.2x; at month 12 ask = 1.0x; buying back moves gold king -> bank exactly and restores owner 'player'.
  (f) The bot: force fish price to 0.8x base with bank gold 5000 -> next month the bank holds 10 fish and dailyBought.fish rose by 10; force 1.3x -> it sells. Over 24 random months the bank never breaches its reserve floor or portfolio cap.
  (g) World conservation: over a scripted 12-month scenario (loan taken, installments, one default, buy-backs, bank trades, citizen sinks flowing) — total world gold (king + citizens sum + bank + palace) changes ONLY by the scenario's declared production faucets and non-palace sinks (there are none left — every sink now has a named account), reconciled to the gold piece.
  (h) Regression: Prompts 2-4 suites — payroll totals, satisfaction 85 start, village join, private land at 3x — unchanged.
8.3 Report: one line per element "Element N: DONE / PARTIAL / FAILED — evidence", one line per hardening "H N: PASS / ISSUES FOUND+FIXED / FAILED — what was found", plus tsc/build verbatim and the outputs of 8.2. Never claim DONE or PASS without evidence.

Build Elements 1-8 now, in order, hardening each element right after building it.
```

## بعد ما يتبني — فحصي أنا
- كل فحوصات البرومبتات 1-4 ضد التراجع.
- فحوصات جديدة: حساب القرض والأقساط قطعة قطعة، رفض التمويل في 6 حالات فاسدة، قفل الضمان ضد البناء والبيع، الحجز بعد 3 تخلفات نشطة فقط (والبرهان أن الأوفلاين ما بيحجزش)، أسعار الاسترداد وتدرجها، حدود البوت (احتياطي ومحفظة) وأثر تداوله على الأسعار، وتدقيق حفظ ذهب العالم كله عبر سيناريو 12 شهر.
