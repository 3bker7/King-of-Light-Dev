# برومبت v5-1 — الجزء الثاني (تكملة): الجداول وواجهة الساعة
## برومبت 1 من 20 — فاضل 19 بعد اكتماله

الجلسة اللي فاتت ماتت عند الليميت بعد ما بنت الأساس. أنا فحصت اللي اتبنى بنفسي على الكوميت `979e54f`:

- ✅ **E1 قلب الساعة**: اتحقق بالكامل — الثوابت بالظبط (اليوم 28,800 ثانية حقيقية، 3 ثواني لعب لكل Tick)، التقدم مربوط بالـTICK، عبور منتصف الليل بيولّع تغيير اليوم مرة واحدة بس، والأوفلاين بالمعدل الجديد (8 ساعات = يوم، والسقف 90 يوم). حزمة فحصي للساعة: **29/29**.
- ✅ **E2 الشمس والقمر والنجوم** (skyCycle.ts) و **E3 أعمدة الإنارة** (streetLamps.ts — المملكة الجديدة فيها عمودين بالظبط، وحد الإضاءات 8): اتبنوا، والرياضيات اتفحصت.
- ❌ **اللي ناقص وموضوع البرومبت ده بس**: E4 جداول المواطنين اليومية، E5 واجهة الساعة وسطر الجدول في بطاقة المواطن، E6 سطرا التجميع (تقرير الغياب + القصر)، E7 المراجعة الذاتية.

ممنوع لمس clock.ts وskyCycle.ts وstreetLamps.ts إلا استيراد قراءة فقط لو احتجته. الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 1, PART 2 (COMPLETION): DAILY SCHEDULES + CLOCK UI

You are continuing the Noor Al-Shaab project. Prompt 1 Part 1 is BUILT AND EXTERNALLY VERIFIED (commit 979e54f): the living clock (src/game/clock.ts — 1 game day = 28,800 real seconds, +3 game-seconds per tick, offline cap 90 game days), the sun/moon/star sky cycle (src/world3d/skyCycle.ts), and street lamps (src/world3d/streetLamps.ts, every-4th-owned-land rule, max 8 PointLights). Type check is 0 errors, the build passes, and all external logic suites pass (54/54 core logic, 29/29 clock checks). DO NOT modify clock.ts, skyCycle.ts or streetLamps.ts except read-only imports. DO NOT redo any Part 1 element.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility with existing systems). Fix findings before moving on. You have explicit freedom to fix problems you discover.
- Then ASSEMBLY, then SELF-REVIEW, then STOP and report element by element.
- SURGICAL EDITS ONLY in the named files. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- THE GOLDEN RULE: nothing happens without a cause; every text and behaviour must trace to real game data.
- UX/UI RULE: the interface must feel like a game, never a SaaS dashboard; compact, in-world, nothing auto-opens.

ELEMENT S1 — Daily schedules (the missing E4)
- New pure module src/game/schedules.ts:
  - Shift templates (LOCKED): DAY 08:00-18:00 for most jobs; EARLY 06:00-16:00 for bakery, farm, wheat_farm, orchard, sea, grand_market, shop; NIGHT 18:00-06:00 ONLY for a citizen whose actual job is a police post if such a staffing slot exists in the current build, otherwise the template stays unused; SCHOOL 08:00-14:00 for citizens aged 6-13 when a staffed school exists.
  - getCitizenShift(citizen, state) -> { template, startMinute, endMinute } | null, derived ONLY from the citizen's real registry job (jobCubeId/jobThemeId) or student status, plus a deterministic jitter of -30..+30 minutes hashed from the citizen id (stable per citizen forever; clamp so DAY/EARLY shifts never cross midnight). Unemployed adults and children under 6 get null (home-based day).
  - getSchedulePhase(citizen, state) -> 'home_morning' | 'commute' | 'working' | 'evening' | 'sleep' computed from minuteOfDayOf(state) and the shift: before start minus travel -> home_morning; the 30 minutes before start -> commute; inside shift -> working; after end until 22:00 -> evening; 22:00-05:00 -> sleep for anyone without a NIGHT shift.
