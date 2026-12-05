# برومبت إعادة تصميم UX المخصص (B10) — الشريط العلوي + بيئة التعليم + تعريف المستشار + مساواة الموبايل
## برومبت UX مخصص — يُلصق في نفس مشروع King-of-Light **بعد التحقق من برومبت 7 على GitHub، لا قبله**
## الترتيب محسوم عمليًا: 7 أُرسل أولًا (2026-11-27)، فهذا البرومبت يأتي بعده

لحد دلوقتي الواجهة بتدير اللعبة من قوائم تقطعك عن مملكتك: شريط علوي مزدحم بأرقام تُمرَّر أفقيًا، و15+ نافذة ملء شاشة كل واحدة بروح مختلفة، ولا تعليم يرشد اللاعب، ولا تعريف بأي ميزة جديدة، والموبايل نسخة مضغوطة من اللاب توب. البرومبت ده بيعيد ترتيب القشرة كلها من غير ما يلمس قلب المحاكاة: ذهب/سكان/رضا/سمعة فقط فوق، الساعة والصلاة في ركن العالم وتربط للجامع، النوافذ قشرة واحدة موحدة ونصف لوح على الموبايل، كل نصيحة زر فعل عميق لمكانها، وأي ميزة جديدة يعرّف بها المستشار مرة واحدة وتتسجل أنك عرفتها.

**قرارات مقفولة (قابلة للفيتو منك):**
1. الشريط العلوي بعد التعديل يعرض فقط: الذهب، السكان، وجه الرضا، نجوم السمعة — لا موارد ولا أزرار مبعثرة فوق.
2. بيئة التعليم ترشد اللاعب حتى المستوى 3 ثم يستقل (نظام الأهداف الحالي هو عمودها الفقري).
3. بطاقة تعريف المستشار إلزامية لكل ميزة جديدة مهما كان مستوى اللاعب (حتى 100) ومع كل تحديث — وتُسجَّل في ملف اللاعب.
4. الموبايل = نفس هرمية المعلومات ونفس القرارات في الدقيقة، لا نفس البكسلات.

الصق البرومبت زي ما هو:

