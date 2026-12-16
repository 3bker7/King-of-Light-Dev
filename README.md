# Noor Al-Shaab — نور الشعب (King of Light)

A persistent, visual-first economic-conquest kingdom game: citizens
with real needs and logic, production chains from raw material to
finished product, a live bourse, and kingdoms that genuinely depend
on each other through specialization and trade. Conquest is by good
governance. The game is free for everyone; gold, resources and power
are never sold (no pay-to-win — see `SECURITY.md`).

This repository is the whole game — client, game logic, the
NoorBrain citizen model, tests and design/audit documents — not
only the AI model an older version of this README described.

## Run it

Requires Node 24 (pinned in `.nvmrc`; `engines` allows >=22.12 <25).

```sh
npm ci          # frozen install; lockfiles must stay in sync
npm run dev     # Vite dev server on port 3000
npm test        # curated, exit-code-honest test suite (local gate)
npm run lint    # tsc --noEmit
npm run build   # lock-sync + import-closure gates, Vite build, version gate
```

`npm run test:legacy` runs every `tests/*-test.ts`. It is **not
green**: many legacy files assert superseded game law (most visibly
the old fresh-kingdom satisfaction anchor of 85 — current law has no
fake floor, a fresh kingdom starts at satisfaction 1 until it has a
real food/water source; see
`tests/aud06-fresh-kingdom-anchor-test.ts`). Legacy failures are
reported, never hidden or mass-rewritten; a legacy file joins the
curated suite in `scripts/run-tests.mjs` only after it passes
against current law. Some legacy files also print internal failures
while exiting 0 — those are excluded from the curated set for that
reason.

## Layout

- `src/App.tsx`, `src/components/` — React UI (menus, panels, HUD).
- `src/game/` — game logic: state/reducer, economy, chains, citizens,
  needs/satisfaction, save/hydration, objectives, version guard.
  `GAME_VERSION` in `src/game/updateGuard.ts` is the one game-version
  source of truth (the `package.json` version is not the game version).
- `src/world3d/` — Three.js world rendering, buildings, people agents.
- `src/net/` — Firebase/cloud sync, shared world, bourse transport.
- `src/ai/noor-brain/` — the citizen model; each file is one layer
  (who a person is, what he remembers, what he wants, how he speaks)
  and carries its research at the top. `data/` holds its tables,
  `parked/` holds measured work that did not beat what is shipped.
- `tests/` — 400+ standalone checks, run with `tsx` via
  `scripts/run-tests.mjs` (curated default, `--all` for legacy,
  substring filters, `--report=path.json`). `tests/audit/` holds
  red-team probes and simulations.
- `scripts/` — test runner plus the no-recurrence gates: lock sync,
  import closure, live-bundle check, version gate/bump.
- `docs/` — design documents and audits, including
  `docs/audits/2026-12-14-collected-audit-reports-and-no-recurrence.md`
  (AUD-01…AUD-24 with causes, fixes and prevention rules).
- CI — **not published yet**: there is no
  `.github/workflows/ci.yml` on `main`, so no CI runs on push/PR.
  The curated suite is a local gate (`npm test`, plus
  `npm run lint` and `npm run build`) until a workflow is actually
  published and seen running; only then may this README claim CI.
  A ready-to-publish workflow is prepared at `docs/ci/ci.yml`
  (frozen `npm ci`, curated suite, gated build, release dry check,
  read-only token, no secrets); publishing it needs a token with
  Workflows permission or the GitHub web UI — see `docs/ci/README.md`.

## Rules of the house

- Every claim in a document is backed by a run, a source, or an
  explicit note that it is a design choice, not a measured result.
  Nothing is tuned to raise a pass rate, and a change that gains on
  one thing by losing on another is not a gain.
- A push that changes game law updates its tests and documentation
  in the same push. A red local test run blocks claiming a
  slice closed (and a red CI run will too, once CI is published).
- Known dependency debt (AUD-22): `@google/genai`, `dotenv`,
  `express`, `motion`, `autoprefixer`, `esbuild` (direct) and
  `@types/express` have no imports in `src/`, `tests/`, `scripts/`
  or the Vite config. They are not yet removed because removal must
  regenerate both lockfiles in a clean checkout and pass a frozen
  install — do that as its own verified change, not by hand-editing
  lockfiles.
- **License: undecided.** There is no LICENSE file yet; choosing one
  is the owner's decision. Until then, no rights to copy, modify or
  redistribute are granted. See `SECURITY.md`.
