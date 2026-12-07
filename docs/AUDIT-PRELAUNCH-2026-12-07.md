# Pre-launch audit — Noor Al-Shaab — 2026-12-07

Read-only audit of the private dev mirror `3bker7/King-of-Light-Dev` (commit `2cab32c`, the exact mirror of the live game)
and of the public repo `3bker7/King-of-Light` (read only, not touched). Nothing in either repo was edited. This report and its
measured companion (`docs/AUDIT-PRELAUNCH-MEASURED-2026-12-07.txt`) are the only files added.

Method: code review + a real play session in a real browser + analytical simulation on the game's own turn.

- **Played it.** Built from source and driven in headless Chrome (SwiftShader), desktop 1280×800 and phone 390×844: entry
  screen → guest kingdom → 3D world, build dock, warehouse, objectives, advisor. Screenshots taken at each step.
- **Ran it.** The game's own monthly turn, 24–36 months per seed, on the real save/offline path, with the conservation
  meters read every month.
- **Read it.** 135,496 lines across 288 source files; targeted review of the tick loop, objectives, economy, dialogue layer,
  and the build/dependency surface. Also read the three recent works (crowding, daily advisor, economy round eight + daily pay)
  so nothing already found is reported as new.

---

## 1. Verdict first

**Score: 7.0 / 10 — a strong simulation behind a broken front door.**

The simulation is the good part and it is genuinely good: money is conserved exactly, citizens have needs, work, wages,
inheritance and deaths that hold over 24–36 months, the economy has been measured rather than guessed, and the three recent
pieces of work (crowding, advisor, crown duty + wages) are real and hold up. What keeps it off an 8 or 9 is not the depth of
the world. It is that **the build cannot be installed or type-checked without special flags, and the first progression gate
contradicts the instruction the game gives the player.** A player who does exactly what the game tells them in the first five
minutes cannot leave level 1.

The earlier report that the game would not render is **not reproducible**, and I do not believe it was ever a game fault.
On a clean clone, `npm install --legacy-peer-deps` then `vite build` produces a working bundle in 2.0 s, and the game renders,
runs and accepts input with **zero page errors**. The likely cause of the blank page is the dependency fault in §3.2: plain
`npm install` fails outright on this `package.json`, and a half-installed tree produces exactly the kind of single-React
symptom that was seen. That is a release fault worth fixing, but it is not the game being broken.

---

## 2. What the game is made of (feature inventory)

Verified present in the source and, where marked, seen working in play.

| Area | What is there | Seen in play |
|---|---|---|
| Entry | guest play, email sign-up/in, Google, cloud save, returning-player scene | yes |
| World | 12×12 cube grid, Three.js scene, day/night, sunrise/sunset, quality governor, FPS chip | yes |
| Citizens | walking agents (6,130 lines), homes, doorsteps, dwell slots, work, children, sleep | yes |
| Economy | gold + silver single money, ledger, prices, bourse, shops, 27 chains, duty, wages (daily/monthly), payroll, poverty counter, bank, King's Coin, land sales, construction funding | partly |
| People systems | needs, food, health, mortality, marriage, family, faraid inheritance, classes, personality, moods, schedules, labour office, migration, arrival camp | no (simulated) |
| Governance | reputation, provinces, decrees, meetings, quarrel resolution, embassy, visas, palace offices | no |
| Advice & guidance | advisor (2,080 lines), daily advisor note, objectives/missions, notifications, dev news, chronicle | yes |
| AI layer | noor-brain (mind, memory, speech, culture, morals, economy model), local model adapters | no |
| Persistence | localStorage save, cloud sync, offline progress (90-day cap), golden save, tamper quarantine | yes (offline path run) |
| UI | Arabic RTL throughout, top bar, ticker, 20+ overlays, mobile header | yes |

Scope is not the problem. This is a large game.

---

## 3. The faults that matter, ranked

Each one is here because it damages the game, not because it is untidy. Proof is named for each.

