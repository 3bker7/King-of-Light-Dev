# No-repeat prevention

Owner rule (احمد, 2026-12-09): **every problem that occurs must produce a
documented preventive action that stops it recurring** — preferably an
automated check/gate where feasible, not only a one-time fix. Keep the
action small enough that it never slows delivery.

## Incident: Cloudflare Pages served a stale bundle (2026-12-09)

- Cause: `package.json` moved `esbuild` to `^0.28.0` while `bun.lock`
  still recorded `^0.25.0`. The frozen install on Cloudflare Pages
  failed, so the previous successful bundle stayed live while newer
  fixes were already pushed. Owner phone tests then measured the old
  build, not the fixes.
- One-time fix: regenerated `bun.lock` in the same change and verified
  the live bundle name changed.
- Preventive action (automated):
  - `scripts/check-lock-sync.mjs` fails when any dependency spec in
    `package.json` differs from `bun.lock` or `package-lock.json`.
  - `npm run build` runs that check first, so a desync cannot build.
  - `npm run check:deploy` runs lock sync + `bun install
    --frozen-lockfile` + lint + build. Run it before pushing whenever
    `package.json` or a lockfile changes.
  - After any push, verify the live bundle actually changed before
    asking the owner to retest; a push alone is not live proof.

## Incident: citizen collisions + blurry low tier (2026-12-09)

- Cause: separation reacted inside 1.6u with a 1.3u/s offset cap, so
  bodies visually met before the offset opened; low tier also stacked
  DPR 1.0 with a 0.9 viewport shrink, compounding blur at 40 FPS.
- Fix: personal space 1.45u, separation sensed at 1.75u with a faster
  lawful offset, earlier non-freezing yield, stronger close steering;
  low tier keeps 1.15x resolution and full viewport, medium 1.5x,
  emergency floor 0.85 viewport. Texture anisotropy raised to 8.
- Preventive action (automated): `tests/collision-quality-test.ts`
  simulates head-on and standing-citizen passing at 40 FPS (clearance
  plus continued travel) and pins minimum resolution/viewport floors.
  Run it with the adaptive/building/perf probes before pushing any
  movement or quality-tier change. Record frame time/FPS and the
  building-contrast probe result before adopting such a change
  (Gemini diagnosis, 2026-12-09; image generation was rate-limited).
  Measured here (desktop, not phone proof): farm60 frame 0.510ms vs
  0.515ms base, overlap 24.8 vs 26.8 pair-sec, contact 54.0 vs 59.1,
  exact stacks 0.0 vs 7.1; building-design contrast probe 18/18.

## Template for the next problem

1. Name the problem and its proven cause.
2. Fix it once.
3. Add the smallest documented preventive action — an automated
   check/gate where feasible — and record it here.
4. Prove the check fails on the old state and passes on the new one.
