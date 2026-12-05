# برومبت v5-2 — الجزء B: التنبيهات والواجهة والتجميع (يُرسل بعد تحقق الجزء A)
## برومبت 2 من 20 — الجزء B من 2 — لا يُلصق قبل اكتمال A وفحصه

```text
NOOR AL-SHAAB — V5 PROMPT 2, PART B: PRAYER NOTIFICATIONS + UI + ASSEMBLY
(Part A — prayer engine, mosque flow, +28% buff in src/game/prayer.ts — is built and externally verified. Do NOT redo it.)

You are continuing the Noor Al-Shaab project. Type check 0 errors, build passes, all external suites green. Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems.
- Then ASSEMBLY is Element 3 here, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- FROZEN: Part A's prayer engine semantics (times, trigger, attendance, buff math) — this part only surfaces them.
- THE GOLDEN RULE: every displayed number traces to real game data (getPrayerTimesForDay / getNextPrayer / prayerLog).
- UX/UI RULE: game-feeling interface, never a SaaS dashboard; nothing auto-opens; the banner never captures input.

ELEMENT 1 — Notification and sound
- At each prayer trigger (the Part A trigger site — hook the SAME event, do not create a second trigger): show the prayer banner and play ONE soft bell chime through the game's existing synthesized-audio utility, respecting the existing mute toggle (muted = silent, banner still shows). Reuse the existing sound code (from the objectives system); do not add a new audio stack, and follow its first-interaction unlock rules.
- Banner text exactly: "حان الآن وقت صلاة {name}" and — only when a staffed mosque exists and attendees were selected — a second line "توجّه {n} من المواطنين إلى المسجد" where n is Part A's selected attendee count for that trigger. No staffed mosque -> no second line, ever.
HARDENING 1:
- Truth: the banner fires only at trigger minutes (not on load, not on repeat ticks); n equals Part A's selection for that trigger.
- UX logic: banners never stack (a new one replaces a visible one); the bell never plays while muted.

ELEMENT 2 — UX/UI: prayer in the kingdom's face
- Clock tooltip (existing TopBar clock readout): extend the tooltip with "الصلاة القادمة: {name} {HH:MM}" from getNextPrayer. The readout itself does not grow.
- Palace panel: a compact read-only block "مواقيت الصلاة اليوم" listing today's five prayers with times (getPrayerTimesForDay), the next one highlighted in gold. Display only.
- Mosque Inspector card: today's prayer times (same source) and "آخر صلاة: {name} — حضر {attendance}" from prayerLog when an entry exists, else "لا صلوات مسجلة بعد".
- Banner design: a slim parchment strip sliding down under the TopBar, gold border, bell glyph as inline SVG (no emoji), auto-dismiss after 6 real seconds, pointer-events: none (it must not capture input at all).
HARDENING 2:
- Truth: set the clock to 11:59 in a test state — the tooltip names الظهر with the current game month's table minute; palace list, mosque card and tooltip all read the same sources.
- UX logic: at mobile widths the banner truncates gracefully; the palace block stays inside the existing panel scroll.

ELEMENT 3 — Assembly
- Citizen card "جدوله اليوم" line (from V5 Prompt 1) must stay truthful during prayer legs: while an agent is TO_PRAYER / PRAYING / returning, the line reflects it ("في طريقه إلى المسجد للصلاة" / "يصلّي في المسجد" / "عائد من الصلاة") — wire it to the agent's actual routine state, as it already does for other legs.
- Away Report: NO prayer claims for offline time (attendance is live-only). Do not add prayer lines to the away report.
- Confirm processor order is exactly: clock advance -> prayer trigger -> existing day/month processing (Part A's wiring), unchanged by this part.
HARDENING 3:
- Integration: grep-prove exactly one prayer trigger site and one buff application site exist (both from Part A); schedules, payroll, staffing, bourse untouched by this part.

ELEMENT 4 — Self-review and tests (do not skip)
Re-read this prompt, then run and report:
1. Type check = 0 errors; production build succeeds.
2. Banner truth: fires once per prayer with the correct n; silent when muted; no second line without a staffed mosque.
3. UI truth at 11:59 (tooltip/palace/mosque agreement) and the citizen card line during a live prayer leg.
4. Regressions: Part A behaviour (trigger, attendance, buff math) unchanged; fresh-game satisfaction 85; all prior systems untouched.
Report per element: built / hardening findings / fixes / test results. Say plainly if a test fails and fix it if inside scope. STOP after the report.
```
