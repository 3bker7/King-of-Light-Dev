# برومبت v5-5 — الشخصية والذاكرة والرأي (المواطن يبقى شخص)
## برومبت 5 من 20 — يُلصق في نفس مشروع King-of-Light

لحد دلوقتي مواطنوك عندهم قدرات (attrs) بس ملهمش شخصية: لا سمات، لا ذاكرة، لا رأي فيك. البرومبت ده بيحوّل كل مواطن لشخص: خمس سمات ثابتة مولّدة بحتمية (ما تتغيرش مع الحفظ والتحميل)، وذاكرة شخصية بتتسجل بس عند أحداث حقيقية حصلت له هو، ورأي في الملك بيتحرك بسبب ذكرياته هو. وسمة التقوى بتحل محل قاعدة حضور الصلاة المؤقتة من برومبت 2 زي ما اتفقنا: المتدينين أولى بمكان المسجد.

**قرارات مقفولة (قابلة للفيتو منك):**
1. السمات الخمس: الكرم (كريم/متوازن/بخيل)، الاجتماعية (اجتماعي/متوازن/انعزالي)، الطموح (طموح/متوازن/قنوع)، الأمانة (صادق/متوازن/ماكر)، التقوى (متدين/متوازن/متهاون). التوليد حتمي من (رقم المواطن + شهر ميلاده) — نفس المواطن نفس الشخصية في كل تحميل، والأطفال يرثون كل سمة من أحد الأبوين.
2. الذاكرة بتتسجل بس من أحداث لكل مواطن بعينه (وظيفة، جواز، مولود، سكن، صلاة، وفاة في العيلة، أرض) — لا ذكريات جماعية مفبركة. آخر 12 ذكرى لكل مواطن.
3. تأثيرات السمات الميكانيكية العميقة (الكرم في الصرف، الطموح في الأرض والشغل) متأجلة لبرومبتات 6 و9 و15 زي الخطة — البرومبت ده بيزرع السمات وبيوصل التقوى بالصلاة والذاكرة بالرأي والكلام. الصدق في النطاق أهم من تضخيمه.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 5: PERSONALITY, MEMORY & OPINION
(Every citizen becomes a person: stable traits, a memory of what really happened to them, and an opinion of the king that their own life explains.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1–4 are built and externally verified (living clock; prayer with resource-only +28% buff; gold audit — transferGold is the only gold mover, totalWorldGold conserved; mortality with cause-only deaths and the eternal record). Type check 0 errors, build passes, all external suites green (logic 54, clock 29, schedules 22, bank 40, advisor 34, provinces 29, world 14+24, gold 28, mortality 39). Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME.
- FROZEN: the mortality table and processDeaths behavior; the gold choke point (this prompt moves NO gold); prayer buff math, mosque capacity (24 per staffed mosque) and prayer eligibility (awake adults 14+, phase working/evening); the clock; the attrs generation formula (traits are a SEPARATE system — do not touch attrs); labor matching scores; spending amounts.
- THE GOLDEN RULE: nothing happens without a cause. A memory of an event that did not happen to THIS citizen is a bug. An opinion change without a memory or a stated drift rule behind it is a bug.

ELEMENT 1 — Traits (src/game/personality.ts)
- CitizenTraits { generosity: 'generous' | 'balanced' | 'stingy', sociability: 'social' | 'balanced' | 'loner', ambition: 'ambitious' | 'balanced' | 'content', honesty: 'honest' | 'balanced' | 'sly', piety: 'devout' | 'balanced' | 'lax' }.
- Citizen gains traits: CitizenTraits (hydrate: generated deterministically — see below — never undefined after hydrate).
- generateTraits(citizenId, birthMonth): fully deterministic hash-based pick per axis (use a small integer hash of (citizenId * 31 + birthMonth * 7 + axisIndex); map hash % 4 -> 0 = positive pole, 1|2 = balanced, 3 = negative pole, so balanced is the most common). Same inputs -> same traits, forever, on every machine.
- inheritTraits(childId, birthMonth, mother, father): per axis, a deterministic coin (hash of childId + axisIndex) picks which parent's value the child takes; if only one parent is known, take theirs; if neither, generateTraits.
- Wire generation: (a) new citizens in citizens.ts creation paths (initial, arrivals) call generateTraits; (b) births call inheritTraits with both parents when known; (c) hydrate: any citizen missing traits gets generateTraits(id, birthMonth) — old saves gain personalities silently and stably.
- Arabic labels per axis value in personality.ts (TRAIT_LABELS_AR) for UI use.
HARDENING 1:
- Determinism proof: generateTraits over 500 (id, birthMonth) pairs called twice gives identical results; distribution sanity: balanced is the plurality on every axis (report the real percentages).
- Hydrate stability: a saved citizen's traits after a save/load roundtrip are byte-identical to before.

ELEMENT 2 — Citizen memory (stored on the citizen)
- CitizenMemory { month, kind, cubeId: number | null, amount: number | null } with kind in: 'job_gained' | 'job_lost' | 'married' | 'child_born' | 'got_housing' | 'prayer_attended' | 'death_in_family' | 'land_bought' | 'land_denied'. No free-text field — display text is generated from kind + fields at render time (memoryTextAr(memory) in personality.ts), so a memory can never claim words its data does not support.
- Citizen gains memories: CitizenMemory[] (hydrate default []), capped at the LAST 12 (oldest dropped on append).
- addCitizenMemory(citizen, memory) -> Citizen (pure, returns a new citizen object with the capped list appended).
- Wiring — write memories ONLY where the event is already known per-citizen:
  * Labor matching (monthlyProcessor/citizens matching step): a citizen whose jobCubeId changes from null to a job gains 'job_gained' (cubeId = the job cube); a citizen who HAD a job and ends the matching with none gains 'job_lost'. (Being replaced by a higher scorer is a job loss — record it honestly.)
  * Marriage step: both spouses gain 'married'.
  * Births: both parents gain 'child_born'.
  * Housing grants: the granted citizen gains 'got_housing'.
  * Prayer (gameState prayer completion path — where prayerLog/attendance is recorded): each attendee gains 'prayer_attended' (cubeId = mosque cube). This fires at most once per prayer per citizen by construction.
  * Deaths (processDeaths result in the processor): the bereaved spouse and the deceased's living children gain 'death_in_family' (cubeId null).
  * Land requests (Prompt 4 system): approval -> buyer gains 'land_bought' (amount = price); denial -> 'land_denied'.
- No other memory writes exist. In particular: NO memory for aggregate events (a kingdom-wide food shortage is not a personal memory unless a per-citizen hook above recorded it).
HARDENING 2:
- Truth audit: drive a crafted state through one monthly processor run with a known job gain, a marriage and a death; assert each memory landed on exactly the citizens involved and on nobody else, with the right kind/cubeId.
- Cap proof: appending 20 memories leaves exactly 12, the newest ones.
- Exploit hunt: memories are data-only — no code path may read memories to change gold, prices or staffing in this prompt (opinion, Element 3, is the only consumer besides UI).

ELEMENT 3 — Opinion of the king (Citizen.opinionOfKing)
- Citizen gains opinionOfKing: number, integer, clamped [-100, 100], hydrate default 0.
- Monthly drift, applied ONCE per citizen at the end of the monthly processor (after all memory-writing steps), computed ONLY from that citizen's memories written THIS month plus decay:
  job_gained +6 | job_lost -8 | married +4 | child_born +3 | got_housing +6 | death_in_family -6 | prayer_attended: +1 (devout citizens +2) | land_bought +5 | land_denied -5.
  Multiple memories stack. Then decay: opinion moves 10% toward 0 (round toward zero) applied AFTER the event sum, only in months where the citizen gained NO memory this month.
- opinionBandAr(opinion): >= 40 'مُوالٍ' | >= 10 'راضٍ' | > -10 'محايد' | > -40 'ساخط' | else 'غاضب'.
HARDENING 3:
- Math audit: a crafted citizen gaining only 'job_gained' moves exactly +6 (before any clamp); a citizen at +95 gaining +6 clamps to 100; a citizen at 50 with no events decays to 45; a citizen at -5 with no events decays to -4 (toward zero, never past it).
- Philosophical logic: opinion is per-citizen and explained by HIS memories — two citizens in the same kingdom in the same month can legitimately move in opposite directions; the self-review must demonstrate exactly that with a crafted pair.

ELEMENT 4 — Piety takes over prayer attendance (replaces the V5-2 interim rule)
- In the prayer attendee selection (gameState prayer path / selectPrayerAttendees): eligibility is UNCHANGED (awake adults 14+, phase working/evening, staffed mosque exists). The sort key changes to: (pietyRank desc, home-to-mosque Manhattan distance asc, citizen id asc) where devout = 2, balanced = 1, lax = 0. Capacity is UNCHANGED (24 per staffed mosque). Buff, logging and banner behavior unchanged.
- The mosque Inspector card gains one honest line: last prayer's attendance broken down by piety is NOT tracked — instead the card's existing attendance line stays as-is. (Do not invent statistics that are not recorded.)
HARDENING 4:
- Selection proof: craft 30 eligible citizens for one staffed mosque (capacity 24): 10 devout far away, 10 balanced mid-distance, 10 lax adjacent. Assert all 10 devout and all 10 balanced are selected, plus exactly 4 lax — and that with capacity removed the order is devout first.
- Regression: prayer suites' baselines (buff resource-only, no offline events) unchanged; a kingdom with no mosque still selects nobody.

ELEMENT 5 — Truthful speech variety (peopleAgents text layer)
- The existing destination/status texts stay the single source of truth about WHAT the citizen is doing. Add VARIETY without changing meaning: for the three most common situations (going to work, working at the workplace, going home), provide 3 Arabic variants each in the existing text tables, selected deterministically by hash(citizenId + gameDay) so a citizen's phrasing is stable within a day and varies across days and citizens. The variant must describe the same state and the same target theme (per-theme lines from the earlier truth audit still govern the WORKING text — variants apply to the commute/home lines and to the generic working line ONLY where no per-theme line exists).
- CitizenCard: the existing "جدوله اليوم" line stays; nothing in the card may contradict the agent's actual current leg (existing truth rules).
HARDENING 5:
- Truth audit: for a sample of citizens across situations, assert the displayed line belongs to the variant set of the citizen's ACTUAL current situation (never a work line while heading home, etc.), and that the same citizen shows the same variant all day.

ELEMENT 6 — UX/UI: the citizen card becomes a person (game feel, not a dashboard)
- CitizenCard gains a compact "الشخصية" block: the citizen's two most distinctive traits (the non-balanced axes, strongest poles first; if all balanced, show 'متوازن الطباع'), rendered as small parchment chips with TRAIT_LABELS_AR.
- Below it, "آخر ذكرى": memoryTextAr of the citizen's most recent memory (e.g. 'حصل على وظيفة هذا الشهر', 'فقد قريباً له'), or 'لا ذكريات مسجلة بعد' when empty.
- Below it, "رأيه في الملك": opinionBandAr label + the numeric value, colored by band (gold for positive, parchment-neutral, muted red for negative).
- The citizen registry tab rows gain the opinion band label as a small suffix. No new overlays, nothing auto-opens, no layout changes elsewhere.
HARDENING 6:
- Truth audit: the card's memory line for a crafted citizen with a known last memory renders exactly memoryTextAr of that memory; the opinion shown equals the stored opinionOfKing.

ELEMENT 7 — Assembly
- Monthly processor: memories are written inside their existing steps (Element 2 wiring); the opinion drift (Element 3) runs as the LAST citizen step before trims; deaths' 'death_in_family' memories are written from the processDeaths result in the same step order as today (deaths still run right after aging).
- Offline parity: offline months write memories and drift opinions through the same code paths (no separate offline logic); prayer_attended memories never appear from offline months (prayer is live-only — the memory inherits that truth).
- Save compatibility: old saves hydrate with traits generated, memories [], opinionOfKing 0.

ELEMENT 8 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Hardening 1 determinism + distribution numbers; hydrate roundtrip trait stability.
3. Hardening 2 memory truth audit + cap proof.
4. Hardening 3 opinion math audits + the opposite-directions pair demonstration.
5. Hardening 4 prayer selection proof + no-mosque regression.
6. Hardening 5 speech truth audit.
7. Regressions: fresh-game satisfaction 85; citizens.length === population and sum(wealth) === citizenWealth after a 24-month run; totalWorldGold constant across that run; mortality/prayer/gold baselines unchanged.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
