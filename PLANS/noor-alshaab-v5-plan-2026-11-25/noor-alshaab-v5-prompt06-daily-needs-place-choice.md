# برومبت v5-6 — الاحتياجات اليومية واختيار الأماكن
## برومبت 6 من 20 — يُلصق في نفس مشروع King-of-Light

لحد دلوقتي «الغذاء» في رضا المملكة رقم جماعي بيتحسب من بره: محدش عارف مين أكل ومين لأ. البرومبت ده بيخلي الرضا الغذائي طالع من المواطنين نفسهم: كل مواطن له احتياج يومي بيختلف بعمره وشغله وصحته، ودرجته بتتحدد من وصوله الحقيقي للأكل (نصيب الفرد + التنوع). وكمان المواطن بيبقى له مكان ترفيه مفضل بيرجع له — الذاكرة المكانية اللي هتبني عليها الازدحامات المنطقية بعدين.

**قرارات مقفولة (قابلة للفيتو منك):**
1. الاحتياجات اليومية طبقة رضا، مش طبقة اقتصاد: الشراء الشهري من برومبت 4 زي ما هو بالحرف (مبالغ وقواعد) — اليومي بيقيس الوصول والتنوع بس، ومبيخصمش مخزون.
2. مرساة إلزامية: المملكة الجديدة لازم تفضل رضاها الكلي 85 بالضبط بعد التغيير — منحنى الدرجات بيتركب على قيمة المكوّن الغذائي القديم عند البداية، وGemini لازم يبلّغ رقم المرساة اللي لقاه.
3. إعادة بناء نمو السكان على أسباب كاملة (ولادات ووصول) بتاعة برومبت 10 زي الخطة — البرومبت ده بيبدل مصدر مكوّن الغذاء بس، وأرقام النمو مجمدة.
4. «المزاج» في أرقام الاحتياج بره النطاق دلوقتي (شريط الرأي من برومبت 5 هو وكيله البصري في الكارت) — التباين بييجي من العمر والشغل والصحة.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 6: DAILY NEEDS & PLACE CHOICE
(Kingdom food satisfaction stops being an outside guess: it is aggregated from each citizen's own daily need, access and variety. Citizens remember the leisure places they liked and go back.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1–5 are built and externally verified (living clock; prayer; gold audit with totalWorldGold conservation; mortality + eternal record; personality/memory/opinion with piety-ordered prayer attendance). Type check 0 errors, build passes, all external suites green (logic 54, clock 29, schedules 22, bank 40, advisor 34, provinces 29, world 14+24, gold 28, mortality 39, personality 24). Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME.
- FROZEN: monthly spending amounts and rules (only leisure VENUE CHOICE changes, Element 4); satisfaction weights (0.45 food / 0.20 water / 0.20 housing / 0.15 entertainment), the hunger cap (30) and arrears cap; population growth/shrink numbers and thresholds (Prompt 10 owns their cause rebuild); payroll/taxes; the gold choke point; prayer; mortality; personality/opinion.
- THE GOLDEN RULE: nothing happens without a cause. A citizen's food score must be explainable from HIS need and the kingdom's real food access — never from a global dial.

ELEMENT 1 — The daily needs engine (src/game/needs.ts)
- citizenDailyFoodNeed(citizen, totalMonths) -> number (units/day, deterministic): base by age: < 14 -> 0.6; 14–59 -> 1.0; 60+ -> 0.8. Heavy-job multiplier ×1.3 when the citizen's CURRENT jobThemeId is one of: quarry, iron_mine, copper_mine, gold_mine, gem_mine, oil_well, forest (verify these theme ids exist; use the real ids). No other inputs.
- FoodAccess { foodPerCapita: number, varietyCount: number } where foodPerCapita = totalFood / max(1, population) using the EXISTING getTotalFood (fish+crops+meat+bread — water is not food), and varietyCount = how many of those 4 food types currently have stock > 0.
- citizenFoodScore(citizen, access, totalMonths) -> 0..100: let coverage = access.foodPerCapita / citizenDailyFoodNeed(citizen); base = clamp(coverage, 0, 1.2) / 1.2 * 85; varietyBonus = (varietyCount - 1) * 5 (so 1 type +0, 4 types +15); healthDrag = citizen.attrs.health < 30 ? -10 : 0; score = clamp(round(base + varietyBonus + healthDrag), 0, 100).
- aggregateDailyFood(state) -> { avgScore, scores: Map<number, number> }: pure, deterministic, one score per living citizen; avgScore = mean of scores (0 citizens -> 100, matching the existing empty-kingdom convention if one exists — otherwise report the choice).
HARDENING 1:
- Anchor audit (MANDATORY): find the CURRENT food component value that computeNeedsAndSatisfaction produces for a fresh kingdom (population 10, 20 crops, 10 water). The score curve above must reproduce the SAME total satisfaction (85) for the fresh state after Element 2 wires it in. Compute what avgScore the fresh state yields with the formula as written (foodPerCapita = 2.0, variety 1, mostly adult needs ~1.0 -> coverage 2.0 -> clamped 1.2 -> base 85, +0 variety, health fine -> 85). If the old component differs from 85, adjust ONLY the base-curve constant (85 in the formula) so the fresh total lands exactly on the old value, and REPORT the old component value and the constant you used.
- Monotonicity proofs: at fixed need, score never decreases when foodPerCapita or varietyCount rises; at fixed access, a heavy-job citizen scores <= an otherwise identical office worker, with equality when coverage >= 1.2 for both.

ELEMENT 2 — Satisfaction reads the citizens (people.ts)
- computeNeedsAndSatisfaction: the food component now = aggregateDailyFood(state).avgScore (weight 0.45 unchanged). The hunger flag (which caps satisfaction at 30) now triggers when avgScore < 25 (was: its previous stock-based condition — replace the condition, keep the cap). Water/housing/entertainment components unchanged.
- Every other consumer of satisfaction (growth, advisor, visas, UI) reads the same function as before — no consumer changes.
HARDENING 2:
- Regression battery: fresh-game total satisfaction is EXACTLY 85 (report it); a starving crafted state (0 food) still caps at 30 via the hunger flag; the logic suite's satisfaction-sensitive baselines (village joining at reputation, offline deltas) are re-verified in the self-review.
- Philosophical logic: two kingdoms with identical total food but different variety now differ in satisfaction — demonstrate with a crafted pair (variety is a real cause).

ELEMENT 3 — Seven-day need history (per citizen)
- Citizen gains needHistory7: number[] (hydrate default []), the citizen's own daily food scores, newest last, capped at 7.
- At each LIVE day rollover (the existing day-boundary path in gameState where the day increments), after computing aggregateDailyFood for the new day, append each living citizen's score to his needHistory7 (cap 7). Citizens born/arriving start [].
- Offline: on return, append ONE entry per citizen computed from the restored state's access (the return day) — never fabricate per-day entries for days the simulation did not individually process.
HARDENING 3:
- Cap + truth proof: after 10 live rollovers a citizen's history has exactly 7 entries, each equal to the score aggregateDailyFood computed for him that day (recompute and compare for a sampled citizen).
- Exploit hunt: needHistory7 is display/analysis data — nothing may read it to change gold, staffing or growth in this prompt.

ELEMENT 4 — Place preference (spending.ts leisure branch + citizen field)
- Citizen gains preferredVenueCubeId: number | null (hydrate default null).
- In the existing monthly leisure spending: when a citizen is chosen for a leisure spend and his preferredVenueCubeId points to a cube that (a) still exists, (b) still carries a leisure theme (restaurant/cafe/theater/hotel), (c) is staffed this month, and (d) has not hit the existing 20-visitors cap — then with a deterministic roll hash(citizenId + totalMonths) % 10 < 7 he visits the preferred venue; otherwise the existing venue-choice rule applies unchanged. Prices, splits (70/30), eligibility and wealth rules are ALL unchanged.
- After ANY leisure visit (preferred or not), preferredVenueCubeId := the visited cube.
HARDENING 4:
- Truth audit: craft a citizen with a preferred staffed restaurant and a nearer staffed cafe; over 10 simulated months with the deterministic hash, he visits the restaurant in the months the hash dictates and the preference never points to a demolished/unstaffed cube after a visit elsewhere.
- Conservation: totalWorldGold unchanged by this element (venue choice moves no new gold — the same spend happens, only the destination can differ; the 70/30 split follows the visited venue's owner as before).

ELEMENT 5 — UX/UI (game feel, not a dashboard)
- CitizenCard gains a compact "احتياجاته" line: today's food score (from the last aggregate) + his 7-day average when needHistory7 is non-empty ('متوسط آخر ٧ أيام: {n}'), and a "مكانه المفضل" line naming the preferred venue's theme in Arabic when preferredVenueCubeId resolves to an existing leisure cube (omit the line entirely when it does not — never show a stale place).
- The needs/satisfaction breakdown UI (wherever the food component is displayed) labels its source honestly: 'الغذاء — من احتياجات المواطنين اليومية'. No new overlays; nothing auto-opens.
HARDENING 5:
- Truth audit: the card's displayed 7-day average equals the mean of the stored needHistory7 (rounded the same way the UI rounds); the preferred-place line disappears when the venue cube is removed.

ELEMENT 6 — Assembly
- Day-rollover order: needs aggregate is computed inside computeNeedsAndSatisfaction on demand (pure) AND once at rollover for the history append — both from the same function, never two implementations.
- Offline parity: satisfaction during offline months uses the same per-citizen aggregate (the monthly processor already calls computeNeedsAndSatisfaction); history follows the Element 3 offline rule.
- Save compatibility: old saves hydrate with needHistory7 [] and preferredVenueCubeId null.

ELEMENT 7 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. The Hardening 1 anchor audit WITH the old component value and the curve constant used; monotonicity proofs.
3. Fresh-game satisfaction EXACTLY 85; starving-state hunger cap 30; the variety pair demonstration.
4. Hardening 3 history cap/truth proof; Hardening 4 venue preference audit + gold conservation.
5. Regressions: citizens.length === population and sum(wealth) === citizenWealth after a 24-month run; totalWorldGold constant; all prior systems' baselines (prayer selection, mortality fuzz expectations, bank, advisor) unchanged.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