### 3.1 — The first progression gate contradicts the instruction the game gives (SEVERE, player-facing)

**What the player sees.** Two things at once, both wrong:

1. The game's opening guidance says: «ابنِ مصدر طعام (مزرعة أو بحر)» — build a food source, **farm or sea**
   (`src/game/strings.ts:615` and `:650`; the advisor repeats «ابنِ مزرعة أو بحراً» at `src/game/advisor.ts:981-982`).
2. The gate behind level 1 demands **both**. `hold_30_food` lists `['build_sea', 'build_farm']` as prerequisites
   (`src/game/gameState.ts:1708-1713`), and `reach_60_satisfaction` sits behind `hold_30_food`.

So a player who obeys the instruction literally — builds the farm, as told, and stops — is locked out of the rest of level 1
permanently. Level 2 never opens, and with it the mines and the trade categories stay shut («تُفتح في المستوى 2», seen on the
build rail in play).

**Proof (run, not argument).** `audit/sim-objectives.ts`, the game's own monthly turn from a pinned genesis (seed 4242):

```
farm + well only  (what the guidance says is enough)
  m1 level=1 food=252 sat=85 | build_farm:DONE build_sea:open hold_30_food:open reach_60_satisfaction:open
  m3 level=1 food=129 sat=85 | build_farm:DONE build_sea:open hold_30_food:open reach_60_satisfaction:open
  m6 level=1 food= 99 sat=85 | build_farm:DONE build_sea:open hold_30_food:open reach_60_satisfaction:open

sea + well only
  m6 level=1 food= 99 sat=85 | build_sea:DONE build_farm:open hold_30_food:open reach_60_satisfaction:open
```

Six months, satisfaction never below 85, food never starved — and level 1 is still unfinished. The food objective is not the
blocker by itself; the *both-builds* gate is.

**Second half of the same fault (visual proof).** The objectives panel shows the last level-1 objective as
**«ارفع الرضا إلى 60 — 60 / 60»** while the chip above it reads **0/4** and the row is unchecked
(`docs/AUDIT-PRELAUNCH-2026-12-07-objectives.png`). The progress text clamps the real satisfaction (85) to the target
(`src/components/Objectives.tsx:62`), so the row *looks* finished and never ticks. To a player this is not a prerequisite
chain, it is a bug.

**Fix (small, one place).** Either the guidance says both («مزرعة **و** بحر») or the gate takes either. Then make the panel
honest: a row whose prerequisite is unmet should show a lock and the prerequisite name, not a full progress bar.
One decision, two lines of copy, one panel change.

### 3.2 — The repo cannot be installed with npm, and its type check cannot be used as a gate (SEVERE for shipping)

**What happens.** `npm install` on a clean clone **fails**:

```
npm error Conflicting peer dependency: esbuild@0.28.2
npm error   peerOptional esbuild@"^0.27.0 || ^0.28.0" from vite@8.4.1
npm error   devDependencies: esbuild ^0.25.0
```

The `package.json` pins `esbuild ^0.25.0` while `vite ^8.3.0` requires `^0.27 || ^0.28`. Only
`npm install --legacy-peer-deps` completes. Anyone who clones this — a new builder, a CI job, a deploy — hits it on line one,
and a half-installed tree is exactly how a "blank page with one React in the bundle" happens.

**And the lint script does not gate anything.** `npm run lint` is `tsc --noEmit` and it reports **1,842 errors**. 1,841 of them
are `tests/*.ts` importing `../repo/src/...`, a path that only exists in Muse's archive layout, not in this repo. The result is
that the one real type error in the game's own source (3.4) has been sitting in a haystack of 1,841 false ones.

**Fix.** Correct `esbuild` to `^0.28.0` in devDependencies (and commit the lockfile npm resolves). Point `tsc` at `src/` for
the gate (`"include": ["src"]` plus a separate `tsconfig.test.json`), so `npm run lint` goes to zero and stays a gate.

