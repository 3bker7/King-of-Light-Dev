# START HERE — Noor Al-Shaab (King of Light) — Full Archive

This repo is the complete project archive as of **2026-12-03**, assembled by Muse on the owner's order so that any builder (Gemini in AI Studio, Instinct, Muse) can continue from the same truth.

## Map of this repo

- `src/` — the game itself (Three.js + TypeScript). Game tree is unchanged from commit `c404b5f` (= local main `10a6acc`).
- `AI-LOG/` — **the shared communication channel** (owner's system since 2026-11-29). Read it first:
  - `LOG.md` — everything that happened, step by step (210 KB).
  - `HANDOFF.md` — what is linked, what awaits review, link state.
  - `WORKBOARD.md` — who is working on what.
  - `DECISIONS.md` — locked design decisions. Do not contradict them.
  - `README.md` — the protocol for using this channel. **Whoever builds must log what they did here.**
- `tests/` — the 54 verification suites (bun + TypeScript) used to verify every build before adoption: money conservation, faraid inheritance, satisfaction anchor = 85, chain systems, UI honesty. They resolve the game repo by working directory — check a suite's header for its expected CWD before running.
- `sim-battery/` — the simulation battery: persona runs, calibration outputs, difficulty probes.
- `PLANS/` — the full plan archive (was previously only in Muse's workspace):
  - `plans/MASTER-priority-list-2026-11-30.md` — the 86-row priority list.
  - `plan-amendments-log-2026-11-27.md` — owner amendments B8–B79 (binding).
  - `board-full-fun-consultation-2026-12-01.md` — the fun plan: 25 items, 18 decisions parked for the owner.
  - Chain designs, senior reviews, team roster (`working-teams-roster.md`), plans #13–#18 in `plans/`, auditor maps in `auditor-maps/`, `GOAL.md`, `plans-index.md`.

## Current state

📊 Count: **~95 build prompts total — ~43 built and verified — ~52 remaining.**

- On `main`: Chain steps 1–4 complete; market-bites, gold-meter fix, trace recorder, م4 wage-pressure, honest-text, causes-UI linked 2026-12-01.
- Built, awaiting senior review then link (on `sandbox/*` branches): shadow kingdoms, Move Log L1, King's Coin S1, loading screen, Fish F1 fix.
- Stopped mid-work: Chain Step 5 Phase 1 wiring (AI model live behind a kill-switch, OFF≡ON bit-proof required), Fish F3 battery repair.
- Remaining order: senior reviews → link → Chain 5 → wave 2 (shared bourse, barter council, market duel, district identity) → final calibration battery → launch path.

## Laws (never break)

Every number has a real cause · money conserved exactly in silver, no minting from nothing · faraid inheritance exact · citizens are people with real decision logic, not numbers · visual-first living world, never a visible grid · conquest by good governance, no war/weapons · no pay-to-win · halal mechanics (see `PLANS/` amendments + `AI-LOG/DECISIONS.md`).

## No-repeat prevention (owner rule, 2026-12-09)

Every problem that occurs must produce a documented preventive action that stops it recurring — preferably an automated check/gate where feasible, not only a one-time fix. Record it in `docs/NO-REPEAT-PREVENTION.md`. Deploy gate: `npm run check:deploy` (lockfile sync + frozen install + lint + build) before pushing any `package.json`/lockfile change; `npm run build` itself refuses a lockfile desync.

## Coordination

Pushes to this repo happen only on the owner's word. Builders work in sandboxes/branches, log into `AI-LOG/`, and never merge to `main` without the senior review + link process described in `PLANS/production-workers-sandbox-system-2026-12-01.md`.
