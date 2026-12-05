# نور الشعب — البرومبت 6: مستشار الملك، الضرائب والمنح، سجل القرارات

## اللي بيتبني هنا
لحد دلوقتي المملكة بتتكلم معاك بتوستات متفرقة. البرومبت ده بيعمل لها **عقل مستشار**:
- **مستشار الملك**: كل فاكسات المكاتب (إسكان/عمل/بنك) بتتجمع في صندوق واحد، وكل فاكس بييجي بتحليله: الأرقام، التوصية، وزر تنفيذ يوصلّك لمكان القرار نفسه. وكل شهر المستشار بيكتب **موجز صحة المملكة** بقواعد حتمية (ذكاء مبرمج جوه اللعبة، مش كلام إنشائي).
- **الضرائب والمنح على المرتبات** زي سترونج هولد بس بأسلوبك: تختار الأول **منح أو أخذ** وبعدها النسبة % — وبتسري على مرتبات القطاعين (تاج وخاص)، وأثرها على مزاج الشعب محسوب ومعلن قبل ما تقرر.
- **سجل القرارات**: كل قرار ملكي (سياسة ضرائب، موافقة/رفض أرض، تمويل، تنفيذ توصية) بيتسجل بتوقعه وقت اتخاذه، وبعد شهر بيتقاس **الفعلي** جنبه — توقعت كام وحصل كام. ممنوع تعديل التاريخ بعدين.

## قرارات قفلتها (فيتوك محفوظ)
1. **المستشار ينصح وينفّذ بضغطتك — ما بيقررش لوحده أبداً.** سلطته الوحيدة: الترتيب والتحليل والتنبيه.
2. **الضريبة قانون واحد على القطاعين** — موظف التاج وموظف الخاص تحت نفس النسبة، والمالك الخاص بيدفع الأجر كاملاً والخصم بيروح للخزنة.
3. **النسبة من 0 لـ50% بخطوات 5** — أكتر من كده مش ضريبة، ده تأميم، واللعبة مش هتسمح بيه.

## البرومبت (الصقه في نفس المشروع — بعد البرومبتات 1 إلى 5)