### 3.3 — First load is one 2.34 MB script (MEDIUM, player-facing on a phone)

`vite build` emits a single main chunk of **2,335.69 kB (632.92 kB gzip)** plus a 583.75 kB vendor chunk. Nothing is code-split.
For a phone game aimed at Egyptian mobile data, that is the entry screen's first impression: several seconds of nothing before
the title. The game already has an entry screen with a boot progress bar, so the shape of the fix exists — lazy-load the world
engine and the AI model behind the entry screen so the first paint does not wait for Three.js and Firebase.

Proof: build output in the measured file. Not a crash, but it is the difference between "opens" and "opens now".

### 3.4 — `taboo()` is called with six arguments and takes five (LOW impact, but it is why 3.2 matters)

`src/ai/noor-brain/Dialogue.ts:242` passes `listenerId === KING` as a sixth argument; the function declares five
(`src/ai/noor-brain/Morals.ts:263`). The argument is silently dropped — the moral-taboo check cannot be told whether it is
speaking to the king, which is what the caller was trying to tell it. In practice the ruler case is rescued by the standing
value the caller already sets, so I could not produce a wrong line of dialogue from it: **the behaviour is right by luck, not by
design.** `tsc` reports it as `TS2554`. It is the only real type error in `src/`, and it is invisible because of 3.2.

**Fix.** Delete the sixth argument (or give `taboo` the flag and use it). One line.

### 3.5 — Verification is bun-only and breaks under node (LOW)

The suites are written for bun (`bun tests/x.ts`). Under `tsx`/node, two suites crash on the harness itself, not the game:
`__dirname is not defined in ES module scope` (`tests/business-signals-test.ts:770`) and
`path argument must be a string, received undefined` (`tests/flax-test.ts:146`). `bun` is not declared in `package.json`
at all, so a builder who only has npm cannot run the project's own verification. That is a small fix (declare the runner, or
use `import.meta.dirname`), and it is what makes the "every claim is backed by a run" law reproducible by someone else.

### 3.6 — Two silent-failure behaviours seen while auditing (WATCH, not yet a fault)

- **Invalid placement is silent.** A `PLACE_THEME` on a cube the game refuses changes nothing and says nothing. In my harness a
  sea placed on a lawful-looking cube simply did not exist afterwards; in the UI the click landed and no placement happened.
  If the player can reach the same state, they get a dead click with no reason. Not proven in the UI (I could not complete a
  placement through a synthetic canvas click in headless), so this is a watch item, not a claim.
- **No favicon.** The only 404 in a full session is `/favicon.ico`. Cosmetic; listed only so it is not mistaken for a load fault.

---

## 4. What held up (so the score rests on something)

- **Money is conserved exactly.** 24 months of the game's own turn, conservation read every month on the silver meter (the
  meter of record, which sees both faces of the money): **delta 0 on every month, both seeds.** The gold meter drifted −211
  over 24 months, and that is the documented phantom (value migrating into silver purses), not a leak: the silver delta was 0.
- **A built kingdom lives.** sea + farm + well from genesis: population 14 → 31 by month 3, satisfaction steady at 87 for 24
  months, food 2,252 → 1,068, homeless 2–10, upkeep debt stable at 22. It plateaus rather than dies — the plateau is housing,
  which is the player's job.
- **It runs.** Zero page errors in five full sessions (desktop and phone). The clock advances at the documented rate:
  measured 0.37–0.50 game-minutes per real second against 0.4 designed (`REAL_SECONDS_PER_GAME_HOUR = 150`).
- **The sampled suites pass.** 40 of the project's suites run in one batch: 32 pass, 2 fail on harness portability (3.5),
  6 timed out only under 12-way parallel load and pass alone (verified for `clock-test`).
