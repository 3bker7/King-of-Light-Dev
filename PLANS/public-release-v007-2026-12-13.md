# Public release V0.07 — 2026-12-13

Owner order (احمد, 2026-12-13 22:59 EET): «عاوزك ترفع اخر اصدار على الجمهور».

- Source: development **V3.193**, dev commit
  `61c7fc34c04ce7db80f239c8165016eaecba2325` (3bker7/King-of-Light-Dev).
- Target: 3bker7/King-of-Light `main`, previous public V0.06
  (`d5ba1e39a41c1b9296b5d906d8d51ee4ef5d7c15`).
- Method: full game-file snapshot in 7 helper-verified chunks
  (679 files: `src/`, `public/`, `index.html`, root config,
  `firestore.rules`, `scripts/`, `tests/`, `SYNC-LOG.md`), stamp
  `V0.07` in `src/game/updateGuard.ts` (index stamp build-injected),
  landed in final chunk. Chunk commits: `6c2b39c`, `232f1ef`,
  `d468701`, `7605d78`, `46f1cd4`, `a9abfe0`, final `7e6ead2`.
- Excluded dev-only: NoorBrain except the 15 runtime-imported economy
  modules under `src/ai/noor-brain/economy/` (imported by
  `src/game/economyRuntime.ts`, required to build/run),
  `tests/noor-brain-*`, `docs/`, `tmp/`, `patches/`, `sandbox-tests/`,
  `economy/`, `sim-battery/`, `traces/`, `corpus/`, `PLANS/`, `AI-LOG/`.
- Pre-push gates on the stamped staging tree: `npm run build` green,
  version-gate «إصدار V0.07», `tsc --noEmit` clean. SHA-256 manifest
  of all 679 staged files recorded locally
  (`king-of-light-v007-manifest.json`); every chunk push
  helper-verified against the branch ref.
- Live verify: helper auto live-check PASS — Cloudflare bundle
  `assets/index-PQBlkdzs.js` → `assets/index-BpGUp5wC.js`;
  `check-live-bundle --once --expected assets/index-BpGUp5wC.js` PASS
  on https://nourelsh3b.pages.dev. (Text-fetch crawl may still show
  the pre-push V0.06 stamp until it refreshes.)
- Save/Firebase data from V0.06 migrates automatically on first
  sign-in; no data reset.
- Honest state carried into public: economy **not certified**
  (certificate 40/43 seed11), decision-private similarity 9.09%
  (old families still fail; official metric احمد's decision),
  seed42 welfare wallet poverty 45.83% open, phone proof of newest
  features (material four routes, no-fake-satisfaction, black-screen
  fix) still owed on احمد's device.
