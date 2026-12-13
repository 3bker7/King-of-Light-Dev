# Checkpoint V3.175 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- Carrier pointer (`src/game/chains.ts`): reserved carriers never
  un-reserve inside a tick, so each preference list's first
  unreserved index only moves forward; the pointer skips exactly
  the citizens the old find() skipped, same choice order.
- Dispatch target cache: the filtered target list per theme set
  is layout-static this tick; cached in storeSlots order and
  copied before the in-place distance sort.
- Theme codes (`src/game/production.ts`): every lawful theme's
  FNV staffing-fingerprint code precomputed once into a plain
  record; unknown forged strings keep the cached-hash fallback.

## Rejected by measurement (not shipped, file restored exactly)

Seed11 no-tax diag, 12 months, baseline private 5 / jobless 2 /
poor 2-of-15:

- Two grant requests/month: identical final state (shop request
  named a month earlier, founded the same month) — capital, not
  the rhythm, binds.
- Self-contribution 65% -> 50%: jobless 5, poor 3-of-16, wheat
  farm died — worse.
- Partner reserve half-plot -> quarter-plot: private 7 and
  jobless 1, but poor 4-of-17 and the mix converged on the food
  chain (decision-private similarity would rise toward ~56%) —
  difference must not be bought by convergence or poverty.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.174: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0; rerun/resume identical.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy not certified. No speed closure
  claimed (contention).

## Tests

- `tests/v3175-cert-speed-test.ts` 6/6, `v3174-cert-speed` 7/7.
- TypeScript clean, build green, version gate V3.175.

## Next

Similarity trade-path seats with real visitor demand or cheaper
founding; owner liquidity months 10-12; certificate speed
(effectiveUsageOf / storeOf / cloneObject dominant); specialist
founding/survival; world-layer server receipts; phone proof;
S17 staged unpublished. Public V0.06.
