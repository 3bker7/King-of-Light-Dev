# برومبت تعديلات 6-B — اليوم ساعة حقيقية + إصلاحات التجربة + دخول المباني
## باتش تعديلات على برومبت 6 — يُلصق في نفس مشروع King-of-Light قبل برومبت 7

البرومبت ده مش نظام جديد — ده تنفيذ تعديلاتك المسجلة في سجل تعديلات 2026-11-27 اللي برومبت 6 اتبنى من غيرها: (A1) اليوم بقى **ساعة حقيقية واحدة** بدل 8 ساعات عشان اللعب يبقى لعب مش انتظار، (B1) إصلاحات تجربتك من اللعب الفعلي: الكاميرا تثبت وانت بتشتري أرض، الإشعارات فوق وسريعة، وشراء أراضٍ جماعي، (B2) المواطن يدخل المبنى الخدمي من بابه ويختفي جوّه مدة الجلسة بدل ما يقف برّه.

ملحوظة متابعة (مش نسيان): تعديل A2 (تكبير المصاريف مع حجم المملكة ضد ضعف الاقتصاد) مكانه برومبتات الاقتصاد الجاية وبيتراقب هناك — مش في الباتش ده.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — AMENDMENT PATCH 6-B: ONE-HOUR DAY + PLAYTEST UX FIXES + BUILDING ENTRY
(Three recorded amendments from the 2026-11-27 plan-amendments log that Prompt 6 was built without: A1 the game day becomes ONE real hour; B1 camera/toast/bulk-buy fixes from live playtesting; B2 citizens ENTER service buildings for their sessions instead of standing outside.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1–6 are built and externally verified. Type check 0 errors, build passes, all external suites green (logic 54, clock 29, schedules 22, bank 40, advisor 34, provinces 29, world 14+24, gold 28, mortality 39, personality 24, needs 20). Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER (Element 1 first — everything else is timed by it). After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME.
- FROZEN: every game-time value and rule (prayer times in game minutes, the +28% buff window of 60 game-minutes, schedules' game-hour templates, production cycleSeconds, the 30-game-day month, mortality/payroll/spending amounts, the satisfaction anchor 85, gold conservation). The ONLINE world bourse day (WORLD_DAY_MS, a shared UTC calendar day) is NOT the local game clock — do not touch it. This patch changes how game time maps to REAL time, plus the two named behavior fixes — nothing else.

ELEMENT 1 — A1: Retiming (the day = 1 real hour)
- In src/game/clock.ts CLOCK_CONSTANTS: the game day becomes 3,600 real seconds (currently 28,800). Derived truths to implement consistently: 1 game hour = 150 real seconds; 1 game minute = 2.5 real seconds; the per-tick advance becomes 24 game-seconds per 1-real-second tick (currently 3). Keep: fresh clock starts 08:00, sunrise 06:00 / sunset 18:00 in game time, the day-rollover mechanism itself.
- Offline: the cap stays 90 GAME days (now = 90 real hours); MAX_OFFLINE_SECONDS and every real-seconds<->game-days conversion in save.ts must be recomputed from the new constant, never left with the old 8-hour math anywhere. Search the whole src tree for 28800 and for any hardcoded day-length math and report every hit's disposition.
- The monthly processor cadence is unchanged in game time (a month is still 30 game days — now 30 real hours). No per-month numbers change in this element.
HARDENING 1:
- Conversion audit: prove with a scripted check that 3,600 real seconds of ticks advance the clock by exactly 1 game day (one midnight rollover), that 30 real hours = exactly 30 game days, and that an offline absence of 100 real hours is capped at exactly 90 game days.
- Regression: prayer still triggers at the same GAME times (Maghrib 18:00 game time etc.); schedules' phases at sampled game hours unchanged; fresh satisfaction still 85.

ELEMENT 2 — B1: Playtest UX fixes (three small fixes, one element)
(a) Camera stays put on land purchase: buying land (BUY_CUBE and the new bulk action) must NEVER move, zoom or refit the camera. Remove/neutralize only the purchase-triggered camera fit wiring (the Phase-2 E4 fit on purchases). Village-join celebrations and explicit navigation flights (objective clicks, province panel) are unchanged.
(b) Notifications on top, fast: the toast/notification stack renders at the TOP center of the screen (currently bottom), at most 3 visible, auto-dismiss after 2.5 seconds, newest first. Toast content, colors and types unchanged.
(c) Bulk land buying: in the land-purchase UI, add a "شراء متعدد" toggle. While active, tapping purchasable cubes toggles them in/out of a selection (visible highlight + floating total: count and summed price using the existing palace-distance pricing). A confirm button executes ONE new reducer action BUY_CUBES_BULK { cubeIds: number[] }:
  - Selection cap 20 cubes. The reducer re-validates SEQUENTIALLY in the given order against the evolving cube map (a cube later in the list may become adjacent because an earlier one was just bought — that is allowed and intended), requiring each to be a purchasable neutral cube at its turn.
  - ATOMIC: if any cube fails validation or the total exceeds treasury gold, NOTHING is bought and gold is untouched; an honest toast explains the failure.
  - On success: total = sum of per-cube prices computed at execution; payment is ONE transferGold('treasury' -> 'palace', total, kind 'land', exact) — never per-cube transfers; ONE ledger entry; ONE success toast naming count and total.
  - Esc or toggling the mode off clears the selection with no charge.
HARDENING 2:
- Atomicity proof: a crafted bulk list whose LAST cube is invalid leaves gold, ownership and ledger byte-identical.
- Exploit hunt: a cube id repeated in the list is bought (and charged) once; foreign/owned/rocky/sea cubes in the list fail the whole batch; the bulk path can never pay less than the sum of the individual prices for the same set.
- Camera proof: dispatch BUY_CUBE and BUY_CUBES_BULK in a test harness state and assert no camera-fit event/state is produced by either (report how you verified this in code terms).

ELEMENT 3 — B2: Citizens ENTER service buildings (one shared pattern)
- AUDIT FIRST, and report your findings per building before changing anything: find every peopleAgents state/behavior in which a citizen spends a timed session standing at an OUTSIDE anchor of a service building (clinic, mosque, theater, school, and any other service theme) instead of being inside it. (Known good: prayer already despawns inside the mosque via the door — verify and keep. Known suspect from live playtesting: citizens standing outside the clinic.)
- Apply the ONE shared entry pattern to every outside-session state you found: the citizen walks to the building's DOOR anchor (the existing per-theme doorstep anchors from V4 Prompt 1), despawns there with the same fade/shrink used for AT_HOME door behavior, remains invisible for exactly the session's existing duration, respawns at the door, and resumes its schedule. Session purposes, durations and effects are UNCHANGED — only where the body is during the session changes.
- Capacity queues: only where a session capacity already exists in code (e.g. mosque 24) may citizens wait outside, and only at ordered queue points near the door (max 4 visible waiting), in arrival order; citizens beyond the queue do not start the session (existing behavior for full mosques governs prayer; for other buildings, report what the current code does when full and keep that rule).
- If an audited "outside" state turns out to be an idle/loiter anchor rather than a session, move the anchor to a plausible public spot (street/plaza side) and report it as such — do not invent a session for it. Do NOT invent a clinic treatment session (real healthcare visits arrive in Prompt 12); if the clinic's outside-standing is a session that exists in code, convert it; if it is loitering, re-anchor it.
HARDENING 3:
- Truth/geometry audit (the standing citizen rule): for each converted building, script or reason a check that during a session the agent is INVISIBLE (inside), that entry/exit happen at the door anchor (never through walls), and that the citizen's displayed status text matches being inside (existing per-theme arrived lines govern).
- No pathing regressions: street A* and door anchors from V4 Prompt 1 are reused, never re-implemented.

ELEMENT 4 — Assembly
- No new save fields are expected; if the bulk-selection UI needs state, it is UI-local and never persisted. Saves from before this patch load unchanged.
- In-repo docs/comments that state the old day length (8 real hours) are updated to the new one wherever they describe current behavior.

ELEMENT 5 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Hardening 1 conversion audit numbers (1 real hour = 1 game day; 100 real hours offline capped at 90 game days) + the 28800 sweep report.
3. Hardening 2 atomicity + exploit results; the camera-still verification.
4. Hardening 3 per-building audit table: building / what the outside state was / what changed / how the inside truth was verified.
5. Regressions: fresh satisfaction 85; totalWorldGold conserved across a bulk purchase and across a 24-month run; prayer at the same game times; citizens.length === population after the run.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
