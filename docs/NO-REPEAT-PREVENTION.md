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

## Template for the next problem

1. Name the problem and its proven cause.
2. Fix it once.
3. Add the smallest documented preventive action — an automated
   check/gate where feasible — and record it here.
4. Prove the check fails on the old state and passes on the new one.
