# نور الشعب — البرومبت 3: دورة حياة المواطن والمكاتب (الدواوين)

## الصيغة الجديدة (طلبك — وبقت قاعدة دائمة من هنا ورايح)
كل عنصر دلوقتي له خطوتان: **ابنِ العنصر → اختبر وحصّن العنصر** قبل ما تنقل للي بعده. التحصين بيمر على خمس عدسات: أمنية، منطق فلسفي (هل الميكانيكية عادلة ومفهومة؟)، منطق رياضي، منطق برمجي، وصيد ثغرات واستغلالات وإصلاحها قبل ما تحصل — مع فحص توافق العنصر مع البيئة الحالية وتكامله مع القديم والجديد. والبرومبت نفسه بيصرّح لـGemini بحرية إصلاح أي مشكلة يكتشفها ورفع جودة المنطق والاقتصاد والكود. البرومبتان 1 و2 اتكتبوا قبل القاعدة دي — فحصي أنا عليهم بعد بنائهم هيطبق نفس العدسات الخمسة.

## قرارات تصميم قفلتها (قولي لو عايز تغيّر أي واحدة)
1. **سنة المواطن = شهر لعب واحد** (30 يوم لعب). غير كده طفل النهاردة هيوصل 14 سنة بعد 420 ساعة لعب فعلي — محدش هيشوف النظام أصلاً. بالضغط ده: مواليد اللعبة يبلغوا بعد 14 شهر لعب، والسكان الابتدائيين فيهم أطفال 10–13 سنة فهتشوف خط الإنتاج شغال من أول شهور.
2. **المكاتب = دواوين القصر دلوقتي** (مكتب العمل/الإسكان/الزواج/الشرطة كأقسام وسجلّات وطوابير في واجهة القصر) — مباني مكاتب منفصلة بمدنها هتكون توسعة شكلية لاحقة لو حبيت؛ المنطق كله هنا.
3. **سجل المواطنين مرآة لرقم السكان الحالي**: كل الأنظمة المتحقق منها (توظيف/رضا/نمو) بتفضل تقرا `population` زي ما هي، والسجل بيترجم الرقم لأشخاص حقيقيين — صفر مخاطرة على اللي اتبنى واتفحص.

## البرومبت (الصقه في نفس المشروع — بعد البرومبتين 1 و2)

