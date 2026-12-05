# برومبت v5-2 — الجزء A: محرك الصلاة والأثر (نصف البرومبت الأول)
## برومبت 2 من 20 — الجزء A من 2

الجلسة اللي فاتت ماتت قبل ما تدفع أي كوميت — المشروع على GitHub نضيف ومتحقق عند `53b2d75` ومفيش حاجة اتكسرت. قسّمت برومبت 2 لنصفين أصغر عشان نقلل فرصة الموت في النص: الجزء A ده هو المحرك (مواقيت + حدث الصلاة + أثر الكفاءة)، والجزء B (هيتبعت بعد ما A يتبنى ويتحقق) هو التنبيهات والواجهة والتجميع.

**قرارات مقفولة (نفس برومبت 2 الأصلي):**
1. المواقيت من جدول قاهرة شهري تقريبي مدمج، والمغرب = غروب شمس اللعبة 18:00 دائماً.
2. كل البالغين المستيقظين بيصلوا لو فيه مسجد شغال (لحد السعة) — تفاوت الرغبة حسب الطباع جاي في v5-5.
3. أثر +28% على إنتاج الموارد فقط، مش الذهب.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — V5 PROMPT 2, PART A: PRAYER ENGINE + BUFF
(Prayer times, mosque flow, +28% efficiency. UI and notifications come in Part B — do NOT build them here.)

You are continuing the Noor Al-Shaab project. V5 Prompt 1 is built and externally verified (living clock in src/game/clock.ts, schedules in src/game/schedules.ts wired into peopleAgents, sky cycle, street lamps). Type check 0 errors, build passes, all external suites green. Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems.
- Then the SELF-REVIEW element, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- FROZEN: all existing rules/numbers/save key except what this prompt orders. New state fields get hydrate defaults.
- THE GOLDEN RULE: nothing happens without a cause; every number, text and behaviour traces to real game data.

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
Game calendar month for a day = floor((day - 1) / 30) % 12. Prayer names in order: الفجر، الظهر، العصر، المغرب، العشاء.

ELEMENT 1 — Prayer engine core (new file src/game/prayer.ts)
- PRAYER_TIMES_CAIRO: the locked table. getPrayerTimesForDay(state) -> [{ key, nameAr, minute }] sorted ascending, Maghrib minute = 1080. Pure and deterministic.
- getNextPrayer(state) -> { nameAr, minute, minutesUntil } (wraps to tomorrow's Fajr after Isha).
- totalGameMinutes(state) = floor(clock.totalGameSeconds / 60) — the absolute time base for all prayer bookkeeping.
- State additions (hydrate defaults): prayerLog: { day, key, attendance }[] (cap 35), lastPrayerTriggerKey: string | null, prayerBonusPool: Record<cubeId, number> default {}. Citizen record gains prayerBuffUntil: number (absolute totalGameMinutes, default 0).
HARDENING 1:
- Math: the five times are strictly increasing for all 12 months (Fajr < Dhuhr < Asr < 1080 < Isha) — test all rows and report.
- Programming logic: the helpers are pure — no Date.now(), no Math.random().
- Exploit hunt: hydrate trims a forged prayerLog to the cap and clamps prayerBonusPool values to finite [0, 1000].

ELEMENT 2 — The prayer event and the mosque flow
- Trigger: inside the existing TICK path after the clock advances — when (day, prayerKey)'s absolute minute is crossed (previous totalGameMinutes < prayer minute <= new) AND lastPrayerTriggerKey !== "day:key", fire once and set the guard. Firing requires at least one STAFFED mosque (mosque cube with staffed workers per the existing computeStaffing); with none, the guard is still set and nothing else happens (no event, no attendance, no fake text).
- Attendees: citizens aged >= 14 whose schedule phase at the trigger minute is 'working' or 'evening', sorted by (manhattan distance from homeCube to nearest staffed mosque, then citizen id), capped at 24 × (number of staffed mosques); each assigned his nearest staffed mosque.
- Flow (peopleAgents targeted wiring): attendee walks to his mosque's doorstep anchor via existing street pathing (new leg TO_PRAYER), despawns at the door (existing door rule) for exactly 1 game-minute (PRAYING, invisible), respawns at the doorstep, walks back to where his current schedule phase dictates, resumes. While travelling/praying he is not shown at his workplace.
- On completion (despawn minute elapsed), the attendee receives the buff (Element 3). Attendance = completions (not departures), appended to prayerLog when the last attendee finishes or 5 game-minutes after the trigger, whichever first.
HARDENING 2:
- Truth audit: at a Dhuhr trigger with a staffed mosque and 5 working adults — all 5 leave work, reach the doorstep (never inside the footprint), vanish exactly 1 game-minute, return; a sleeping citizen and a child never move; capacity 24 with 30 eligible -> exactly 24 attend, the 6 farthest stay.
- Exploit hunt: the trigger fires once per prayer per day even across save/load at the boundary minute; a prayer minute inside an offline absence NEVER fires retroactively and grants no buffs.
- Compatibility: after the prayer leg, control returns to the schedule engine's phase for that minute — prayer and schedules never fight over the agent.

ELEMENT 3 — The +28% efficiency buff
- On completion: citizen.prayerBuffUntil = max(current, completionMinute + 60). Never stacks beyond one window.
- Production application: find the existing point where a building's cycle output is added to kingdom resources. For RESOURCE outputs only (never gold — shop/hotel goldPerCycle excluded): buffedRatio = (staffed citizens of that cube with prayerBuffUntil > now) / (staffed citizens of that cube), staffed = registry citizens with jobCubeId === cube.id holding slots per the existing staffing computation. bonus = output × 0.28 × buffedRatio; add to prayerBonusPool[cubeId]; when the pool >= 1, emit floor(pool) extra units of the same resource with that cycle and subtract. A building with zero staffed citizens accrues no bonus.
HARDENING 3:
- Math proof (scripted, in the self-review): a staffed sea with all fishers buffed over 200 cycles of 2 fish — total = 400 + bonus with bonus/400 within 0.25..0.31; with no buffs output is exactly 400 and the pool stays 0; gold cycles are exactly normal under any buff state; the uplift stops at exactly +60 game-minutes.
- Exploit hunt: no save/load farming (expiry is absolute game time); no double application per cycle; pool never negative/NaN at 0 output.

ELEMENT 4 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Table sanity for all 12 months; getNextPrayer wraps after Isha.
3. Trigger-once across save/load; no offline firing.
4. The Hardening 2 flow audit and the Hardening 3 buff math, executed and reported with real numbers.
5. Regressions: fresh-game satisfaction 85; staffing/payroll/production baselines unchanged; clock/schedule behaviour unchanged; local mode and multiplayer untouched.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report. (Part B — banner, sound, palace/mosque UI, assembly — comes as a separate prompt after this part is verified.)
```
