# برومبت v5-1 من 20 — الساعة الحية (The Living Clock)
## فاضل بعد ده: 19 برومبت

ده أول برومبت في خطة v5 (خطتك المحفوظة حرفياً). بيأسس خريطة الوقت الجديدة اللي كل اللي جاي هيتبني عليها: جداول المواطنين، الصلاة (v5-2)، والإنتاج لاحقاً.

**قرارات مقفولة (منك أو مني — الفيتو مفتوح لأي واحدة):**
1. **قرارك (2026-11-25): اليوم داخل اللعبة = 8 ساعات حقيقية.** إذن ساعة اللعبة = 20 دقيقة حقيقية، ودقيقة اللعبة = 20 ثانية، والشهر (30 يوم) = 10 أيام حقيقية. المرتبات والمعالجة الشهرية بيفضلوا مربوطين بعدّ الأيام زي ما هم.
2. دورات الإنتاج الحالية (بالثواني الحقيقية) **مش هتتغير في البرومبت ده** — الساعة طبقة وقت وجدولة وإضاءة؛ إعادة ضبط الإنتاج على زمن اللعبة هتيجي مع برومبت السلاسل (v5-7).
3. سقف الأوفلاين بيبقى **90 يوم لعبة (3 شهور)** — نفس قاعدة «3 معالجات شهرية كحد أقصى» الحالية، معاد صياغتها بوحدة الأيام.

الصق البرومبت زي ما هو في نفس مشروع King-of-Light. لو الجلسة ماتت في النص، قولي آخر عنصر خلص وأنا أكتب تكملة صغيرة.