```
NOOR AL-SHAAB — PROMPT 3: CITIZEN LIFECYCLE & THE PALACE OFFICES (Labor, Housing, Marriage, Police).
Already DONE and verified — do not change their rules: game core, villages, Prompt 1 citizen visuals (anchors, street paths, truthful text, scale, lighting), Prompt 2 economy (material costs, WAGE_BY_THEME payroll, citizenWealth, ledger, anti-inflation bourse). Frozen: satisfaction weights, staffing priority, HOUSE_CAPACITY = 5 and getHouseCapacity(cubes) in people.ts, MONTH_DAYS = 30, save key "noor-alshaab-save-v1".

WORKING METHOD (mandatory — read carefully, it has changed):
- Build the NUMBERED ELEMENTS strictly in order.
- After EACH element is built, immediately run its paired HARDENING block (marked H1, H2, ...) before starting the next element. A hardening block examines the just-built element through five lenses: (1) security, (2) philosophical logic — is the mechanic fair, understandable, and true to a kingdom where competence is rewarded but nobody is abandoned, (3) mathematical logic — formulas, bounds, distributions, (4) programming logic — invariants, edge cases, state consistency, (5) exploit hunt — how could a player or a bug abuse this element, and the pre-emptive fix.
- You have explicit freedom — and duty — to fix any problem a hardening block uncovers, and to raise the quality of logic, mathematics, economy and code you touch, as long as frozen rules above are not violated.
- Every element must integrate with the existing environment and with the other elements of this prompt: one coherent kingdom, no orphan systems, no duplicated sources of truth.
- Element 9 assembles everything; Element 10 is the final self-review with numeric tests and an honest per-element report (build + hardening results).

====================================================================
ELEMENT 1 — THE CITIZEN REGISTRY (src/game/citizens.ts, new)
====================================================================
1.1 Type Citizen { id: number, name: string, gender: 'm'|'f', birthMonth: number, householdId: number, homeCubeId: number|null,
  spouseId: number|null, parentIds: [number, number]|null, jobCubeId: number|null, jobThemeId: ThemeId|null,
  wealth: number, attrs: { physical: number, professional: number, social: number, health: number, intelligence: number },
  cvFiled: boolean, housingRequestMonth: number|null }.
  GameState gains: citizens: Citizen[], nextCitizenId: number, totalMonths: number, officeFaxes: OfficeFax[], policeRecords: PoliceRecord[].
  OfficeFax { id, month, office: 'housing'|'labor', textAr, actionThemeId?: ThemeId }. PoliceRecord { id, month, kind: 'birth'|'marriage'|'housing'|'dissolution', textAr, citizenIds: number[] }.
1.2 Age: ageYears(citizen, state) = state.totalMonths - citizen.birthMonth. One citizen-year = one game month (deliberate time compression — do not "fix" it).
1.3 Attribute generation: each stat = round(100 * (r1 + r2 + r3) / 3) with r in [0,1) — a bell distribution: mean ~50, genuine tails (a few citizens are truly gifted or weak — never uniform, never all-average).
1.4 Generation for a fresh game AND for old saves (hydrate, when citizens is absent): build exactly `population` citizens forming households inside the starting houses: composition must include married couples, children aged 10-13 (so milestones arrive within the first months), teens, workers-age adults and at least one elder. Names come from the existing name lists — first move MALE_NAMES/FEMALE_NAMES into src/game/names.ts and have peopleAgents.ts import them from there (no behavior change).
1.5 reconcileCitizens(state) — the ONLY function allowed to add/remove citizens, called after every day rollover and every month boundary:
  - While citizens.length < population: add citizens — prefer BIRTHS (Element 6 rules) when an eligible married housed couple exists; otherwise ARRIVALS (60% single adult 18-40, 30% couple, 10% couple + one child 1-6). Arrivals file a CV immediately if 14+ and a housing request if they found no household.
  - While citizens.length > population: EMIGRATION — remove unemployed single adults first, then oldest singles; a child under 14 never leaves alone (leaves only with its household, counted inside the same delta; if the family is larger than the remaining delta, skip it and pick another candidate). Removing a spouse dissolves the marriage (PoliceRecord kind 'dissolution', spouse.spouseId = null).
  - After reconcile, population is NOT recomputed from citizens anywhere else — citizens.length === population is an invariant reconcile restores, and state.population remains the value all existing systems read.
HARDENING 1:
  - Security: on hydrate, clamp every loaded citizen (attrs 0..100, wealth >= 0, birthMonth <= totalMonths, ids unique — regenerate duplicates); a tampered save must self-heal, never crash.
  - Programming logic: prove the invariant citizens.length === population holds after reconcile for deltas -6..+6 including the Level-1 population floor case.
  - Exploit hunt: no code path except reconcile may change citizens.length; search your own diff for violations and remove them.
  - Philosophy: arrivals and births are people with names and files from their first second — nobody is a naked number.

====================================================================
ELEMENT 2 — AGING & THE MONTHLY PROCESSOR
====================================================================
2.1 state.totalMonths increments exactly once per month boundary, at the same TICK point where Prompt 2 payroll runs (days 31, 61, ...), BEFORE payroll. The monthly processor then runs in this exact order: (a) aging/milestones scan, (b) Labor matching (Element 3), (c) Housing grants (Element 4), (d) Marriages (Element 5), (e) school/clinic modifiers (Element 6), (f) reconcileCitizens, (g) payroll (existing, unchanged — but see 3.4).
2.2 Milestones (each fires exactly once per citizen): reaching age 14 -> file CV (cvFiled = true, Labor Office). Reaching age 15 -> eligible for independent housing request + marriage. Flags derive from cvFiled and housingRequestMonth — no duplicate milestone state.
HARDENING 2:
  - Programming logic: offline jumps of 2-3 months (Element 8) must process every crossed month in order — milestones fire once, never twice, never skipped; totalMonths is monotonic: totalMonths = max(stored, floor((day-1)/30)) on hydrate.
  - Mathematical logic: milestone ages are exact integer comparisons on ageYears — no float drift.

====================================================================
ELEMENT 3 — LABOR OFFICE (مكتب العمل): CVs & COMPETENCE MATCHING
====================================================================
3.1 Every citizen aged 14+ without a job has an active CV (auto-filed at 14, on arrival, and on job loss). A CV is data, not a building: { citizenId, filedMonth, topAttribute }.
3.2 Matching (monthly, inside the processor): take the staffed slots from the EXISTING computeStaffing result (cubeId, slot, themeId) — the office never changes HOW MANY are staffed, it decides WHO holds each slot. Score for citizen c and theme t: score = sum over the five attrs of MATCH_WEIGHTS[t][attr] * c.attrs[attr] + waitingBonus, where waitingBonus = +2 per month the CV has been waiting (fairness pressure). MATCH_WEIGHTS (rows sum to 1):
  mines/oil_well/quarry: physical .55, professional .30, health .15
  farm/wheat_farm/orchard/pasture/forest/sea: physical .45, professional .35, health .20
  workshop/jeweler/bakery: professional .55, intelligence .25, physical .20
  shop/grand_market/trade_office/restaurant/cafe/theater: social .50, professional .30, intelligence .20
  school/clinic: intelligence .55, professional .30, social .15
  warehouse_bldg/well: physical .40, professional .40, health .20
  Assignment: greedy by best score per slot, deterministic tie-break by lower citizen id. A citizen holds at most one job; a slot has at most one holder. Holders keep their job across months unless they emigrate or a strictly better match appears with score higher by >= 15 (stability — no monthly churn).
3.3 Job loss: if a holder's building is demolished or becomes unstaffed, the citizen's CV reactivates the same month.
3.4 Payroll integration (Prompt 2 amendment — the only permitted change to payroll): when payroll pays a staffed slot, the holder citizen's wealth += that slot's wage; citizenWealth remains the aggregate and MUST equal the sum of all citizens' wealth after every payroll. If a staffed slot has no holder (population smaller than slots cannot happen while the Element 1 invariant holds — if it ever does, pay nobody for that slot and log it in the self-review).
HARDENING 3:
  - Philosophy: competence first, but the waiting bonus guarantees nobody is skipped forever — verify a worst-attr citizen (all stats 20) still gets matched within a bounded number of months when slots exist.
  - Mathematical logic: MATCH_WEIGHTS rows sum to exactly 1 (assert in code review); scores are bounded 0..100 + waitingBonus.
  - Exploit hunt: attribute inflation must not decide everything — school gains are capped in Element 6; a citizen cannot hold two jobs even if two slots pick him in the same pass (mark assigned inside the loop).
  - Programming logic: matching is a pure function of (citizens, staffedSlots) — same inputs, same assignment (deterministic; no Math.random inside matching).

====================================================================
ELEMENT 4 — HOUSING OFFICE (مكتب الإسكان): REQUESTS, GRANTS, THE PALACE FAX
====================================================================
4.1 A housing request = a citizen (15+) or a married couple wanting to FOUND a new household. Filed automatically at 15 if the citizen is not already a household head, on marriage (Element 5), and on arrival without a household. housingRequestMonth records the filing month.
4.2 Capacity rule (do not conflate with person-capacity): a grant is possible while householdsCount < number of house buildings on owned cubes (themeId or secondThemeId === 'house'). Person capacity stays governed by getHouseCapacity as before.
4.3 Monthly grants: sort open requests by priority = waitingMonths*10 + (employed ? 25 : 0) + (married ? 20 : 0) + children*5. Grant from the top while capacity allows: create householdId, set homeCubeId to a house cube with no primary household, clear the request, PoliceRecord kind 'housing'.
4.4 The fax: if, after grants, open requests remain AND (queue length >= 3 OR oldest waiting >= 2 months), push ONE OfficeFax { office: 'housing', textAr: "مكتب الإسكان: {n} أسرة تنتظر سكناً منذ {m} شهر — يُنصح ببناء بيوت جديدة", actionThemeId: 'house' } — at most one housing fax per month. Fax display lives in Element 7; the fax button arms House and focuses the palace (existing navigation patterns).
HARDENING 4:
  - Exploit hunt: grants are processed sequentially against LIVE counts (no double-grant of the last unit inside one pass); marrying purely for priority points still requires a real registered marriage (Element 5 gates) and grants only a household the couple actually heads.
  - Mathematical logic: priority is monotone in waiting time — a request can never be overtaken forever; prove the oldest request is granted first once capacity exists for it.
  - Programming logic: householdsCount is always derived from citizens (count distinct householdId among household heads), never a separately stored counter that can drift.

====================================================================
ELEMENT 5 — MARRIAGE OFFICE (مكتب الزواج) & POLICE RECORDS (مكتب الشرطة)
====================================================================
5.1 Eligibility (checked INSIDE the marry function, not only in UI): both partners age >= 15, both currently unmarried, at least one partner employed OR both with active CVs.
5.2 Monthly matching: pair eligible singles minimizing age gap, tie-break by higher combined social attr; at most 3 marriages per month. On marriage: set spouseId both ways, merge into one household (the employed partner's household, else a new one), auto-file a housing request if they head no house, PoliceRecord kind 'marriage' with textAr naming both, stamped (records are append-only — no delete or edit path exists anywhere).
5.3 Births and housing grants also write PoliceRecords (kinds 'birth' and 'housing') — the police office is the kingdom's stamped memory.
HARDENING 5:
  - Security/logic: bigamy impossible by construction (spouseId checked in the function); a marriage where either partner emigrated in the same month's earlier reconcile step must not execute (processor order in 2.1 already prevents it — verify).
  - Philosophy: marriage requires work or an active job search — responsibility precedes founding a family; the rule is in the logic, not in a tooltip.

====================================================================
ELEMENT 6 — BIRTHS, INHERITANCE & INSTITUTIONS THAT SHAPE PEOPLE
====================================================================
6.1 Births happen ONLY through reconcileCitizens (Element 1): when growth is granted and an eligible couple exists (married, both alive in the kingdom, wife aged 18-40, household has < 4 children, couple married >= 1 month), the new citizen is their child: birthMonth = totalMonths, homeCubeId/householdId = parents', PoliceRecord kind 'birth'. If several couples are eligible, choose the longest-married. If none, growth falls back to arrivals.
6.2 Inheritance: child stat = clamp(round((father + mother) / 2 * 0.9 + 50 * 0.1 + noise), 1, 100), noise uniform in [-10, +10] — the 10% pull toward 50 is regression to the mean: bloodlines must not compound into super-citizens or collapse over generations.
6.3 Monthly institution modifiers (inside the processor, step (e)): if a school building exists, citizens aged 6-13 gain +2 intelligence, +1 professional (caps 90). If a clinic exists, every citizen gains +1 health (cap 90). Citizens aged 60+ lose 1 physical per month (floor 10). Demolishing the building stops its modifier the same month.
HARDENING 6:
  - Mathematical logic: births can never exceed the growth the day-rollover granted (reconcile is the only door); run a 20-generation inheritance simulation mentally/in-test: stats stay within [1,100] and the population mean does not drift beyond 40-60.
  - Exploit hunt: modifiers have hard caps and require the building to exist on an owned cube at processing time — no permanent buffs from a demolished school.
  - Philosophy: institutions visibly shape the next generation — education and health are investments, not decorations.

====================================================================
ELEMENT 7 — THE OFFICES UI (الدواوين) — compact, game-like, never auto-opening
====================================================================
7.1 The Palace overlay panel gains a "دواوين المملكة" row of four compact office chips with live counts: العمل (CVs seeking), الإسكان (queue length), الزواج (marriages this month), الشرطة (total records). Tapping a chip opens ONE offices overlay (max 520px wide, scrollable, closes with Esc/backdrop) with four tabs.
7.2 Tabs: Labor — list of CVs (name, age, top attribute, waiting months, status) + current job holders per building theme (counts); Housing — the queue with priority scores and waiting times + the latest housing fax with its "ابنِ بيتاً" button; Marriage — this month's marriages + eligibility count; Police — latest 20 records (stamped list). A fifth tab "سجل المواطنين" lists citizens (name, age, job or "يبحث عن عمل"/"طالب"/"متقاعد", household, wealth) — render at most 50 rows with a "و {n} آخرون" footer.
7.3 All offices UI reads state only — every decision happens in the monthly processor, never in a click handler.
HARDENING 7:
  - Programming logic: rendering 300+ citizens must not re-render the 3D canvas or block ticks (lists are plain mapped rows, counts memoized from state).
  - Design rule: the overlay never opens by itself, never shrinks the map, and the chips row adds no permanent height beyond the existing palace panel.

====================================================================
ELEMENT 8 — OFFLINE PARITY & SAVE MIGRATION
====================================================================
8.1 simulateOfflineProgress: for each full month crossed (at most 3), run the SAME monthly processor (aging, matching, housing, marriages, modifiers, reconcile, payroll) on the saved state, in order. AwayReport gains counts { births, cvsFiled, marriages, housingGranted, faxesSent } and the Away UI shows one summary line when any is non-zero: "أثناء غيابك: {births} مولود، {marriages} زواج، {housingGranted} أسرة سكنت".
8.2 Hydrate: absent citizens -> generate per Element 1.4 with totalMonths = floor((day-1)/30); absent officeFaxes/policeRecords -> []. Old saves keep every existing behavior.
HARDENING 8:
  - Programming logic: months are processed from stored totalMonths — reloading the same save twice must not double-process a month (the saved totalMonths after simulation is the new floor).
  - Consistency: after offline simulation, citizens.length === population and sum(citizen.wealth) === citizenWealth — assert both in the self-review test.

====================================================================
ELEMENT 9 — ASSEMBLY
====================================================================
9.1 One monthly heartbeat drives everything in the order of 2.1; the visual citizens (peopleAgents) keep working untouched — registry citizens are the legal population, agents remain their visual representatives.
9.2 Cross-checks wired: payroll pays named holders (3.4); housing faxes surface in the Housing tab (4.4) and are ready for the future Advisor inbox (same officeFaxes array — do not build a second queue); citizen wealth from Prompt 2's aggregate now has per-person truth.

====================================================================
ELEMENT 10 — FINAL SELF-REVIEW, NUMERIC TESTS & REPORT (mandatory, last)
====================================================================
10.1 tsc --noEmit = zero errors; npm run build succeeds; no @ts-ignore.
10.2 Numeric/behavioral tests (report outputs):
  (a) Distribution: generate 3000 citizens — every attribute mean within 45-55, and at least 1% of all stats >= 85 and at least 1% <= 15.
  (b) Marathon invariant: simulate 600 days on a growing kingdom — after every month boundary assert citizens.length === population, no citizen holds 2 jobs, holders <= staffed slots, households <= house buildings OR housing queue non-empty, sum(wealth) === citizenWealth after payroll months.
  (c) Milestones: one citizen crossing age 14 during a 3-month offline jump files exactly 1 CV; crossing 15 files at most 1 housing request.
  (d) Marriage law: attempt marriages with a 14-year-old partner and with an already-married citizen — both rejected inside the marry function; every executed marriage has exactly one police record.
  (e) Housing fairness: with 1 free unit and 3 queued requests, the highest-priority (oldest boosted) request wins; at most 1 housing fax per month across 6 queued months.
  (f) Regression: fresh-game satisfaction is still 85, a village still joins after 2 loyal days, Prompt 2 payroll totals on a fixed state are unchanged.
10.3 Report format: one line per element "Element N: DONE / PARTIAL / FAILED — evidence", one line per hardening "H N: PASS / ISSUES FOUND+FIXED / FAILED — what was found", plus tsc/build results verbatim and the numeric outputs of 10.2. Never claim DONE or PASS without evidence.

Build Elements 1-10 now, in order, hardening each element right after building it.
```

## بعد ما يتبني — فحصي أنا (بنفس العدسات الخمسة)
- بوابات + اختبارات الـ54 + اختبارات الاقتصاد بتاعة البرومبت 2 (منع التراجع).
- اختبارات جديدة: توزيع القدرات إحصائياً، ماراثون ثوابت 600 يوم (سجل = سكان، مجموع ثروات = ثروة المواطنين، مفيش وظيفتين لمواطن)، وحدوية المراحل العمرية في قفزات الأوفلاين، قانون الزواج والسكن، وعدالة الطوابير.
- تقرير عنصراً + تحصيناً قبل كتابة البرومبت 4 (القطاع الخاص والإنفاق).
