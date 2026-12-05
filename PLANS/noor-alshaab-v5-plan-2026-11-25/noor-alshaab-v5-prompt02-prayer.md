# برومبت v5-2 من 20 — الصلاة (Prayer)
## فاضل بعد ده: 18 برومبت

برومبت 1 اكتمل واتحقق مني بالكامل (كوميتات `979e54f` + `53b2d75`): بوابات نظيفة، منطق 54/54، ساعة 29/29، جداول 22/22، وكل حزم v4 خضراء. البرومبت ده بيبني على الساعة الحية: مواقيت صلاة على ساعة اللعبة، وتنبيهات، ومواطنين بيروحوا المسجد فعلاً، وأثر كفاءة حقيقي.

**قرارات مقفولة (الفيتو مفتوح):**
1. المواقيت من **جدول قاهرة شهري تقريبي** مدمج كبيانات (12 شهر × الفجر/الظهر/العصر/العشاء)، و**المغرب = غروب شمس اللعبة 18:00 دائماً** عشان اللي بتشوفه عينك (الشمس بتغرب) يطابق اللي بيحصل (أذان المغرب). لو عاوز جدول قاهرة كامل بالمغرب المتغير، قولي وأعدّله.
2. في البرومبت ده **كل البالغين المستيقظين** بيروحوا يصلوا لو فيه مسجد شغال (لحد سعة المسجد) — تفاوت الرغبة في الصلاة حسب الطباع هييجي مع برومبت الشخصية (v5-5) ويستبدل القاعدة دي.
3. أثر الـ+28% بيطبق على **إنتاج الموارد فقط، مش الذهب** — عشان ما نصنعش ذهب من العدم قبل تدقيق الذهب (v5-3).

الصق البرومبت زي ما هو في نفس مشروع King-of-Light:

```text
NOOR AL-SHAAB — V5 PROMPT 2: PRAYER
(Cairo prayer times on the living clock, mosque flow, +28% efficiency buff.)

You are continuing the Noor Al-Shaab project. V5 Prompt 1 is built and externally verified: the living clock (src/game/clock.ts; 1 game day = 8 real hours; sunrise 06:00, sunset 18:00), sky cycle, street lamps, and daily schedules (src/game/schedules.ts — getCitizenShift/getSchedulePhase wired into peopleAgents). Type check 0 errors, build passes, all external suites green. Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block: five lenses — security, philosophical logic (fairness/coherence), mathematical logic, programming logic, exploit/vulnerability hunt — plus compatibility with existing systems. Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY in the named files. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- FROZEN: all existing rules/numbers/save key except what this prompt orders. New state fields get hydrate defaults.
- THE GOLDEN RULE: nothing happens without a cause; every number, text and behaviour traces to real game data.
- UX/UI RULE: a dedicated UX/UI element (E5) is included; the interface must feel like a game, never a SaaS dashboard; nothing auto-opens.

LOCKED DATA — Cairo prayer table (approximate, minutes of day; Maghrib is NOT in the table — it always fires at the game's sunset, 18:00 = minute 1080):
month:  [Fajr, Dhuhr, Asr, Isha]
Jan:    [320, 720, 915, 1130]
Feb:    [310, 725, 930, 1150]
Mar:    [285, 720, 935, 1170]
Apr:    [255, 715, 935, 1195]
May:    [230, 715, 940, 1220]
Jun:    [215, 720, 945, 1240]
Jul:    [225, 725, 950, 1240]
Aug:    [250, 725, 950, 1210]
Sep:    [275, 715, 940, 1175]
Oct:    [295, 710, 930, 1145]
Nov:    [310, 705, 915, 1125]
Dec:    [320, 715, 910, 1120]
The game calendar month for a day = floor((day - 1) / 30) % 12 (the game's own 30-day months). Prayer names in order: الفجر، الظهر، العصر، المغرب، العشاء.

ELEMENT 1 — Prayer engine core (new file src/game/prayer.ts)
- PRAYER_TIMES_CAIRO: the locked table above. getPrayerTimesForDay(state) -> [{ key: 'fajr'|'dhuhr'|'asr'|'maghrib'|'isha', nameAr, minute }] sorted ascending, Maghrib minute = CLOCK sunset (1080). Pure and deterministic.
- getNextPrayer(state) -> { nameAr, minute, minutesUntil } for the clock tooltip (wraps to tomorrow's Fajr after Isha).
- Absolute time: define totalGameMinutes(state) = floor(clock.totalGameSeconds / 60) and use it for all prayer bookkeeping (trigger-once guards, buff expiries).
- State additions (hydrate defaults): prayerLog: { day, key, attendance }[] (cap 35 entries), lastPrayerTriggerKey: string | null (e.g. "day:key"), prayerBonusPool: Record<cubeId, number> default {}.
HARDENING 1:
- Math: the five times are strictly increasing for every month (Fajr < Dhuhr < Asr < Maghrib=1080 < Isha — verify Dec: Isha 1120 > 1080 ✓; check all 12 rows in a test and report).
- Programming logic: getPrayerTimesForDay is pure — same state, same result, no Date.now(), no Math.random().
- Exploit hunt: a forged save with a prayerLog of 10,000 entries is trimmed to the cap on hydrate; prayerBonusPool values are clamped to [0, 1000] finite numbers on hydrate.

ELEMENT 2 — The prayer event and the mosque flow
- Trigger: inside the existing TICK path, after the clock advances — when the current (day, prayerKey) matches a prayer minute exactly at its crossing (previous totalGameMinutes < prayer absolute minute <= new totalGameMinutes) AND lastPrayerTriggerKey !== "day:key", fire the prayer event once and set the guard. Firing requires at least one STAFFED mosque (a mosque theme cube with staffed workers per the existing computeStaffing) — with no staffed mosque, the time still passes (the guard is set, no event, no attendance, no fake text).
- Attendees: citizens aged >= 14 whose schedule phase at the trigger minute is 'working' or 'evening', sorted by (manhattan distance from homeCube to the nearest staffed mosque cube, then citizen id), capped at total capacity = 24 × (number of staffed mosques). Each attendee is assigned his nearest staffed mosque.
- Flow (peopleAgents targeted wiring): attendee walks to his mosque's doorstep anchor via the existing street pathing (new routine leg TO_PRAYER), despawns at the door (existing door rule) for exactly 1 game-minute (PRAYING, invisible), respawns at the doorstep, walks back to where his current schedule phase says he belongs, and resumes. While travelling/praying he is not shown at his workplace (truth rule).
- On prayer completion (the despawn minute elapsing), the attendee receives the buff (Element 3). Attendance (the count who actually completed) is appended to prayerLog when the last attendee finishes or 5 game-minutes after the trigger, whichever first — count completions, not departures.
HARDENING 2:
- Truth audit: at a Dhuhr trigger in a kingdom with a staffed mosque and 5 working adults: all 5 leave their workplaces, arrive at the mosque doorstep (never inside the footprint), vanish for 1 game-minute, reappear, and return; a sleeping citizen and a child never move; with capacity 24 and 30 eligible adults, exactly 24 attend and the 6 farthest stay.
- Philosophical logic: prayer is an interruption with a cost (work pauses) and a benefit (Element 3) — if citizens teleport or the mosque fills beyond capacity, the element fails.
- Exploit hunt: the trigger fires once per prayer per day even if the game is saved/loaded around the prayer minute (the guard persists in the save); a prayer whose minute falls inside an offline absence NEVER fires retroactively and grants no buffs.
- Compatibility: attendees return to the phase the schedule engine dictates at their return minute — schedule and prayer never fight over the agent (prayer leg takes precedence while active, then hands control back).

ELEMENT 3 — The +28% efficiency buff
- Citizen record gains prayerBuffUntil: number (absolute totalGameMinutes; hydrate default 0). On prayer completion: prayerBuffUntil = max(current, completionMinute + 60). Buffs never stack beyond one window.
- Production application: find the existing point where a building's production cycle output is added to the kingdom's resources. For RESOURCE outputs only (never gold outputs — shop/hotel goldPerCycle and any other gold are excluded): compute buffedRatio = (staffed citizens of that cube with prayerBuffUntil > now) / (staffed citizens of that cube), where "staffed citizens of that cube" = registry citizens with jobCubeId === cube.id who hold staffing slots per the existing staffing computation. bonus = output × 0.28 × buffedRatio; add bonus to prayerBonusPool[cubeId]; whenever the pool reaches >= 1, emit floor(pool) extra units of the same resource with that cycle and subtract the emitted amount from the pool.
- If a building has zero staffed citizens, no bonus accrues (no workers, nobody to be blessed).
HARDENING 3:
- Math proof (scripted scenario in the self-review): a staffed sea with all fishers buffed, run 200 cycles of 2 fish: total fish = 400 + emitted bonus, and emitted bonus / 400 must be within 0.25..0.31 (the pool makes it converge to 28%); with no buffs, output is exactly 400 and the pool stays 0; gold cycles produce exactly their normal gold with any buff state.
- Exploit hunt: the buff cannot be farmed by saving/loading (expiry is absolute game time); it cannot apply twice to the same cycle; pool values never go negative or NaN when outputs are 0.
- Philosophical logic: the cost/benefit is honest — the kingdom loses the prayer minutes of work presence and gains a bounded, expiring efficiency window; the buff must visibly expire (after 60 game-minutes the uplift stops exactly).

ELEMENT 4 — Notification and sound
- At each prayer trigger (staffed mosque or not — the TIME has come either way; attendance is separate): show the prayer banner (UX in E5) and play ONE soft bell chime through the game's existing synthesized-audio utility, respecting the existing mute toggle (muted = silent, banner still shows). If no audio utility exists, locate the existing sound code from the objectives system and reuse it; do not add a new audio stack.
- The banner text is exactly: "حان الآن وقت صلاة {name}" and, only when a staffed mosque exists and attendance was selected, a second line "توجّه {n} من المواطنين إلى المسجد". When no staffed mosque exists, no second line (never invent attendance).
HARDENING 4:
- Truth: the banner's n equals the selected attendee count from Element 2 for that trigger, and the banner fires only at trigger minutes (not on load, not on repeat ticks).
- UX logic: banners never stack — a new prayer banner replaces a still-visible one; the bell never plays when the tab's audio is muted or before the user's first interaction unlocked audio (follow the existing audio code's own rules).

ELEMENT 5 — UX/UI: prayer in the kingdom's face
- Clock tooltip (existing TopBar clock readout): extend the tooltip with the next prayer: "الصلاة القادمة: {name} {HH:MM}" from getNextPrayer. The readout itself does not grow.
- Palace panel: add a compact read-only block "مواقيت الصلاة اليوم" listing today's five prayers with their times (from getPrayerTimesForDay), the next one highlighted in gold. Display only.
- Mosque Inspector card: show today's prayer times (same source) and "آخر صلاة: {name} — حضر {attendance}" from prayerLog (only if an entry exists; otherwise "لا صلوات مسجلة بعد"). All numbers come from prayerLog — never computed decoratively.
- Banner design: a slim parchment strip sliding down under the TopBar, gold border, bell glyph as inline SVG (no emoji), auto-dismiss after 6 real seconds, never blocks clicks (pointer-events none except a small close affordance is NOT needed — it must not capture input at all).
HARDENING 5:
- Truth: palace list, mosque card and tooltip all read the same getPrayerTimesForDay/getNextPrayer/prayerLog sources — set the clock to 11:59 and confirm the tooltip says الظهر with the table's minute for the current game month.
- UX logic: at mobile widths the banner truncates gracefully and the palace block stays inside the existing panel scroll; nothing auto-opens.

ELEMENT 6 — Assembly
- Processor order: clock advance -> prayer trigger check -> existing day/month processing unchanged. Prayer state hydrates with defaults on old saves (prayerLog [], guard null, pool {}, citizen prayerBuffUntil 0).
- Away Report: no prayer claims for offline time (attendance is a live event only). Do not add prayer lines to the away report.
- Confirm the citizen card's "جدوله اليوم" line (from Prompt 1) stays truthful during a prayer leg: while an agent is in TO_PRAYER/PRAYING/returning, his card line must reflect the prayer ("في طريقه إلى المسجد للصلاة" / "يصلّي في المسجد" / "عائد من الصلاة") — wire the card to the agent's actual routine state as it already does for other legs.
HARDENING 6:
- Integration: grep-prove there is exactly one prayer trigger site and one buff application site; schedules, payroll, staffing and the bourse are untouched.

ELEMENT 7 — Self-review and tests (do not skip)
Re-read this prompt element by element, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Table sanity: all 12 months strictly increasing with Maghrib at 1080; getNextPrayer wraps after Isha to tomorrow's Fajr.
3. Trigger: fires exactly once per prayer per day across save/load at the boundary minute; never fires offline.
4. Flow audit from Hardening 2 (5 adults, capacity overflow at 24, child/sleeper immobile).
5. Buff math from Hardening 3 (200-cycle sea scenario within 25-31% uplift; zero-buff exactness; gold exclusion; expiry at exactly +60 game-minutes).
6. Regressions: fresh-game satisfaction 85; staffing/payroll/production baselines unchanged; clock and schedule suites' behaviour unchanged; local mode and multiplayer untouched.
Report per element: built / hardening findings / fixes / test results. If a test fails, say so plainly and fix it if inside this prompt's scope. STOP after the report.
```