```text
NOOR AL-SHAAB — UX REDESIGN PROMPT (B10): TOP BAR + TEACHING ENVIRONMENT + ADVISOR INTROS + MOBILE PARITY (shell only, simulation untouched)
(The shell is reorganised without touching the simulation: gold/population/satisfaction/reputation only on top; clock and prayer live in a world corner that links to the mosque; one shared window shell, half-sheet on mobile; every advice is a deep-link action to its place; anything new is introduced once by the advisor and recorded as known.)

You are continuing the Noor Al-Shaab project. V5 Prompts 1–6 + amendment patch 6-B are built and externally verified (1-real-hour day; gold conservation via transferGold; mortality; personality/memory/opinion; daily needs feeding satisfaction with the fresh anchor at exactly 85; bulk land buying; citizens enter service buildings for sessions). Prompt 7 (production chains) may or may not have landed when you paste this — if its chain panel / mill / flour exist, keep them working exactly as built and report any conflict with the window shell below instead of silently changing them. Type check 0 errors, build passes, all external suites green. Do not break any of it.

METHOD (follow exactly):
- Build the numbered elements IN ORDER. After EACH element, run its HARDENING block (five lenses: security, philosophical logic, mathematical logic, programming logic, exploit hunt — plus compatibility). Fix findings BEFORE moving on. You have explicit freedom to fix discovered problems and raise quality.
- Then ASSEMBLY, then SELF-REVIEW, then STOP. Report element by element with honest test results.
- SURGICAL EDITS ONLY. Never rewrite a whole file. Never duplicate an existing function, import or JSX block. If an edit fails, stop and report.
- Locate edit sites by file + function NAME.
- FROZEN: the simulation and its verified logic (gold provenance and transferGold; satisfaction weights and the fresh anchor 85; clock constants from 6-B; prayer times and attendance; mortality; wages/payroll; needs; personality/memory; production chains if Prompt 7 landed); the deep green/gold/parchment identity; Arabic-first RTL; the 1-real-hour day; the 6-second auto-dismiss prayer banner; toasts at the TOP (6-B).
- THE GOLDEN RULE: every word, number and button on screen must have real logic behind it. A feature that lives in the wrong building, a dead tooltip, or an advice line with no action is a defect. Panels serve the scene — the kingdom stays visible.

ELEMENT 1 — Top bar reorganisation (src/components/TopBar.tsx, 341 lines today)
- The top bar shows ONLY four fixed items, always visible, never horizontally scrolled: gold (with ResourceIcon), population, the satisfaction face (Smile/Meh/Frown as today), reputation stars. No traded-resource chips in the bar, no horizontal scroll for numbers anywhere in the bar (the current `overflow-x-auto` resource strip at line ~100 is removed).
- All other warehouse resources move behind ONE "المزيد" (more) button that opens a small dropdown/panel listing every resource with its count — same data, no hidden scrolling.
- Clock + next prayer become ONE "world corner" chip (day + clock text + day-progress bar as today, next-prayer line under it) — clicking it opens the MOSQUE inspector (deep-link to the mosque cube; if no mosque is built yet, it opens the build menu with the mosque preselected). The clock tooltip already says "اليوم في المملكة = ساعة حقيقية واحدة" — keep that exact wording.
- The seven scattered action buttons (shared world, market, embassies, map, advisor, bourse, settings) leave the bar: advisor keeps ONE compact trigger with its unread-fax badge; the rest move into a single grouped "القائمة" (menu) button. Bourse stays reachable from the menu and from its Level-2 modal trigger as today.
- The bar stays 48px, keeps the deep-green/gold/parchment identity, and never wraps or clips on a 360px-wide phone.
HARDENING 1:
- Layout proof: render at 360px, 768px and 1440px widths — the four fixed items are fully visible with no horizontal scroll at every width; report screenshots/measurements.
- Truth audit: every number in the bar is read live from GameState (no hardcoded value); the unread-fax badge count equals countUnreadFaxes(state.officeFaxes) exactly.
- Exploit hunt: the "المزيد" panel cannot open two copies; the menu cannot trap focus or block the map underneath after closing.

ELEMENT 2 — One shared window shell (new src/components/WindowShell.tsx; App.tsx wires it, no logic moves)
- All overlays/panels (Bank, Market, Bourse, Embassies, PalaceOffices, SharedWorld, WorldMap, Advisor, ProvincePanel, Settings/Modals) render through ONE WindowShell: same header (title + close), same parchment styling, same Escape-to-close and backdrop behaviour (reuse the existing Escape chain in App.tsx ~lines 842–910 — extend it, do not duplicate it).
- Rule: NO window ever covers the full screen on desktop — the kingdom stays visible at the edges. On mobile every window becomes a HALF-SHEET from the bottom (max ~70% height, map visible above it, swipe/drag down or X to close). The Inspector keeps its slide-up drawer behaviour on mobile.
- Windows that belong to a building open FROM that building: bank from the bank, market from the market, mosque prayer from the mosque inspector (already there — Prompt 2 Element 5, Inspector.tsx ~line 286, keep it exactly). Nothing that belongs to a building opens only from a top-level menu.
- The five competing screen-edge systems get ONE attention hierarchy, in this order: toasts (top, fast, 6-B) > prayer banner (slim, 6s auto-dismiss) > objectives (collapsible) > ticker (collapsible, pausable) > window shell. No two of them may cover the same screen corner at once; report the final layout map.
HARDENING 2:
- Open/close proof: open every window, press Escape, reopen — each opens exactly once, closes fully, and the map underneath is interactive again; no orphan backdrop.
- Mobile proof: at 360px every window is a half-sheet with the map visible above; no window scrolls the page horizontally.
- Compatibility: the bourse Level-2 modal, celebration modals and settings keep working through the shell; the advisor fax badge still updates.

ELEMENT 3 — Teaching environment until Level 3 (src/components/Objectives.tsx + App.tsx)
- The existing Objectives system becomes the teaching backbone: objectives are ordered as a guided path (build sea → build farm → hold food → satisfaction ≥ 60 → … as the current Level 1/2 objectives define them), each objective card shows WHERE to do it and is itself a deep-link button to that place with the item preselected.
- Until the player reaches Level 3, a slim teaching strip under the top bar shows the single current guided step ("الخطوة التالية: …") with its deep-link button. At Level 3 it disappears on its own and the player is independent — no setting, no toggle, no nagging after that.
- Nothing in this element changes objective rewards, gold, or the Level 1/2 objective definitions themselves.
HARDENING 3:
- Path proof: a fresh kingdom can complete Level 1 using ONLY the teaching strip's deep-links, in order, without opening any menu by hand — walk it in a test and report each step.
- Independence proof: at Level 3 the strip is gone and no teaching UI reappears on reload.
- Logic check: a deep-link to a locked item (e.g. a Level-2 building at Level 1) opens the build menu with the item shown LOCKED and its unlock condition — never a dead button.

ELEMENT 4 — Advisor intro system (B9) — the mechanism + cards for every feature that exists today
- New per-player registry in GameState: knownFeatures: string[] (hydrate default []), persisted through the existing save (same save key, no second storage). It records feature ids the player has been introduced to.
- New data table (src/game/introCards.ts): one numbered intro card per feature: { id, titleAr, bodyAr (what it is + what its benefit is, 2–3 short lines), advisorImage (reuse the advisor portrait already used in AdvisorOverlay), targetAr }. Cards for every feature that exists today, at minimum: top bar, clock/day, prayer, bourse, bank, market, embassies, shared world, world map, provinces, build dock, bulk land buying, building entry/sessions, objectives, advisor faxes, ticker, toasts, mill/flour IF Prompt 7 landed.
- Behaviour: the FIRST time a player sees a feature he has not been introduced to, a side panel opens with the advisor's picture and that card; the player presses "فهمت" and the feature id is added to knownFeatures — the card never auto-opens again for that player. The rule is mandatory for every new feature regardless of player level (even level 100) and with every update: every future prompt MUST ship an intro card for anything it adds (state this as a comment in introCards.ts).
- Beside EVERY feature sits a small "؟" mark the player can tap at any time to replay that feature's advisor intro on demand (same card, no forced teaching, no registry change).
- The panel never blocks the game clock and never stacks: one intro at a time; if two new features appear together they queue in order.
HARDENING 4:
- Registry proof: fresh player sees each card exactly once; pressing "فهمت" persists across save/load (reload → no repeat); the "؟" replay works without touching the registry.
- Queue proof: trigger three intros at once — they appear one at a time in order, none is lost, none overlaps another.
- Exploit hunt: a crafted save with unknown feature ids or a duplicate "فهمت" cannot corrupt knownFeatures (sanitize on hydrate: strings only, de-duplicated); the panel cannot be opened twice for the same feature in one session.

ELEMENT 5 — Every advice is a deep-link action (src/game/advisor.ts + AdvisorOverlay.tsx)
- AUDIT the existing advisor action catalogue first and report it: briefing lines already have action buttons via onExecuteAction (AdvisorOverlay.tsx ~line 412) — list which advice types have a real action and which are text-only.
- ADD the missing deep-links so that NO advice line is text-only: "we need houses" opens the build menu with House preselected (and, if affordable, one tap to place it); a prayer-related line opens the mosque; a food-shortage line opens the chain panel / the starving building; a gold line opens the bourse or bank as appropriate. Each button's label says exactly where it goes ("ابنِ بيتًا", "افتح الجامع") — precise phrasing, no vague "اعرف المزيد".
- The fax advice (adviseFax) gets the same treatment: every fax advice carries an action or an explicit reason it cannot (report those).
- This element does NOT change any advice text logic, severity, or the advisor's personality — only the action attached to each line.
HARDENING 5:
- Coverage proof: enumerate every briefing-line type and every fax advice type; each has an action button that navigates to the right place with the right item preselected — report the full table.
- Truth audit: a button that claims "ابنِ بيتًا" actually opens the build menu with House preselected (click it in a test and report the resulting UI state); a button for a locked item shows the lock, never a dead end.
- Compatibility: the existing onExecuteAction flow and the projectedAr labels keep working; no briefing line loses its text.

ELEMENT 6 — Mobile parity (src/index.css + BuildDock.tsx + WorldCanvas camera)
- All interactive targets on mobile are ≥ 44px (build dock buttons, inspector controls, top-bar menu, half-sheet handles). The BuildDock already has a mobile bottom sheet (BuildDock.tsx ~line 303) — keep it, raise any target below 44px, and keep ALL build actions inside the thumb zone at the bottom.
- Default camera framing on small screens is CLOSER to the kingdom (the player sees his buildings, not empty desert) with quick-jump buttons to kingdom places (palace, mosque, market, farm). Camera NEVER jumps on land purchase (6-B rule — re-verify it here and report).
- Add an automatic performance mode for mid-range phones (reduced shadows/density when the device reports a small screen or low DPR) that the player can also toggle in Settings — it must never change simulation results, only rendering.
- Same information hierarchy on both devices: gold/population/satisfaction/reputation on top; clock/prayer in the world corner; actions grouped. Report the mobile-vs-desktop decisions-per-minute parity in one line each (what a player can do without scrolling on each).
HARDENING 6:
- Touch proof: measure every interactive element on the mobile layout — none under 44px; report the smallest three.
- Camera proof: buy land on mobile — the camera stays put (same centre before/after); open the kingdom on a 360px phone — buildings fill the frame, not empty desert.
- Perf proof: performance mode changes rendering flags only; run the logic suite with it on and off — identical results.

ELEMENT 7 — App.tsx decomposition, step 1 only (src/App.tsx is 2217 lines today — do NOT rewrite it)
- Extract ONLY the overlay open/close state machine + Escape handling into a new hook/file (e.g. src/hooks/useOverlays.ts): the ~15 boolean open states and the Escape chain (App.tsx ~lines 214–252, 842–910) move there with identical behaviour; App.tsx calls the hook. No other App.tsx logic moves in this prompt.
- While moving it, delete any dead duplicate open/close code you find (report each deletion with its line numbers); if a state is genuinely used in two places, keep ONE source and report it.
- Nothing else in App.tsx changes: same imports order, same JSX, same props.
HARDENING 7:
- Behaviour proof: the full overlay open/close/Escape matrix from Element 2 still passes unchanged after the move; type check 0 errors; build passes.
- No-regression proof: git diff for App.tsx touches ONLY the moved state machine and its call site — report the diff stat; if the diff is larger, stop and report why.

ELEMENT 8 — Dead-text and coherence audit (whole src/, report-only fixes inside this prompt)
- Audit every user-visible Arabic string for dead/wrong text: verify there is NO remaining "8 hours" text anywhere (none was found at 32346fd — confirm, do not assume); the clock tooltip wording stays exactly "اليوم في المملكة = ساعة حقيقية واحدة"; prayer appears ONLY in its natural home (mosque inspector + the world-corner chip that links there) — if any prayer schedule still renders inside the King's Palace or any other building, MOVE it to the mosque and report the move.
- Fix what the audit finds, in place, with no behaviour change. Report a table: string found → file:line → action (kept / fixed / moved).
HARDENING 8:
- String sweep: list every Arabic string containing a number or a time unit; each one is either verified true against the code or fixed — report the count.
- Compatibility: no string change alters any game rule, price, or objective definition.

ELEMENT 9 — UX/UI element (the visible result — read this as the acceptance bar)
- What the player SEES: a calm top bar with four numbers and one menu; a world corner that tells the time and the next prayer and takes him to the mosque; windows that never hide his kingdom; a teaching strip that walks him to Level 3 then vanishes; an advisor who introduces each new thing once, with a picture, and a "؟" beside everything to ask again; advice that is always a button to the place, never a lecture.
- What the player FEELS: the game is simpler, not emptier — fewer things shouting, everything reachable in one or two taps, the same fun on phone and laptop.
- Verify by PLAYING, not by reading code: fresh kingdom, Level 1 path via the teaching strip only; open every window on desktop and on a 360px phone; trigger three intros at once; press every advice button and confirm it lands in the right place with the right item preselected.

ASSEMBLY
- Wire Elements 1–8 together: top bar → menu/shell → teaching strip → intro queue → advice actions → mobile layout → App.tsx hook. Confirm no element contradicts another (e.g. the teaching strip and the window shell never overlap; the intro panel and the prayer banner never stack).
- Run the FULL existing verification: type check 0 errors, build passes, and every external suite the project already has (logic, clock, schedules, bank, advisor, provinces, world, gold, mortality, personality, needs) — report each suite's result honestly, including any suite you could not run and why.

SELF-REVIEW (final element — re-read, analyse and test each numbered element, then report)
- Re-read Elements 1–9 one by one. For EACH element verify it actually exists and works in the built code (not just in the file): top bar shows four items and no scroll; every window uses WindowShell; teaching strip guides to Level 3 and vanishes; knownFeatures persists; every advice line has a working deep-link; mobile targets ≥ 44px; App.tsx diff is only the state machine; dead-text table is complete.
- Report any errors found, fix them, and re-verify. If any element cannot be verified, say so plainly and do not claim it.
- End with a short status summary: what changed, what stayed frozen, and the prompt count (this is a dedicated UX prompt — it does NOT consume one of the 20 v5 prompts; 13 v5 prompts remain after Prompt 7).
```

**أرقام قابلة للفيتو (لا أصل لها في الخطة — اخترتها أنا):** نصف اللوح على الموبايل بحد أقصى ~70% من الارتفاع؛ هدف لمس ≥ 44px (معيار المنصة)؛ الشريط التعليمي يختفي عند المستوى 3 (قرارك أنت أصلًا في B8).
**ما لم يُبنَ في هذا البرومبت عمدًا:** طبقة قرار المواطن B12 (بانتظار موافقتك — لم تؤكدها بعد)؛ أي منطق محاكاة أو اقتصاد؛ أي تغيير في أسعار أو مكافآت الأهداف.