```
NOOR AL-SHAAB — PROMPT 6: THE ROYAL ADVISOR, SALARY TAXES & GRANTS, AND THE DECREE LOG.
Already DONE and verified — do not change their rules: Prompts 1-5 (citizen visuals; economy spine; citizen registry & offices producing officeFaxes; private sector; Islamic bank / People's Bank / Palace of the People). Frozen: satisfaction formula weights, staffing, MONTH_DAYS = 30, ledger kinds, save key "noor-alshaab-save-v1". Permitted amendments, only where an element says so: OfficeFax gains status + the advisor enrichment is computed from it (Element 1); payroll credits pass through the tax/grant transform and satisfaction storage gains the tax mood term (Element 2); the king's decision actions call the decree logger (Element 3).

WORKING METHOD (mandatory):
- Build the NUMBERED ELEMENTS strictly in order. After EACH element, run its paired HARDENING block (H1, H2, ...) before the next element: security, philosophical logic, mathematical logic, programming logic, and an exploit hunt with pre-emptive fixes.
- You have explicit freedom — and duty — to fix any problem a hardening block uncovers and to raise logic/math/economy/code quality, without violating frozen rules.
- The Advisor is deterministic in-game logic (rules over state), never generated prose: every sentence it shows is computed from numbers the player can inspect.
- Element 6 assembles; Element 7 is the final self-review with numeric tests and an honest per-element + per-hardening report.

====================================================================
ELEMENT 1 — THE ADVISOR'S DATA LAYER: FAX LIFECYCLE + RECOMMENDATIONS + MONTHLY BRIEFING
====================================================================
1.1 OfficeFax gains status: 'unread' | 'read' | 'acted' | 'dismissed' (hydrate default 'unread' for existing faxes). Faxes are never deleted by the advisor layer; dismissal is a status, and if the underlying condition persists the producing office will fax again next month under its own rules.
1.2 adviseFax(fax, state) — a PURE function computed at read time (never stored, so it can never go stale) returning { dataAr: string, recommendationAr: string, action: AdvisorAction, resolved: boolean } where AdvisorAction = { type: 'arm_theme', themeId } | { type: 'open_bourse' } | { type: 'open_bank' } | { type: 'focus_cube', cubeId } | { type: 'none' }:
  - office 'housing': data = current queue length + oldest waiting months (live from state, not from the fax text). If queue is now 0 -> resolved = true, recommendation "انتهت الحاجة — تم حل مشكلة السكن". Else recommend building ceil(queue / HOUSE_CAPACITY... no: one house per waiting HOUSEHOLD) -> action arm_theme 'house', text "يُنصح ببناء {queue} بيت (بيت لكل أسرة منتظرة)".
  - office 'bank' missed-installment faxes: data = loan paidSoFar/repayable + missedCount live. If no active loan -> resolved. Else recommend: if the warehouse holds surplus (any resource with qty >= 20 and price >= base) -> "بِع من فائض {resource} في البورصة لتغطية القسط" action open_bourse; else "راجع لوحة البنك وادفع من الخزنة أو اسدد مبكراً جزئياً" action open_bank.
  - office 'bank' People's-Bank-warning faxes: data = bank netWorth vs king gold live; if bank netWorth <= 2 * gold -> resolved; else recommend reviewing seized lands for buy-back, action focus_cube on the cheapest bank cube (or open_bank if none).
  - office 'labor': data = active CV count + unfilled private ads live; recommend building the workplace theme with the largest CV demand by top attribute (farms for physical, workshops for professional, services for social) -> arm_theme that theme; resolved when CVs = 0.
1.3 Monthly briefing: at each month boundary (inside the processor, LAST step), compute advisorBriefing { month, lines: BriefLine[], topAction: AdvisorAction } and store it (replacing the previous). BriefLine { severity: 'critical'|'high'|'medium'|'positive'|'info', textAr, action }. Rules (evaluate all, sort by severity):
  arrears > 0 -> critical "متأخرات رواتب {arrears} ذهب — رضا الشعب مسقوف عند 50 حتى السداد" (action none).
  active loan && missedCount >= 2 -> critical "قسطان متعثران — الحجز بعد شهر واحد" (open_bank).
  inflationIndex > 130 -> high "مؤشر الغلاء {index} — الأسعار تلتهم المرتبات" (open_bourse).
  lastMonthStats.unmetFood > 0 -> high "{n} مواطن لم يجد غذاءً كافياً الشهر الماضي" (arm_theme 'farm').
  housing queue >= 5 -> medium "طابور الإسكان وصل {n} أسرة" (arm_theme 'house').
  peoplesBank netWorth > 2 * gold -> medium "ثروة بنك الشعب {nw} تتضخم مقابل خزنتك" (open_bank).
  average citizen wealth < 20 && population >= 10 -> medium "متوسط ثروة المواطن {avg} — الشعب فقير" (none).
  gold > 3000 && no active loan -> positive opportunity "الخزنة ممتلئة ({gold}) — التوسع أو سداد المستقبل أرخص الآن" (none).
  satisfaction >= 75 -> positive "الشعب راضٍ ({satisfaction}) — ظروف مثالية للنمو والتوسع".
  topAction = the action of the highest-severity line that has one (else none).
HARDENING 1:
  - Truthfulness (philosophical + programming): a recommendation computed from LIVE state can never urge an action whose problem already vanished — the resolved flag is mandatory, and the self-review must demonstrate it (test 7.2d).
  - Determinism: adviseFax and the briefing are pure functions of state — same state, same words, every time. No Math.random, no Date.now inside them.
  - Programming logic: briefing generation runs once per month boundary (guarded by the processor's month marker) — opening the inbox never recomputes or duplicates it.

====================================================================
ELEMENT 2 — SALARY TAXES & ROYAL GRANTS (الضرائب والمنح على المرتبات)
====================================================================
2.1 State: taxPolicy { mode: 'none' | 'grant' | 'take', percent: number } default { mode: 'none', percent: 0 }. Action SET_TAX_POLICY { mode, percent } — the reducer clamps percent to 0..50 and rounds to steps of 5; changing policy is a decree (Element 3) and applies from the NEXT payroll (never retroactively).
2.2 The transform (inside the EXISTING per-holder credit step of payroll — crown AND private wages alike): for a holder with gross wage w:
  mode 'take': credit = round(w * (1 - percent/100)); withheld = w - credit (>= 0 by construction); the citizen receives credit; withheld goes to the TREASURY at the same moment (for crown wages: treasury pays w and instantly regains withheld — net treasury delta per holder = -credit; for private wages: the owner pays w total, worker gets credit, treasury gains withheld without the owner paying extra).
  mode 'grant': credit = round(w * (1 + percent/100)); bonus = credit - w; the TREASURY pays the bonus for both sectors (crown: treasury delta = -credit; private: owner pays w, treasury pays bonus, worker gets credit).
  mode 'none': credit = w.
  Accumulate into lastMonthStats: taxWithheld (sum of withheld) and grantsPaid (sum of bonuses), reset monthly like other stats.
2.3 Ledger truth: the existing payroll entry remains the GROSS crown payroll; add ONE monthly entry when taxWithheld > 0 { kind: 'payroll', amount: +taxWithheld, labelAr: "ضرائب مرتبات محتجزة" } and ONE when grantsPaid > 0 { kind: 'payroll', amount: -grantsPaid, labelAr: "منح ملكية على المرتبات" } — so king gold === start + sum(ledger) keeps reconciling exactly.
2.4 The mood of the realm: taxMoodDelta computed from the CURRENT policy whenever satisfaction is stored by the reducer (same place the arrears cap is applied):
  mode 'take': delta = -round(percent * (avgCitizenWealth >= 100 ? 0.35 : 0.5)), where avgCitizenWealth = floor(citizenWealth / max(1, population)).
  mode 'grant': delta = +min(10, floor(percent / 2)).
  mode 'none': 0.
  storedSatisfaction = clamp(formula + delta, 0, 100), THEN the existing hunger cap and arrears cap apply in their existing order. With mode 'none' the stored value is bit-identical to before this prompt (fresh game stays 85 — regression-locked).
2.5 Palace UI: a "الضرائب والمنح" section in the Palace panel: three mode chips (بدون سياسة / منح للشعب / أخذ ضرائب), a percent selector (0-50 step 5), and a LIVE preview computed from last month's gross payroll (or the current staffing projection): "المتوقع شهرياً: {+/-} {amount} ذهب" + "أثر المزاج المتوقع: {delta}" + for 'take' the honest warning "الأخذ يغضب الشعب خصوصاً والثروة منخفضة". Confirming dispatches SET_TAX_POLICY.
HARDENING 2:
  - Mathematical logic: conservation per holder — take: credit + withheld === w exactly (withheld defined as the remainder, so rounding can never create or destroy a gold piece); grant: credit - bonus === w. Sum over a payroll and prove treasury delta === -(sum of credits) + (crown withheld returns) to the piece.
  - Exploit hunt: percent is clamped INSIDE the reducer (a forged 500% from a tampered UI state fails closed to 50); policy flips mid-month cannot dodge a payroll (applies next payroll, by the stored policy at payroll time — flipping after payroll changes nothing until the next one, and the decree log (Element 3) makes every flip public history).
  - Philosophy: grants are paid by the treasury even to PRIVATE workers — the king's generosity is universal or it is propaganda; taxes likewise fall on both sectors equally. One law for the whole kingdom.
  - Programming logic: private owners' balances can never be driven negative by taxes (the owner pays exactly w, as before this prompt — the transform redistributes the worker's side and the treasury's side only).

====================================================================
ELEMENT 3 — THE DECREE LOG (سجل القرارات: كل قرار له عاقبة مقاسة)
====================================================================
3.1 State: decrees: Decree[] (cap last 40). Decree { id, month, kind: 'tax_policy' | 'land_sale' | 'land_reject' | 'loan_taken' | 'loan_repaid' | 'advisor_action', labelAr, projectedAr: string, projectedValue: number | null, actualValue: number | null, actualAr: string | null }.
3.2 logDecree is called INSIDE the existing decision actions (permitted amendment): SET_TAX_POLICY (projected monthly effect = lastGrossPayroll * percent/100 with sign, projected mood delta), RESOLVE_LAND_REQUEST approve (projected: treasury +price, business within a month) and reject (projected: none — recorded as a decision with projectedValue null), TAKE_LOAN (projected: liquidity +principal now, repayable total), REPAY_LOAN_FULL / loan completion (projected: trust +10), and advisor action executions from Element 4 (kind 'advisor_action', label = the recommendation executed).
3.3 Measuring actuals: at each month boundary, for tax_policy decrees created in the month just ended: actualValue = (mode take ? lastMonthStats.taxWithheld : mode grant ? -lastMonthStats.grantsPaid : 0), actualAr = "الفعلي: {actualValue} ذهب، ومزاج الشعب {observed stored satisfaction at this boundary}". A decree's actual fields are written EXACTLY ONCE (the boundary after its month) and never edited again. Other kinds keep actualValue null with actualAr "أثر طويل الأمد — يُقاس بميزان المملكة" (honest non-measurement beats fake precision).
HARDENING 3:
  - Security/integrity: projected values are computed and frozen at decision time inside the reducer — no later code path may rewrite a projection (history is read-only); grep your diff for decree mutations outside logDecree and the single actuals-writer.
  - Programming logic: the cap (40) drops the OLDEST decrees first; dropping never touches the current month's unmeasured decrees before their actuals are written (measure first, then trim — order inside the boundary step matters; verify).
  - Philosophy: a rejected land request is also a decision with consequences (a rich citizen stays landless) — the log records refusals with the same dignity as approvals.

====================================================================
ELEMENT 4 — THE ADVISOR'S OFFICE (واجهة المستشار)
====================================================================
4.1 The Palace panel gains a "مستشار الملك" chip with an unread-fax badge count; it opens ONE overlay (never auto-opens) with three tabs:
  - صندوق الفاكسات: every officeFax (newest first) rendered with: office name + month, the fax text, the advisor's live data line + recommendation (from adviseFax), a resolved stamp when resolved, and buttons: [تنفيذ التوصية] (visible when action.type !== 'none' and not resolved — dispatches the SAME actions the rest of the game uses: arm theme via the existing build-arming flow + focus, open the bourse panel, open the bank panel, focus the cube; executing marks the fax 'acted' and logs an 'advisor_action' decree), [تجاهل] (marks 'dismissed'), opening the tab marks visible faxes 'read'.
  - موجز المملكة: the stored advisorBriefing lines with severity colors + the month's key numbers (income/out from the ledger month window, payroll, taxWithheld/grantsPaid, births/marriages from police records of the month, inflation index, bank net worth).
  - سجل القرارات: the decrees (newest first): label, month, projected vs actual side by side when measured.
4.2 The chip badge = count of status 'unread' faxes; it is the ONLY signal — no popups.
HARDENING 4:
  - Programming logic: advisor action buttons dispatch existing game actions only — the advisor layer owns no privileged mutation path (audit: every button maps to an action type that already existed before this prompt, plus SET_TAX_POLICY's own confirm in 2.5).
  - Truthfulness: the موجز numbers come from the same selectors the treasury panel uses (one source per number, shared code — no divergent recomputation).

====================================================================
ELEMENT 5 — OFFLINE PARITY & FLOOD CONTROL
====================================================================
5.1 Offline months: tax policy keeps applying inside offline payrolls (transform is part of the credit step); briefings are computed for the FINAL offline month only; faxes merge — at most one UNREAD fax per (office, kind-of-issue) may wait on return: when the simulation would push a second unread fax from the same office while one is already unread, it updates the existing fax's month/text instead of appending. No decrees are created offline (the king was absent — no decisions happened).
5.2 Hydrate defaults: taxPolicy { mode: 'none', percent: 0 }, decrees [], advisorBriefing null, fax status 'unread', lastMonthStats gains taxWithheld/grantsPaid = 0.
HARDENING 5:
  - Programming logic: the merge rule must not merge READ faxes (history the king already saw stays); test the 3-offline-months housing queue case -> exactly one unread housing fax.
  - Consistency: after offline simulation, sum(citizen wealth) === citizenWealth and ledger reconciliation still hold with taxes applied.

====================================================================
ELEMENT 6 — ASSEMBLY
====================================================================
6.1 The palace is now a government: offices produce facts (Prompts 3-5), the advisor turns facts into ranked counsel with one-click execution, the king's tax/grant policy bends the whole salary economy, and the decree log grades the king's own judgment month after month.
6.2 Processor order final form: aging/milestones -> matching -> housing -> marriages -> modifiers -> reconcile -> payroll (with tax transform) -> spending -> land requests -> private matching -> bank installments -> bank trades -> advisor briefing -> decree actuals -> trim. (Advisor and decrees are observers at the end — they never feed back into the same month's numbers.)

====================================================================
ELEMENT 7 — FINAL SELF-REVIEW, NUMERIC TESTS & REPORT (mandatory, last)
====================================================================
7.1 tsc --noEmit = zero errors; npm run build succeeds; no @ts-ignore.
7.2 Numeric/behavioral tests (report outputs):
  (a) Tax math: holder wage 20 at take 25% -> credit 15, withheld 5, treasury net -15 for that holder; at grant 20% -> credit 24, treasury -24 (bonus 4 in grantsPaid). Wage 14 at take 25% -> credit 11 (round), withheld 3, sums exact.
  (b) Mood: fresh-like state (formula 85) with take 50% and avgWealth < 100 -> stored 60; with grant 20% -> stored 95 (85 + 10); with mode 'none' -> exactly 85.
  (c) Private sector: private wage 14 taxed identically; owner pays exactly 14 total (never more), worker +11, treasury +3.
  (d) Advisor truth: create a housing fax at queue 3; grant housing until queue 0; adviseFax now returns resolved = true and no build recommendation.
  (e) Decree honesty: set take 20% with projected income from gross 500 -> projectedValue 100; run the month with unchanged staffing -> actualValue 100 written once; run another month -> the same decree's actuals do not change.
  (f) Flood control: 3 offline months with a persistent housing queue -> exactly 1 unread housing fax; briefings exist only for the last month.
  (g) Regression: Prompts 2-5 suites — payroll totals with policy 'none' are bit-identical, satisfaction 85 fresh, village join, private land 3x, loan math 1100 — all unchanged.
7.3 Report: one line per element "Element N: DONE / PARTIAL / FAILED — evidence", one line per hardening "H N: PASS / ISSUES FOUND+FIXED / FAILED — what was found", plus tsc/build verbatim and the outputs of 7.2. Never claim DONE or PASS without evidence.

Build Elements 1-7 now, in order, hardening each element right after building it.
```

## بعد ما يتبني — فحصي أنا
- كل فحوصات البرومبتات 1-5 ضد التراجع (وبالذات: المرتبات بسياسة «بدون» لازم تطلع مطابقة لما قبل البرومبت ده رقماً برقم).
- فحوصات جديدة: رياضيات الضريبة والمنحة لكل صاحب مرتب (تاج وخاص) مع سلامة الكسور، سقف النسبة داخل الـreducer نفسه، أثر المزاج على الرضا المخزن بترتيب القيود الصحيح، صدق المستشار (توصية بتموت لما مشكلتها تموت)، تجميد التوقعات في سجل القرارات وكتابة الفعلي مرة واحدة، وضبط فيضان الفاكسات أوفلاين.
