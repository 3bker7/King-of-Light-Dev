# برومبت v5-3 — تدقيق الذهب: لا ذهب بلا مصدر (B4)
## برومبت 3 من 20 — يُلصق في نفس مشروع King-of-Light

ده البرومبت اللي بيقتل قصة الـ15,000 ذهب: أربع مباني (مطعم/مقهى/محل/فندق) كانت بتسكّ ذهب من الهواء كل دورة إنتاج، والبورصة كانت بتدفع لك لما تبيع من غير مشترٍ، والمسار الأوفلاين كان بيضرب السكّ ده في عدد الدورات اللي فاتت (وهو التسريب الأكبر). من البرومبت ده: كل وحدة ذهب في العالم لها دافع ومستلم بالاسم، ومجموع ذهب العالم ثابت لا يزيد ولا ينقص — وده أساس خطة v5 كله (B4) ومعيار «الثقة في المصدر» اللي طلبته لما اتكلمت عن الكريبتو.

**قرارات مقفولة (قابلة للفيتو منك):**
1. مباني الخدمات بتكسب من مشتريات المواطنين الحقيقية فقط (نظام الإنفاق الموجود من برومبت 4) — دخل الدورات بيتلغي نهائياً. الفندق دخله الحقيقي الكامل جاي في برومبت 13 (نظام النزلاء)؛ لحد ساعتها بيكسب من بند إقامة الفندق الموجود في إنفاق الترفيه، وبطاقة بنائه هتقول كده بصراحة.
2. بورصة البيع والشراء بتتسوى مالياً مع **صندوق قصر الشعب** (احتياطي محدود ومعروض في لوحة البورصة): بيعك بيتدفع منه، وشراءك بيروح له، وكل الغرامات/الهوامش (sinks) الحالية بتروح له بدل ما تختفي. لو الصندوق مش مكفي البيع، البيع بيتم جزئياً على قد اللي يقدر يدفعه — والواجهة بتقول كده.
3. مكافآت الأهداف (120 ذهب إجمالاً) بتفضل، بس بيدفعها صندوق قصر الشعب كمِنحة ملكية مسجلة بالمصدر.
4. أرصدة الافتتاح (ذهبك الابتدائي + 1000 القصر + 5000 البنك) بتتسجل في الدفتر كرصيد افتتاحي صريح — دي المنحة التأسيسية الوحيدة في العالم، وبعدها الحفاظ على المجموع قانون مطلق.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 3: THE GOLD AUDIT (no gold without a source)
(Kills every gold-from-nothing source; every gold unit gets a named payer and payee; total world gold is conserved.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1 (living clock + schedules) and 2 (prayer system, complete incl. banner/UI) are built and externally verified. Type check 0 errors, build passes, all external suites green (logic 54, clock 29, schedules 22, bank 40, advisor 34, provinces 29, world 14+24). Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function/constant NAME (line numbers from older audits have shifted after Prompt 2 — do not trust them).
- FROZEN: all prices and the bourse price formula (mean reversion, pressure, bands, daily caps); payroll/tax/spending amounts and rules; the prayer system and prayerBonusPool (resources only — it must NEVER touch gold); Prompt 8 world price discovery (online mode changes prices only — settlement in this prompt is always local, in both modes).
- THE GOLDEN RULE, now mechanical: gold is never created or destroyed after the opening balances. Every gold movement is a transfer between named accounts through ONE function (Element 1). Any gold change outside it is a bug.

ACCOUNTS (the closed world): 'treasury' (state.gold), 'citizens' (state.citizenWealth, the aggregate of citizen.wealth), 'palace' (state.palaceOfPeople.gold), 'bank' (state.peoplesBank.gold). Private business owners are citizens — their wealth already lives inside 'citizens'; transfers to/from a named owner move gold between 'treasury' and 'citizens' and adjust that citizen's wealth field so the existing invariant (sum of citizen.wealth === citizenWealth) always holds.

ELEMENT 1 — One choke point for gold: transferGold + opening balances + the conservation helper
- New file src/game/goldLedger.ts exporting:
  - type GoldAccount = 'treasury' | 'citizens' | 'palace' | 'bank'.
  - transferGold(state, { from, to, amount, kind, labelAr, citizenId? }) -> { state, moved } — validates: amount is a finite number > 0 (else moved = 0, no change); the payer's balance is debited only up to what it holds (moved = min(amount, payer balance)) unless the caller passes exact: true, in which case an unaffordable transfer moves 0 and reports failure; both sides are updated atomically; when citizenId is given with 'citizens' on either side, that citizen's wealth field is adjusted by the same moved amount; a treasury-ledger entry is appended (existing LedgerEntry shape) whose label names payer and payee (e.g. "من قصر الشعب ← الخزينة") whenever the treasury is one side; for transfers not touching the treasury, append the entry only when an existing system already logged that flow (do not invent new log spam — the conservation helper in this element is the audit tool for non-treasury flows).
  - totalWorldGold(state) -> treasury + citizenWealth + palace + bank. Pure.
- Opening balances: in the new-game state factory ONLY, after the existing ledger initialization, append three explicit opening entries (kind 'gift') labeled as the founding endowment: treasury opening = STARTING_GOLD, palace opening = 1000, bank opening = 5000 (read the actual constants — do not hardcode different numbers). Hydrate of an old save must NOT append these (guard: only in the fresh-state factory).
- Migrate NOTHING yet — later elements move each site onto transferGold.
HARDENING 1:
- Math: totalWorldGold is unchanged by any single transferGold call (test all 12 ordered account pairs with amounts 1, 100, and an over-balance amount).
- Exploit hunt: negative, zero, NaN and fractional amounts can never create gold (fractional amounts are floored at the choke point; citizen wealth and all balances stay integers >= 0).
- Programming logic: transferGold never mutates its input state (follow the codebase's immutable-update style).

ELEMENT 2 — Kill the per-cycle gold mints (live path)
- In src/game/constants.ts: remove the goldPerCycle income from the four service themes (restaurant, cafe, shop, hotel) — delete the field from those theme definitions, and delete/neutralize the field itself if no theme keeps it.
- In src/game/production.ts: delete the two mint sites — (a) the shop branch that converts 1 surplus food into gold, (b) the generic branch that adds goldPerCycle gains after inputs are consumed (applyCycleGold must end with NO callers producing gold from cycles; if private-business revenue splitting code becomes dead, remove it and say so in the report — private revenue now flows only through Element 4's settlement of real citizen payments, which already exists in spending).
- Aura: find every place an aura/logistics multiplier touches a gold amount and remove the multiplier from gold (aura may keep multiplying RESOURCE outputs where it already does — resources are not gold).
- Service buildings keep their non-gold behaviour (inputs, staffing, cycles that produce resources if any). Their income from this element onward = citizen spending only (existing spending.ts transfers — do NOT rewrite spending.ts here).
HARDENING 2:
- Proof by simulation (in the self-review): a kingdom with a staffed hotel + restaurant + cafe + shop and ZERO citizens able to spend earns exactly 0 gold over 30 simulated days of live ticks.
- Compatibility: production of resources (fish/crops/wood/…) is byte-identical to before for non-service themes; staffing and payroll baselines unchanged.
- Exploit hunt: no remaining code path adds to any gold balance per cycle — grep for goldPerCycle and for direct gold additions in production.ts and report the (empty) result.

ELEMENT 3 — Kill the offline mint (offline path parity)
- In src/game/save.ts: delete creditServiceGold and every call/replay of per-cycle service gold inside simulateOfflineProgress (all its phases). Offline months keep running the existing monthly processor (payroll, citizen spending, bank, taxes) exactly as before — that spending is real transfers and is the ONLY service income offline, mirroring live play.
- Offline resource production stays as it is.
HARDENING 3:
- Proof by simulation: simulateOfflineProgress over 30 game days for a kingdom owning a staffed hotel with broke citizens changes totalWorldGold by exactly 0 and treasury gold by exactly 0 from service income.
- Programming logic: live and offline now share one rule — a service building's gold income in any timespan equals the citizen spending settled in that timespan. State this in the report with the two simulations' numbers.

ELEMENT 4 — Bourse settlement against the Palace of the People fund
- In src/game/economy.ts (and its callers): a SELL no longer creates gold. The palace fund pays: filledQty = min(requestedQty, floor(palace.gold / unitSellPrice)); if filledQty is 0 the sale is refused with an honest in-game reason; the warehouse loses only filledQty; treasury gains filledQty × unitSellPrice via transferGold('palace' -> 'treasury'); the existing daily volume/pressure accounting counts filledQty only.
- A BUY: the king's payment goes INTO the palace fund via transferGold('treasury' -> 'palace') (the resources still arrive from the market as today — the fund is the financial counterparty, the goods side is unchanged).
- The People's Bank bot's bourse trades (src/game/bank.ts) settle through the same fund: bot buys pay into the fund from bank gold; bot sells are paid by the fund, partially if the fund is short (bot sells only what the fund can pay for).
- Sinks become transfers: find every existing pure sink (the import markup in citizen food spending, the 30% leisure sink, any other place gold currently vanishes) and reroute it into the palace fund via transferGold(appropriate payer -> 'palace'). Nothing is destroyed anymore.
- The fund can never go negative (transferGold's balance cap already guarantees this).
HARDENING 4:
- Conservation fuzz (in the self-review): script 500 random bourse operations (buys, sells, bot trades, amounts 1..200, some exceeding the fund) — totalWorldGold identical before and after, fund never negative, warehouse never negative.
- Exploit hunt: the drain loop — sell everything, wait for price recovery, buy back cheaper — must not print money: with settlement + the existing pressure term (selling pushes the price down) + daily caps, run the loop 30 times in simulation and report the treasury delta (it must be <= the value the price formula alone would have given before this prompt, and totalWorldGold must be constant).
- Philosophical logic: the fund is the kingdom's own people's money — the UI (Element 6) must never present a fund-paid sale as "profit from the market"; the bourse panel labels the fund honestly as the counterparty.

ELEMENT 5 — Objective rewards and remaining sites
- Objective rewards (src/game/gameState.ts): the 120 total gold of Level-1 objective rewards is now PAID by the palace fund via transferGold('palace' -> 'treasury', kind 'objective'); the ledger entry names the source ("منحة قصر الشعب"). If the fund cannot cover a reward, pay what it can (moved amount) — with the 1000 opening fund this cannot trigger in a fresh game; the guard exists for correctness.
- Sweep: grep the whole src/game tree for every remaining direct mutation of any gold balance (gold +=, gold -=, .gold =, citizenWealth changes, palace/bank gold changes) outside goldLedger.ts. Migrate each real flow onto transferGold (bank installments, buy-back, payroll/tax netting, spending — migrate the gold-moving lines only, keeping each system's logic and numbers identical). Any site you judge must stay direct must be listed in the report with a one-line justification (opening balances are the expected example).
HARDENING 5:
- The bank harness invariants still hold exactly (loan conservation, default, buy-back) after migration — re-run your equivalents and report.
- Payroll invariant: sum of citizen.wealth === citizenWealth after a payroll month, as before.

ELEMENT 6 — UX/UI: the player sees where gold comes from (game feel, not a dashboard)
- Bourse panel: under the existing header, one compact line shows the counterparty fund: "صندوق قصر الشعب: {n} ذهب — مشتري وبائع السوق" (live value from state). When a sell partially fills or is refused for fund shortage, the existing result message says so plainly ("باع {filled} من {requested} — صندوق قصر الشعب لا يملك أكثر من ذلك").
- Inspector cards for shop/restaurant/cafe/hotel: replace any text promising per-cycle gold income with the truthful income source line ("الدخل من مشتريات المواطنين") — the hotel card adds one honest line: "نظام النزلاء الكامل قادم — الدخل حالياً من إقامات المواطنين الأثرياء فقط" (only while that is true in code).
- Treasury ledger UI (existing): entries now show the payer -> payee labels produced by transferGold; no new panels, no layout changes.
- Nothing auto-opens; no new overlays.
HARDENING 6:
- Truth audit: set the fund to exactly 30 in a test state, sell 10 fish at a sell price above 3 — the panel/result reports the partial fill with the exact filled quantity the reducer settled, and the fund line shows the post-trade balance.

ELEMENT 7 — Assembly
- Processor order is unchanged. Hydrate: no new state fields are required by this prompt (the fund already exists as palaceOfPeople.gold); old saves load with identical balances and NO opening entries appended.
- Confirm the prayer buff still cannot touch gold (production resource bonus path untouched by Elements 2–4).
- Local mode and Prompt 8 online mode: world prices still come from the world doc when online; settlement (this prompt) is local in both modes.

ELEMENT 8 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. THE CONSERVATION PROOF: scripted 12-month simulation (monthly processor + bourse operations + a loan taken and repaid + one offline block of 30 days) — totalWorldGold at the end equals totalWorldGold at the start, to the unit. Report both numbers.
3. The Element 2 and Element 3 zero-mint simulations, the Element 4 fuzz and drain-loop results, with real numbers.
4. The Element 5 grep sweep: list every remaining direct gold mutation outside goldLedger.ts with its justification.
5. Regressions: fresh-game satisfaction 85; staffing/payroll baselines unchanged; bank loan lifecycle unchanged; prayer system untouched; all prior systems' behaviour preserved except the removed mints.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