```text
NOOR AL-SHAAB — V5 PROMPT 1: THE LIVING CLOCK
(New game clock: 1 game day = 8 real hours. Day/night cycle, street lamps, daily schedules.)

You are continuing the Noor Al-Shaab project (React + TypeScript + Three.js). Prompts 1-8 of the previous plan are built and verified: citizens registry with offices, payroll/taxes/advisor/decrees, private sector, Islamic bank + People's Bank, provinces + arrival camp, and a Firebase multiplayer layer (local mode when unconfigured). Type check is 0 errors and the build passes. Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block: test that element through five lenses — security, philosophical logic (fairness/coherence), mathematical logic, programming logic, and an exploit/vulnerability hunt — plus a compatibility check against the existing systems. Fix what you find BEFORE moving to the next element. You have explicit freedom to fix problems you discover and to raise quality.
- Then do the ASSEMBLY element, then the SELF-REVIEW element, and STOP. Report element by element: what was built, what hardening found and fixed, and honest test results.
- SURGICAL EDITS ONLY: targeted changes in the named files. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report instead of improvising around it.
- FROZEN: all existing game rules, numbers, file names and the save key, EXCEPT the specific changes this prompt orders. New state fields get hydrate defaults so old saves keep loading.
- THE GOLDEN RULE of this whole plan: nothing happens without a cause. Every number, text and behaviour you add must trace to real game data. If a line of text cannot be backed by data, do not write it.
- UX/UI RULE: this prompt includes a dedicated UX/UI element (E5). The interface must feel like a game, never a SaaS dashboard: compact, in-world, collapsible, and the 3D scene stays the hero.

LOCKED CLOCK SPEC (do not improvise different numbers):
- 1 game day = 8 real hours = 28,800 real seconds. 1 game hour = 1,200 real seconds. 1 game minute = 20 real seconds.
- The engine tick is 1 real second, so each tick advances the game clock by exactly 3 game-seconds.
- GameState gains clock: { secondsOfDay: number (0..86399), totalGameSeconds: number }. minuteOfDay = floor(secondsOfDay / 60). The existing day counter stays the source of "which day"; the clock wraps INTO the existing day-rollover: when secondsOfDay wraps past 86400, the existing day-increment path runs exactly once (bourse daily roll and every other daily system keep working through their existing hooks — do not create a second day system).
- The month stays 30 game days; payroll and the monthly processor stay keyed to the day counter exactly as they are.
- Sunrise 06:00, sunset 18:00 (fixed game-world values). Night is 18:00 -> 06:00.

ELEMENT 1 — Clock core
- Add the clock state + hydrate defaults (secondsOfDay starts at 8*3600 = 08:00 on a fresh game so the kingdom opens in morning light; totalGameSeconds 0).
- Advance the clock inside the existing TICK path (+3 game-seconds per tick), wrapping into the existing day rollover exactly once per wrap.
- Offline: convert real elapsed seconds to game time at the same rate (1 real second = 3 game-seconds), but cap total offline progression at 90 game days; if the absence was longer, simulate exactly 90 days and let the Away Report state the cap honestly (existing away-report mechanism, one added line). All existing offline rules (max 3 monthly processors, payroll blocks, population clamps) stay as they are — they now simply operate on the capped day count.
- Expose pure helpers in a new file src/game/clock.ts: minuteOfDayOf(state), formatClock(minuteOfDay) -> "HH:MM", isNightMinute(m), sunProgressOf(m) (0 at 06:00, 1 at 18:00), and CLOCK_CONSTANTS with the locked numbers above.
HARDENING 1:
- Math: prove 28,800 ticks advance exactly 86,400 game-seconds = 1 day, and 1,200 ticks = 1 game hour.
- Exploit hunt: a crafted save with secondsOfDay = -5 or 999999 must be clamped on hydrate; totalGameSeconds can never decrease; a wrap can never fire the day rollover twice (test a tick landing exactly on the boundary).
- Compatibility: the day counter, bourse daily roll, monthly processor and offline simulation behave exactly as before in structure — only the real-time rate changed. Fresh-game regression: satisfaction still 85, all existing logic suites conceptually unchanged.

ELEMENT 2 — Sun, moon and sky
- Drive the existing lighting rig from minuteOfDay (WorldEngine): sun position on an arc from sunrise to sunset, sun color/intensity by elevation (warm gold at low sun, white-gold at noon — the verified Prompt-1-v4 golden grade is the NOON anchor: sun 0xffd9a0 intensity 2.3, hemi 0.75, ACES exposure 1.12, fog 0xe8d9b0 at midday), smooth interpolation through dawn/dusk (no sudden jumps — sample every frame from continuous curves).
- Night: the directional light becomes moonlight (cool blue 0x8fb4ff, intensity 0.35) on a mirrored arc; add a star field (THREE.Points, ~600 stars, opacity driven by darkness, hidden by day) and a simple moon disc sprite. Fog and exposure ease to night values (exposure floor 0.85 — the kingdom must stay readable, never pitch black).
- All transitions are continuous functions of secondsOfDay (use seconds, not minutes, for smoothness).
HARDENING 2:
- Programming logic: no NaN or negative intensities at the wrap points (23:59 -> 00:00 -> 06:00); curves are pure functions of secondsOfDay so a loaded save at any time of day renders correctly on the first frame.
- Performance: star field is one static Points object (no per-frame allocations); shadow map settings unchanged.
- Philosophical logic: night must look like night in a living kingdom (lamps and windows matter — Element 3), not like a dimmed day scene; if the result reads as "day but darker", adjust the color temperature curve, not just intensity.

ELEMENT 3 — Street lamps
- Placement rule: sort owned LAND cubes by id; every 4th owned land cube (indices 3, 7, 11, ...) hosts one lamp at its street-corner anchor (reuse the Prompt-1-v4 anchor/street geometry — lamps stand on street lanes, never inside a building footprint, never on sea or rocky cubes; if the 4th cube is sea/rocky/themed, take the next free land cube in id order).
- Visual: a slim dark pole (~2.6 units) with a warm lantern head; by day the head is unlit glass; at dusk the emissive ramps up (17:30 -> 19:00) and down at dawn (05:00 -> 06:30), driven by the same darkness curve as the stars.
- Real PointLights are budgeted: only the 8 lamps nearest the camera focus get an actual PointLight (warm 0xffb45e, modest radius); all others are emissive-only. Recompute the nearest-8 when the camera focus cell changes, not every frame.
- Lamps belong to the land: if a cube is lost (defection/sale), its lamp is removed on the same recompute; recompute lamp placement whenever ownership changes (reuse the province/ownership recompute points).
HARDENING 3:
- Math: lamp count = ceil or floor per the rule — assert on the fresh 3x3 kingdom (9 owned land cubes -> exactly 2 lamps by the every-4th rule) and state the rule you implemented in the report.
- Exploit hunt: lamp lights can never exceed 8 PointLights regardless of kingdom size; lamp placement never blocks a street lane cell used by pathing (lamps are visual + anchor-offset, the walkability grid is untouched).
- Compatibility: lamps render through the existing scene graph and are included in the existing performance caps; no new render loop.

ELEMENT 4 — Daily schedules
- Shift templates (locked): DAY 08:00-18:00 (most jobs), EARLY 06:00-16:00 (bakery, farm, wheat_farm, orchard, sea, grand_market, shop), NIGHT 18:00-06:00 (only citizens staffing a police post if such a staffing slot exists; otherwise unused). Children (age < 14) never take a shift; students (ages 6-13, if a staffed school exists) have SCHOOL 08:00-14:00 as their daytime anchor.
- Each working citizen's shift is derived from his ACTUAL job (jobCubeId/jobThemeId from the registry — never invented), plus a deterministic per-citizen jitter of -30..+30 minutes hashed from the citizen id (same citizen, same jitter every day — no randomness per tick).
- Wire the schedule into the existing peopleAgents routine: before shift -> at home / morning at-home state; commute window (shift start minus travel) -> TO_WORK as today; during shift -> WORKING at his real workplace anchor as today; after shift -> the existing evening behaviour (break venues if the current logic sends him, else home); night hours (22:00-05:00) for non-night-shift citizens -> AT_HOME with the existing door despawn (sleeping citizens are not visible standing in the street).
- The schedule changes WHEN citizens move, never WHETHER they have a job: staffing, payroll and production are untouched by this element.
HARDENING 4:
- Truth audit (the standing citizen-truth rule): a citizen's visible state must match his schedule and his card text at every hour — sample a staffed baker at 05:30 (home), 07:00 (working), 23:00 (home/invisible). Any mismatch is a failure.
- Philosophical logic: the city must visibly empty at night and fill in the morning — if agents still wander at 03:00 without a night job, the schedule is not actually wired.
- Exploit hunt: schedule derivation reads only the registry job fields; a citizen with jobCubeId null can never appear at a workplace; jitter can never push a shift across midnight for DAY/EARLY templates (clamp).

ELEMENT 5 — UX/UI: the clock face of the kingdom
- Top bar: add a compact clock readout next to the existing day counter: "اليوم 12 — 14:35" plus a small sun/moon glyph that follows the actual sky state (drawn with inline SVG, no emoji). It updates from the clock state only (single source of truth — the same secondsOfDay that drives the sky).
- Citizen card: add one line "جدوله اليوم" generated from his real shift and current state (e.g. "يعمل في المخبز 06:00–16:00 — الآن في عمله" / "في بيته — يبدأ عمله 08:00"). The line is computed from data at render time; it must be impossible for it to contradict Element 4's audit.
- Visual spec: the clock readout uses the existing HUD typography and palette (Cairo font, parchment/teal/gold); no new panels, no dashboard cards; the day/night change itself is the main visual event and must be beautiful at dawn and dusk (golden light, long shadows, lamps coming on).
- Accessibility of information: hovering/tapping the clock readout shows one tooltip line with the conversion the player needs: "اليوم في المملكة = 8 ساعات حقيقية".
HARDENING 5:
- Truth: the displayed time, the sky, the lamps and the citizens' states all derive from the same secondsOfDay — test by setting the clock to 19:00 and confirming all four agree.
- UX logic: the readout never overlaps existing top-bar items at small widths (it may shrink to time-only); nothing auto-opens.

ELEMENT 6 — Assembly
- The Away Report gains clock honesty: it reports absence in game days under the new rate ("غبتَ 3 أيام من أيام المملكة") and the cap line when the 90-day cap applied.
- The palace panel gains ONE read-only line in the kingdom section: current game time + today's sunrise/sunset (06:00/18:00) — display only, no controls.
- Confirm save/load roundtrip: a save made at 21:40 loads at 21:40 with lamps lit and night sky intact.
HARDENING 6:
- Integration: grep-prove the clock is the only new time source (no second timer advancing days); the existing TICK, day rollover, monthly processor and offline paths all consume it consistently.

ELEMENT 7 — Self-review and tests (do not skip)
Re-read this prompt element by element, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Clock math: 28,800 ticks = exactly 1 game day; wrap fires day rollover once; hydrate clamps forged clock values.
3. Offline: 8 real hours away = 1 game day simulated; a 200-day absence simulates exactly 90 days and the away report says so.
4. Lighting: sample sun intensity/color at 05:00, 06:30, 12:00, 17:30, 19:00, 00:00 — all finite, monotonic through dawn and dusk, night readable (exposure >= 0.85).
5. Lamps: fresh kingdom has exactly 2; PointLights never exceed 8; a defected cube's lamp disappears.
6. Schedule truth audit at 05:30 / 07:00 / 12:00 / 23:00 for a baker, a day worker, a child and an unemployed citizen.
7. Regressions: fresh-game satisfaction 85; staffing/payroll/production unchanged; local mode and all multiplayer code untouched.
Report per element: built / hardening findings / fixes / test results. If any test fails, say so plainly and fix it before finishing if it is inside this prompt's scope. STOP after the report.
```
