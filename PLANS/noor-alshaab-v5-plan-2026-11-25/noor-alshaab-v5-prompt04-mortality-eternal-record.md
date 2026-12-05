# برومبت v5-4 — الوفاة والسجل الأبدي (أساس الوراثة والمقبرة)
## برومبت 4 من 20 — يُلصق في نفس مشروع King-of-Light

لحد دلوقتي مواطنوك لا يموتون أبداً — وده بيمنع الوراثة والمقبرة والحداد وكل قسم 17 و23 من خطتك. البرومبت ده بيضيف الموت كقانون طبيعي **له سبب دائماً**: الشيخوخة أو انهيار الصحة، لا موت عشوائي للشباب الأصحاء. وثروة المتوفى مش بتختفي ولا بتتوزع لسه (التوزيع في برومبت 11) — بتتحفظ كأمانة تركة عند قصر الشعب، فبيفضل مجموع ذهب العالم ثابت حتى والموت شغال.

**قرارات مقفولة (قابلة للفيتو منك):**
1. أسباب الموت دلوقتي: الشيخوخة (احتمال شهري بيزيد مع العمر) أو الصحة المنهارة (صحة < 15 تفتح خطر صغير في أي عمر). المرض كسبب جاي في برومبت 12. مفيش موت تحت سن 50 لمواطن صحته ≥ 15 — أبداً.
2. التركة بتروح أمانة عند قصر الشعب (heldEstates) عن طريق transferGold — لا ذهب بيضيع ولا بيتخلق بالموت.
3. الموت بيحصل في شهور الأوفلاين عادي (زي الولادة والجواز) وبيتذكر **بالاسم** في تقرير الغياب — مفيش إخفاء.
4. مبنى المقبرة نفسه في برومبت 11؛ البرومبت ده بيبني السجل والبيانات اللي المقبرة هتقف عليها.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 4: MORTALITY + THE ETERNAL RECORD
(Citizens die only from a cause — old age or collapsed health. Estates are held in trust. The dead are remembered forever.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1 (living clock), 2 (prayer) and 3 (gold audit: transferGold choke point in src/game/goldLedger.ts, totalWorldGold conservation) are built and externally verified. Type check 0 errors, build passes, all external suites green (logic 54, clock 29, schedules 22, bank 40, advisor 34, provinces 29, world 14+24, gold 28). Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME (line numbers from older audits have shifted).
- FROZEN: births/marriage/housing/labor rules and numbers; payroll/taxes/spending; the gold choke point (deaths move gold ONLY through transferGold); the prayer system; the clock; Prompt 8 online systems. Population changes still flow only through the existing reconcile path — deaths feed into it, never around it.
- THE GOLDEN RULE: nothing happens without a cause. A death without a recorded cause is a bug. Recall the citizen time scale: 1 citizen-year = 1 game month (30 game days).

LOCKED MORTALITY TABLE — monthly death probability by age (citizen-years), before the health modifier:
age < 50: 0 (unless health < 15, then 0.004)
50–59: 0.002
60–69: 0.006
70–79: 0.015
80–89: 0.040
90+: 0.100
Health modifier on the band probability: health >= 70 -> ×0.7; health < 30 -> ×1.8 (the health<15 rule above already covers the extreme). Cause recorded: 'old_age' when the band roll kills (including modified rolls at age >= 50); 'health' when a citizen under 50 dies via the health<15 rule, or when health < 15 at any age and the roll kills. Probabilities are per monthly processor run, rolled per citizen independently.

ELEMENT 1 — The eternal record (data model)
- New types: DeceasedRecord { citizenId, name, gender, birthMonth, deathMonth, ageAtDeath, cause: 'old_age' | 'health', lastJobThemeId: string | null, homeCubeId: number | null, spouseId: number | null, parentIds: number[], childrenCount, monthsWorked (accumulate from existing data if available, else 0 — do not invent), estateAmount (the wealth the citizen held at death), wasMarried: boolean }.
- GameState gains: eternalRecord: DeceasedRecord[] (hydrate default [], cap 1000, oldest trimmed first) — this is data, not graves; the cemetery (Prompt 11) reads it.
- PalaceOfPeople gains heldEstates: number (hydrate default 0) — total gold currently held in trust for the dead. It is a sub-accounting of palace gold, never a separate balance: palace.gold already contains it.
- PoliceRecord kind union gains 'death'.
- Citizen gains nothing in this element.
HARDENING 1:
- Hydrate safety: a forged eternalRecord (wrong shapes, negative ages, unknown cause strings) is sanitized entry-by-entry; heldEstates is clamped to [0, palace.gold].
- Programming logic: DeceasedRecord is written once at death and never mutated afterwards (the eternal record is append-only).

ELEMENT 2 — The death engine (src/game/mortality.ts)
- monthlyDeathRoll(citizen, totalMonths, rng) -> 'old_age' | 'health' | null implementing the LOCKED table exactly. rng is injected (the processor passes the game's usual random source) so tests can drive it deterministically.
- processDeaths(state, rng) -> { state, deaths: DeceasedRecord[] }: rolls every living citizen, collects the dead, and for each: builds the DeceasedRecord from the citizen's real data (childrenCount = living + recorded children via parentIds across the registry and the eternal record), appends it, appends a PoliceRecord { kind: 'death' }, and removes the citizen from the living registry while decrementing population by exactly the number of deaths (the reconcile invariant citizens.length === population must hold at the end of this step — deaths adjust BOTH sides here, and reconcileCitizens later treats the result as its baseline, never resurrecting or double-removing).
- Order inside the monthly processor: processDeaths runs immediately AFTER aging/milestones and BEFORE labor matching (the dead hold no jobs, file no CVs, request no housing, marry nobody, and are never paid).
HARDENING 2:
- Cause discipline fuzz (in the self-review): 200 citizens aged 30 with health 80 over 120 monthly rolls -> exactly 0 deaths. 200 citizens aged 92 over 24 rolls -> deaths > 0 and every death has a recorded cause from the locked set. A citizen aged 40 with health 10 CAN die with cause 'health' (drive the rng to force it) — and a citizen aged 40 with health 15 CANNOT die at all (roll forced to 0).
- Math: with the locked table, report the simulated median age at death for a cohort of 1000 citizens followed from age 50 (expected: late 70s to late 80s — report the real number).
- Exploit hunt: processDeaths is idempotent per month — running it twice for the same totalMonths must not double-kill (guard by the processor's existing month bookkeeping; a citizen already in the eternal record is never rolled again).

ELEMENT 3 — Consequences of a death (same processor step, immediately after the roll)
- Job: the deceased's jobCubeId/jobThemeId are released with the registry removal (matching next steps see the vacancy naturally — do not add a separate vacancy system).
- Spouse: the living spouse's spouseId is cleared and their record keeps the marriage history via the eternal record's spouseId link (the widow(er) is marriage-eligible again only from the NEXT month — the existing marriage step in the SAME month must not re-marry them; enforce by processing deaths before marriages + a diedThisMonth spouse guard).
- Children: children under 14 whose other parent is also dead/absent: if a living adult sibling (18+) or a living parent-recorded relative household exists, the child's householdId/homeCubeId move to that household; otherwise the child stays in the house and the household is flagged in an officeFax (registry office) as an orphan household needing the king's attention. Children never vanish, never live on the street data-wise, and are never removed by reconcile for being orphaned.
- Estate: the deceased's wealth moves via transferGold('citizens' -> 'palace', citizenId = the deceased BEFORE removal — sequence the transfer while the citizen record still exists) with kind 'gift' and a label naming it a held estate; palace.heldEstates += moved. The DeceasedRecord.estateAmount = moved. If wealth is 0, no transfer and estateAmount = 0.
- Notice: one officeFax (registry office) per month listing the deaths count and names (cap the names list at 5 + "+N آخرون"), and the deaths are returned for the Away Report (Element 5).
HARDENING 3:
- Conservation proof: totalWorldGold before and after a month containing deaths is identical, and sum(citizen.wealth) === citizenWealth holds after the estate transfers.
- Exploit hunt: a dying rich citizen's wealth cannot be double-counted (estate in palace AND still in citizenWealth) nor lost (in neither) — assert heldEstates increases by exactly the deceased's wealth and citizenWealth decreases by the same.
- Philosophical logic: the same-month re-marriage guard — a widow(er) is never re-married in the month of bereavement.

ELEMENT 4 — Agent truth (peopleAgents)
- A dead citizen's agent must not persist as a ghost: agents are derived from the living registry — verify the existing derivation drops the agent on the next sync (the same path emigration uses). If a visible agent exists at the moment of the month boundary, it is removed without a fake walk (month boundaries are processor events, not staged scenes — do not invent a funeral procession in this prompt).
- Citizen cards can no longer open for the dead (they are not in the living registry); family references to a deceased parent/spouse resolve to the eternal record for display (Element 5).
HARDENING 4:
- Truth audit: kill a citizen in a test state, sync agents, assert no agent carries that citizenId and the agent count equals the living registry count (capped as usual).

ELEMENT 5 — UX/UI: the dead are visible, honestly (game feel, not a dashboard)
- Palace offices overlay: a new tab "السجل الأبدي" listing the eternal record, most recent first, display cap 50: name, age at death, birth/death months as game dates, cause in plain Arabic ("تقدّم في السن" / "تدهور الصحة"), last job if any, estate held if > 0 ("تركة محفوظة لدى قصر الشعب: {n}"). Empty state: "لا وفيات مسجلة بعد — رعاياك أحياء يرزقون".
- Away Report: deaths during absence are listed by name (up to 5 + count) in a somber line — never hidden inside aggregate numbers.
- Citizen registry tab (existing): a living citizen's parents/spouse who are deceased show "متوفى" beside their name, resolved from the eternal record.
- No new overlays; no popups on death (the office fax + away report carry the news); nothing auto-opens.
HARDENING 5:
- Truth audit: every number/name in the eternal-record tab comes from a DeceasedRecord field — kill a named citizen in a test state and read the tab's data source: the same name, age and cause appear.

ELEMENT 6 — Assembly
- Monthly processor order is now: aging/milestones -> DEATHS -> labor matching -> housing -> marriages -> modifiers -> reconcile -> payroll (with taxes) -> spending -> land requests -> private matching -> bank installments -> bank trades -> advisor briefing -> decree actuals -> trims.
- Offline parity: offline months run processDeaths like every other step (deaths DO happen offline — unlike prayer, which is live-only), and the Away Report aggregates them.
- Save compatibility: old saves hydrate with eternalRecord [] and heldEstates 0; no citizen is retroactively killed on load.

ELEMENT 7 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. The Hardening 2 cause-discipline fuzz and the cohort median age at death, with real numbers.
3. The Hardening 3 conservation + estate exactness proofs, with real numbers.
4. The agent ghost audit (Hardening 4) and the eternal-record truth audit (Hardening 5).
5. Regressions: fresh-game satisfaction 85; citizens.length === population and sum(wealth) === citizenWealth after every simulated month in a 24-month run that includes deaths; payroll/bank/prayer/gold suites' baselines unchanged; totalWorldGold constant across the whole 24-month run.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
