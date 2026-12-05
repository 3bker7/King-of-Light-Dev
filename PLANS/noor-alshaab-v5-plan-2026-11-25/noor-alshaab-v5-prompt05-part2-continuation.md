# برومبت v5-5 — تكملة (العناصر 2–8) بعد ما الليميت قطع
## يُلصق في نفس مشروع King-of-Light بعد ما الليميت يتجدد — ما تلصقش البرومبت الأصلي تاني

اللي حصل: الليميت قطع بعد العنصر 1. نزل كوميت `c0ffc47` فيه السمات بس (personality.ts + حقل traits)، والبناء حاليًا واقف على 4 أخطاء كتابة. التكملة دي بتصلّح الأخطاء الأول وبعدين تبني العناصر 2–8 زي ما هي من البرومبت الأصلي.

الصق التكملة زي ما هي:

```text
NOOR AL-SHAAB — V5 PROMPT 5, CONTINUATION (Elements 2–8)
(Element 1 — traits — is ALREADY BUILT in commit c0ffc47: src/game/personality.ts has generateTraits, inheritTraits, sanitizeTraitsOnHydrate, TRAIT_LABELS_AR, and Citizen.traits exists. Do NOT rebuild Element 1. personality.ts may only gain the NEW exports named below.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1–4 are built and externally verified. Type check currently shows exactly 4 errors (listed in FIX 0) because the previous session was cut mid-integration.

METHOD (follow exactly):
- FIX 0 first, alone, and get the type check to 0 errors BEFORE any new element. Then build the numbered elements IN ORDER, each followed by its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME.
- FROZEN: Element 1's trait generation/inheritance/sanitizer and its numbers; the mortality table and processDeaths behavior; the gold choke point (this prompt moves NO gold); prayer buff math and mosque capacity (24 per staffed mosque); the clock; the attrs formula; labor matching scores; spending amounts.
- THE GOLDEN RULE: nothing happens without a cause. A memory of an event that did not happen to THIS citizen is a bug. An opinion change without a memory or the stated drift rule behind it is a bug.

FIX 0 — Repair the 4 type errors (no new features)
The errors, all caused by Citizen.traits becoming required:
1. src/components/CitizenCard.tsx (~line 103): a Citizen object literal is missing `traits`. Fix: add traits: generateTraits(thatCitizen.id, thatCitizen.birthMonth) using the existing import path for personality.ts (add the import if absent — do not duplicate an existing one).
2. src/world3d/peopleAgents.ts (~line 903): a Citizen object literal is missing `traits`. Same fix.
3. src/world3d/peopleAgents.ts (~lines 933–934): two "Citizen | null is not assignable to Citizen" errors at what should be inheritTraits parent arguments. Fix by null-guarding at the call site: pass each parent only when non-null, matching inheritTraits' existing signature (it already accepts missing parents per its Element 1 contract — if its signature requires both parents as Citizen, adapt the CALL to fall back to generateTraits(childId, birthMonth) when either parent is null; do NOT change inheritTraits itself).
GATE: type check = 0 errors and production build succeeds. Only then continue.

ELEMENT 2 — Citizen memory (stored on the citizen)
- In personality.ts add: CitizenMemory { month, kind, cubeId: number | null, amount: number | null } with kind in: 'job_gained' | 'job_lost' | 'married' | 'child_born' | 'got_housing' | 'prayer_attended' | 'death_in_family' | 'land_bought' | 'land_denied'; memoryTextAr(memory) generating the display text from kind + fields (NO free-text field on the memory — text is derived, never stored); addCitizenMemory(citizen, memory) -> Citizen (pure; appends and keeps only the LAST 12, oldest dropped).
- Citizen gains memories: CitizenMemory[] (hydrate default []; every Citizen literal in the codebase gains memories: [] — search for them all).
- Wiring — write memories ONLY where the event is already known per-citizen:
  * Labor matching (monthlyProcessor): jobCubeId null -> job = 'job_gained' (cubeId = job cube); had a job -> none = 'job_lost'.
  * Marriage step: both spouses gain 'married'.
  * Births: both parents gain 'child_born'.
  * Housing grants: the granted citizen gains 'got_housing'.
  * Prayer completion path (where attendance/prayerLog is recorded): each attendee gains 'prayer_attended' (cubeId = mosque cube).
  * Deaths: from the processDeaths result in the processor — the bereaved spouse and the deceased's living children gain 'death_in_family'.
  * Land requests: approval -> buyer gains 'land_bought' (amount = price); denial -> 'land_denied'.
- No other memory writes exist. Aggregate kingdom events are NOT personal memories.
HARDENING 2:
- Truth audit: drive a crafted state through one monthly processor run with a known job gain, a marriage and a death; assert each memory landed on exactly the citizens involved and nobody else, with the right kind/cubeId.
- Cap proof: appending 20 memories leaves exactly 12, the newest.
- Exploit hunt: no code path may read memories to change gold, prices or staffing in this prompt (opinion, Element 3, and UI are the only consumers).

ELEMENT 3 — Opinion of the king (Citizen.opinionOfKing)
- Citizen gains opinionOfKing: number, integer, clamped [-100, 100], hydrate default 0 (every Citizen literal gains opinionOfKing: 0).
- In personality.ts add opinionBandAr(opinion): >= 40 'مُوالٍ' | >= 10 'راضٍ' | > -10 'محايد' | > -40 'ساخط' | else 'غاضب'; and computeOpinionDrift(citizen, thisMonthMemories) -> newOpinion implementing:
  Event sum from THIS month's memories only: job_gained +6 | job_lost -8 | married +4 | child_born +3 | got_housing +6 | death_in_family -6 | prayer_attended +1 (devout +2) | land_bought +5 | land_denied -5. Multiple memories stack. Clamp to [-100, 100].
  If the citizen gained NO memory this month: decay — opinion moves 10% toward 0 (round toward zero; never crosses zero).
- Wire: applied ONCE per citizen at the end of the monthly processor, after all memory-writing steps.
HARDENING 3:
- Math audit: only 'job_gained' -> exactly +6; at +95 gaining +6 -> clamps to 100; at 50 with no events -> 45; at -5 with no events -> -4 (toward zero, never past).
- Philosophical logic: demonstrate with a crafted pair that two citizens in the same kingdom in the same month move in opposite directions, each explained by his own memories.

ELEMENT 4 — Piety takes over prayer attendance (replaces the V5-2 interim rule)
- In the prayer attendee selection (selectPrayerAttendees in the gameState prayer path): eligibility UNCHANGED (awake adults 14+, phase working/evening, staffed mosque exists). Sort key becomes: (pietyRank desc, home-to-mosque Manhattan distance asc, citizen id asc) with devout = 2, balanced = 1, lax = 0. Capacity UNCHANGED (24 per staffed mosque). Buff, prayerLog, banner unchanged.
HARDENING 4:
- Selection proof: 30 eligible citizens, one staffed mosque (capacity 24): 10 devout far, 10 balanced mid, 10 lax adjacent -> all devout + all balanced + exactly 4 lax selected.
- Regression: no mosque -> nobody selected; buff stays resource-only; no offline prayer memories (Element 2's prayer_attended can only be written by the live path).

ELEMENT 5 — Truthful speech variety (peopleAgents text layer)
- For the three most common situations (going to work, working — ONLY where no per-theme line exists, going home): 3 Arabic variants each in the existing text tables, selected deterministically by hash(citizenId + gameDay): stable within a day, varies across days/citizens, and always describing the SAME true state and target. Per-theme WORKING lines from the earlier truth audit still govern — do not touch them.
HARDENING 5:
- Truth audit: sampled citizens show only lines from the variant set of their ACTUAL current situation, and the same citizen shows the same variant all day.

ELEMENT 6 — UX/UI: the citizen card becomes a person (game feel, not a dashboard)
- CitizenCard gains: a compact "الشخصية" block — the citizen's two most distinctive traits (non-balanced axes first; if all balanced show 'متوازن الطباع') as small parchment chips using TRAIT_LABELS_AR; a "آخر ذكرى" line = memoryTextAr of the most recent memory, or 'لا ذكريات مسجلة بعد'; a "رأيه في الملك" line = opinionBandAr + numeric value, colored by band (gold positive, neutral parchment, muted red negative).
- Citizen registry tab rows gain the opinion band label as a small suffix. No new overlays; nothing auto-opens.
HARDENING 6:
- Truth audit: a crafted citizen's card data shows exactly memoryTextAr of his last memory and his stored opinionOfKing.

ELEMENT 7 — Assembly
- Processor order unchanged; memories written inside their existing steps; opinion drift is the LAST citizen step before trims.
- Offline parity: offline months write memories and drift opinions through the same code paths; prayer_attended never appears from offline months.
- Save compatibility: old saves hydrate with memories [] and opinionOfKing 0 (traits already handled by Element 1).

ELEMENT 8 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Hardening 2 memory truth audit + cap proof. Hardening 3 opinion math + opposite-directions pair. Hardening 4 prayer selection proof. Hardening 5 speech truth audit.
3. Regressions: fresh-game satisfaction 85; citizens.length === population and sum(wealth) === citizenWealth after a 24-month run; totalWorldGold constant across that run; mortality/prayer/gold baselines unchanged; Element 1 trait determinism re-checked (same inputs -> same traits after this prompt's changes).
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