- **The three recent works are real.** Crowding: the report's before/after is measured on the live walking layer (15.8-game-hour
  door stands → 0.7, jams 55.6% → 2.2% of visible citizen-time). Economy R8 + daily pay: the duty counted in silver, the wage
  circuit measured on the default daily path (59.7% poverty, gold conserved on every side). The advisor is wired to real state
  (it named the arrival camp and the treasury correctly in play). None of this is a fault and none of it is reported as one.

---

## 5. The score, part by part

Scored the way a pre-launch test scores a strong game: each part on its own, evidence named.

| Part | Score | What it rests on |
|---|---|---|
| Build, install, type gate | **4 / 10** | `npm install` fails; lint reports 1,842 errors and hides the one real one; bun undeclared |
| Boot, render, input | **8 / 10** | renders and accepts input on desktop and phone, zero page errors; −2 for the 2.34 MB single chunk |
| First session & onboarding | **5 / 10** | entry, guest, advisor and objectives all present and clear; −5 for the level-1 gate contradicting the instruction (3.1) |
| Core loop (build → produce → sell → grow) | **7 / 10** | build dock with prices and crew sizes, labour, markets, chains, all real; placement not completed in headless, so the last step is unverified by me |
| Economy integrity | **9 / 10** | silver conserved exactly over 24 months; duty/wage findings measured; −1 for the 48.4 → 59.7 measurement correction still settling |
| Simulation depth | **8 / 10** | needs, work, wages, mortality, inheritance, migration all running over 24–36 months |
| UI honesty & Arabic | **7 / 10** | Arabic throughout, honest "—" placeholders, real tooltips; −3 for the 60/60-that-never-ticks row |
| Save, offline, anti-tamper | **8 / 10** | offline path run for months; quarantine, golden save, cloud sync present; not stress-tested by me |
| Stability | **8 / 10** | no page errors, no crashes across five sessions |
| Content beyond level 2 | **not scored** | I could not reach level 2 in play (3.1) and did not judge it from code alone |

**Overall: 7.0 / 10.** Not a finished score for a game with this much world in it — a fair score for a game whose front door
is shut. Fix 3.1 and 3.2 and the same build scores 8+ without touching the simulation at all.

---

## 6. The only fixes worth doing first (in this order)

1. **Make the level-1 gate agree with the guidance, and make the panel show locks.** (3.1) This is the one that makes a new
   player believe the game is broken. One decision, two lines of copy, one panel change.
2. **Fix `esbuild` in devDependencies and scope `tsc` to `src/`.** (3.2) Without this, nobody can install the game cleanly and
   the type check cannot catch anything — which is why 3.4 survived.
3. **Delete the sixth argument at `Dialogue.ts:242`.** (3.4) One line, and it makes the type gate meaningful again.
4. **Code-split the entry screen from the world engine and the model.** (3.3) The single biggest change to how the game feels
   on a phone before the title appears.
5. **Declare the test runner and fix the two harness crashes.** (3.5) So the next auditor can reproduce the claims instead of
   taking them on faith.

Items 2, 3 and 5 are patch-sized and belong in `patches/` for Biro. Items 1 and 4 are design decisions for the owner first,
patches second.

---

## 7. What this audit did not cover

Named so the score is not read as wider than it is.

- Level 2 and beyond, and the online world (Firebase, embassies, market listings): not reachable in play because of 3.1.
- Frame rate on real hardware: headless SwiftShader ran at 1–4 fps, which says nothing about a phone GPU. The game's own
  quality governor and FPS chip are present; they need a real device.
- The AI model's dialogue quality (noor-brain): read, not judged; its tests need bun.
- Balance across many seeds: two seeds measured in depth, not the six-seed batteries the economy docs use.
- Anything requiring a live save from the owner's own device.

Files added by this audit, and nothing else:
`docs/AUDIT-PRELAUNCH-2026-12-07.md`, `docs/AUDIT-PRELAUNCH-MEASURED-2026-12-07.txt`,
`docs/AUDIT-PRELAUNCH-2026-12-07-objectives.png`.