- Wire phases into the EXISTING peopleAgents routine (targeted edits only): during 'working' the agent is at his real workplace anchor as today; 'commute' -> TO_WORK as today; 'home_morning' and 'evening' -> the existing at-home / break behaviour as today; 'sleep' -> AT_HOME with the existing door despawn (invisible, resting at home). The schedule changes WHEN citizens move, never WHETHER they have a job: staffing, payroll and production are untouched.
HARDENING S1:
- Truth audit (standing rule): sample a baker (EARLY) at 05:30 = home, 07:00 = working, 23:00 = sleep; a DAY worker at 07:00 = home_morning/commute, 12:00 = working, 23:30 = sleep; a child = never 'working'; an unemployed citizen = never at a workplace. Any mismatch fails the element.
- Philosophical logic: at 03:00 the streets must be empty of non-night citizens; at 08:30 the kingdom must be visibly at work. If agents wander at night, the wiring is wrong — fix it.
- Exploit hunt: phases derive only from registry job fields — a forged citizen with jobCubeId null can never enter 'working'; jitter is a pure hash (no Math.random per tick, no drift between days).
- Compatibility: peopleAgents' existing destination texts stay truthful under the new phases (the text must describe the phase the body is actually in).

ELEMENT S2 — UX/UI: the clock face (the missing E5)
- TopBar: add a compact clock readout beside the existing day counter: "اليوم {day} — {HH:MM}" using formatClock(minuteOfDayOf(state)), plus a small inline-SVG sun/moon glyph driven by isNightMinute (no emoji). Single source of truth: it reads state.clock only — the same secondsOfDay that drives the sky and lamps. Tooltip on hover/tap: "اليوم في المملكة = 8 ساعات حقيقية". At small widths it shrinks to the time only; it never overlaps existing items; nothing auto-opens.
- Citizen card (the existing citizen inspector): add ONE line "جدوله اليوم" computed at render time from getCitizenShift + getSchedulePhase: e.g. "يعمل في المخبز 06:00–16:00 — الآن في عمله" / "في بيته — يبدأ عمله 08:00" / "نائم في بيته" / "طفل — في المدرسة 08:00–14:00" / "بلا عمل حالياً". The workplace name comes from his real jobThemeId. It must be impossible for this line to contradict S1's audit.
HARDENING S2:
- Truth: set the clock to 19:00 in a test state and confirm readout, glyph, sky, lamps and citizen phases all agree.
- UX logic: the readout uses the existing HUD typography/palette (Cairo, parchment/teal/gold); no new panels or dashboard cards are introduced.

ELEMENT S3 — Assembly lines (the missing E6)
- AwayReport: add ONE line reporting the absence in game days under the new clock, using awayReport.daysElapsed (e.g. "غبتَ {n} من أيام المملكة"), and when the 90-day cap applied (daysElapsed === 90 and the real absence was longer) an honest cap line: "مرّ وقت أطول، لكن المملكة انتظرتك 90 يوماً كحد أقصى". No other away-report changes.
- Palace panel kingdom section: add ONE read-only line: current game time + "الشروق 06:00 — الغروب 18:00". Display only, no controls.
HARDENING S3:
- Honesty: the cap line appears ONLY when the cap actually truncated the absence (compute from the real elapsed time, not just daysElapsed === 90 — a genuine exactly-90-day absence must not claim truncation).
- Compatibility: offline behaviour itself is unchanged (Part 1 verified); this element only adds display lines.

ELEMENT S4 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Schedule truth audit from Hardening S1, executed as a headless check or a scripted state walk: baker / day worker / child / unemployed at 05:30, 07:00, 12:00, 23:00 — phases and card lines agree with bodies.
3. Jitter determinism: same citizen id -> same shift on repeated calls and across days.
4. Regressions: staffing, payroll, production, satisfaction (fresh = 85) and the clock behaviour from Part 1 are unchanged; local mode and multiplayer code untouched.
Report per element: built / hardening findings / fixes / test results. If a test fails, say so plainly and fix it if it is inside this prompt's scope. STOP after the report.
```
