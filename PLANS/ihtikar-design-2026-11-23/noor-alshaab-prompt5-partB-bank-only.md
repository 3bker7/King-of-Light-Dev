# نور الشعب — البرومبت 5 (الجزء ب): البنك الشرعي وبنك الشعب وقصر الشعب فقط

## قبل اللصق — اقرأ ده الأول
- الإصلاح **اتعمل وخلص**: كوميتك `f969faf` شال الـ3 تكرارات، وبيرو سحبه وفحصه بنفسه (2026-11-25): `tsc --noEmit` = **صفر أخطاء**، و`vite build` ناجح، وحزمة اختبارات المنطق **53/54** (نفس نقطة توقّع الاختبار المعروفة من قبل الإصلاح).
- المشروع نضيف دلوقتي — **الصق البرومبت ده مباشرة**. مفيش باتش ومفيش Part A هنا: البنك بس، B1–B5 بالترتيب، وبقواعد ضد اللفّ (ممنوع إعادة كتابة ملف كامل، ممنوع لصق دالة موجودة، أي خطأ يتصلح سطره بس).

## الصق ده بس

```
NOOR AL-SHAAB — PROMPT 5 Part B ONLY: THE ISLAMIC BANK, THE PEOPLE'S BANK & THE PALACE OF THE PEOPLE.
Current state (verified externally, 2026-11-25): Prompts 1-4 are built (anchors/streetPathing, payroll/monthlyProcessor, citizens + offices, spending/privateLand/privateJobs). The 3 duplication errors are ALREADY FIXED and verified: type check reports ZERO errors, vite build succeeds, logic harness 53/54 (same known village-join test-expectation artifact as before). Prompt 5 was NEVER built — no bank code exists. Start directly at B1. Do NOT redo any repair. Frozen: all rules/numbers of Prompts 1-4, satisfaction weights, MONTH_DAYS = 30, ledger kinds, save key "noor-alshaab-save-v1", getCubePurchasePrice.

ANTI-LOOP WORKING RULES (obey them literally):
- NEVER rewrite a whole file. Make the smallest targeted edit that does the step.
- NEVER paste a function, import or component that already exists: before adding anything, SEARCH the target file for its name; if found, edit it in place instead.
- If a compile/type error appears, fix ONLY that error. Do not regenerate surrounding code.
- All numbers live in the CONSTANTS block of B1 — copy them exactly; do not recompute, round differently, or "improve" them.
- After EACH element: confirm you introduced no duplicate identifier, write a report of at most 5 lines, and continue.

FILE MAP (exact): CREATE src/game/bank.ts (all bank logic + types). TARGETED EDITS ONLY in: src/game/types.ts (state fields + BankLoan + owner 'bank'), src/game/save.ts (hydrate defaults), src/game/monthlyProcessor.ts (two hook calls), src/game/spending.ts (sink destination), src/game/gameState.ts (TAKE_LOAN / REPAY_LOAN_FULL / BUYBACK_CUBE actions), src/components/Inspector.tsx (buy-back section for bank cubes), the palace panel component (bank chip + overlay section), src/world3d/WorldEngine.ts (silver pennant reusing the existing private-pennant machinery — already de-duplicated, a single copy remains).

B1. STATE + CONSTANTS + THE PALACE OF THE PEOPLE.
  Constants (copy exactly): BANK_PROFIT_RATE = 0.10 (fixed, declared, never grows with lateness; no late fees ever — UI wording: "تمويل" / "ربح معلوم ثابت", never "فائدة"); LOAN_TERMS = [3, 6, 12]; MIN_LOAN = 100; TRUST_START = 70; trust delta: repaid +10, missed installment -5, default -40 (clamp 0..100); maxLoan(trust) = 100 + trust * 19; MISSES_TO_DEFAULT = 3; PALACE_START_GOLD = 1000; BANK_START_GOLD = 5000; BANK_RESERVE_FLOOR = 1000; BANK_TRADE_UNITS = 10; BANK_PORTFOLIO_CAP = 50; BANK_BUY_AT = 0.85 (of base price); BANK_SELL_AT = 1.20; BUYBACK_START_MULT = 1.2 decaying linearly to 1.0 at 12 months held.
  State: palaceOfPeople { gold } (start PALACE_START_GOLD); peoplesBank { gold (start BANK_START_GOLD), portfolio: Partial<Record<ResourceId, number>>, lastTradeAr: string | null }; bankTrust (start TRUST_START); bankLoans: BankLoan[] (at most one 'active'); BankLoan { id, principal, repayable, paidSoFar, termMonths, monthsElapsed, missedCount, deferredDue, collateralCubeIds, status: 'active'|'repaid'|'defaulted', startMonth }.
  Cube gains collateralLoanId: number | null (default null). The cube owner field gains the value 'bank'.
  Sink reroute (one-line destination change in spending.ts): citizen import sink and leisure sink amounts now CREDIT palaceOfPeople.gold instead of vanishing. Citizen/treasury amounts unchanged to the piece.
  Hardening (one pass, fix what you find): sinks rerouted = pure destination change (prove identical citizen/treasury totals in B5 test e); palaceOfPeople.gold has exactly three writers — sinks, loan out, installments in (grep your diff).

B2. FINANCING (البنك الشرعي): TAKE_LOAN + INSTALLMENTS + TRUST.
  TAKE_LOAN { principal, termMonths, collateralCubeIds } — validate EVERYTHING inside the reducer (never trust the UI): principal in [MIN_LOAN, maxLoan(bankTrust)]; termMonths in LOAN_TERMS; no other active loan; every collateral cube: king-owned, EMPTY (no theme either slot), not rocky, not the palace cube, privateOwnerId null, collateralLoanId null; sum of getCubePurchasePrice(collateral) >= principal; palaceOfPeople.gold >= principal (no partial loans).
  On success: palace -= principal; treasury gold += principal; repayable = round(principal * 1.10); lock each collateral cube (collateralLoanId = loan.id); ledger { kind: 'trade', amount: +principal, labelAr: "تمويل البنك الشرعي" }.
  Installments — hook processBankMonth(state, { isOffline }) called from monthlyProcessor AFTER citizen spending: scheduled installment = ceil(repayable / termMonths), final month = repayable - paidSoFar exactly. due = deferredDue + scheduled. ACTIVE months: if gold >= due pay it (gold -> palace, paidSoFar += due, deferredDue = 0) else pay nothing, missedCount += 1, deferredDue += scheduled, trust -= 5, push ONE officeFax { office: 'bank', textAr: "...قسط متعثر ({missedCount}/3)..." } (OfficeFax.office gains 'bank'). Completion (paidSoFar >= repayable): status 'repaid', unlock collateral, trust += 10. REPAY_LOAN_FULL pays (repayable - paidSoFar) at once when affordable, same completion. If missedCount reaches 3 -> B3 seizure in the same step, trust -= 40.
  Hardening: installments sum to repayable EXACTLY (final-month adjustment); paidSoFar never exceeds repayable; locked collateral refuses PLACE_THEME and Prompt 4 land requests (check inside the reducer/helpers, not only the UI); a forged TAKE_LOAN (foreign cubes, inflated principal) fails closed.

B3. SEIZURE + BUY-BACK + THE PEOPLE'S BANK BOT.
  Seizure (atomic): every collateral cube -> owner 'bank', collateralLoanId = null, record bankSeizedMonth + bankAskPrice = round(getCubePurchasePrice * 1.2); loan status 'defaulted'; remaining debt written off (the Palace absorbs it — no gold moves); one officeFax { office: 'bank' } + toast. Audit owner ripples: 'bank' cubes are not purchasable-neutral, not staffed, not counted as owned anywhere (camera fit, private cap, households).
  BUYBACK_CUBE { cubeId }: current ask = bankAskPrice decaying linearly to round(price * 1.0) at 12 months held, floor at plain price. If gold >= ask: gold -= ask; peoplesBank.gold += ask; owner back to king; ledger { kind: 'land', amount: -ask, labelAr: "استرداد أرض من بنك الشعب" }.
  The bot trades monthly inside processBankMonth AFTER installments: per resource with a base price — if price <= 0.85 * base AND bank gold after buying stays > 1000 AND portfolio < 50: buy 10 at current price (dailyBought[res] += 10 so the player's bourse feels it). Else if price >= 1.20 * base AND portfolio >= 10: sell 10 at the standard 70% sell rule (dailySold[res] += 10). Max one trade per resource per month; set peoplesBank.lastTradeAr. Net worth = gold + sum(portfolio * current price) + sum(bank cubes' current ask); if netWorth > 3 * max(1, king gold) at a month boundary, ONE officeFax warning (at most once per 3 months).
  Hardening: the bot uses only public prices and the player's own 70% sell rule (it wins by patience, not cheating — a forced bad trade must be able to reduce its net worth); seizure is all-or-nothing; deliberate default must be strictly worse than repaying (paid installments lost + trust -40 + 1.2x buy-backs — no profit path).

B4. THE BANK PANEL + MAP MARKING.
  The palace panel gains a "البنك الشرعي وبنك الشعب" chip opening ONE overlay (never auto-opens): (1) قصر الشعب liquidity + one explaining line; (2) your financing — trust bar; active loan card (principal/repayable/paid progress, next due, missed pips, collateral list, "سداد كامل مبكر" button) OR the application form (principal bounded by maxLoan, term select, collateral picker with live selected sum vs required, repayable + installment preview, submit disabled until valid); (3) بنك الشعب — gold, portfolio value, lands held + total ask, net worth, lastTradeAr line.
  Map: 'bank' cubes get a SILVER pennant reusing the existing pennant machinery; Inspector on a bank cube shows the current ask + buy-back button.
  Hardening: every displayed number reads the same state fields the logic mutates (no recomputed look-alikes); collateral picker values come from getCubePurchasePrice itself.

B5. OFFLINE FAIRNESS + SELF-REVIEW.
  Offline months (isOffline = true in processBankMonth): installments AUTO-PAY when affordable; when not, the amount is added to deferredDue and missedCount is NOT incremented — seizure can NEVER trigger offline. On return, one officeFax if deferredDue > 0. The bot still trades offline. Away report gains: installments auto-paid total, deferred total.
  Hydrate defaults for every B1 field; a save with 'bank' cubes keeps them (bankAskPrice defaulted from the formula if missing).
  TESTS (report outputs): (a) loan math: principal 1000, term 6 -> repayable 1100; installments 184x5 + 180; after 3 paid, paidSoFar = 552. (b) TAKE_LOAN rejected for: principal > maxLoan, collateral sum < principal, collateral with a building, private cube, palace liquidity short, second active loan. (c) PLACE_THEME on a locked cube refuses. (d) default: 3 ACTIVE misses with 0 gold -> all collateral owner 'bank' at 1.2x ask, trust -40; the same king OFFLINE 3 months -> no seizure, deferredDue = 3 installments. (e) conservation: full loan lifecycle (take, pay, early-repay) + one default — king gold === start + sum(king ledger) exactly, and world gold (king + citizens + bank + palace) changes only by declared faucets/sinks. (f) bot: force a price to 0.8x base -> bank buys 10 and dailyBought rises by 10; force 1.3x -> it sells; reserve floor and portfolio cap never breached over 24 simulated months. (g) REGRESSION GATE: type check zero errors + build succeeds.
  Report: one line per element "Bn: DONE / PARTIAL / FAILED — evidence"; test outputs. Never claim DONE without evidence.

Build B1-B5 in order, hardening each element right after building it.
```

## بعد ما يتبني — فحصي أنا
- `tsc` صفر أخطاء + build ناجح قبل أي كود بنك وبعده (اتحقق منهما فعلاً على الإصلاح — هيتعادوا بعد البنك).
- كل فحوصات البرومبتات 1–4 (53/54 المعروفة) ضد التراجع.
- فحوصات البنك: رياضيات القرض والأقساط، رفض التمويل في 6 حالات، قفل الضمان، الحجز النشط فقط (والأوفلاين مستحيل يحجز)، تدرج سعر الاسترداد، حدود البوت وأثره على الأسعار، وتدقيق حفظ ذهب العالم.
