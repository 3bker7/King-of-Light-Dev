# Checkpoint V3.178 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- `numericMapEqual` (`src/game/absenceProduction.ts`): single
  keys array for the common all-defined equal-length case
  (warehouse/stores/totals compared every quiet absence tick).
  Equal length + every a-value defined and matched in b proves b
  has no extra defined key. Any undefined in a falls back to the
  exact defined-count comparison, so `{a:1,b:undefined}` still
  equals `{a:1}`.
- Seed11 welfare certificate cell 71.1s under contention
  (V3.177 read 65.6s); no speed closure claimed.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.177: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0; rerun/resume identical.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy not certified.

## Tests

- `tests/v3178-cert-speed-test.ts` 3/3, `v3177-cert-speed` 5/5,
  `absence-v393` 24/24.
- TypeScript clean, build green, version gate V3.178.

## Next

Similarity trade-path seats with real visitor demand (hotel
serving traveling merchants paid from finite neighbor purses) or
cheaper founding; owner liquidity months 10-12; certificate
speed (computeStaffing / jobsEqual dominant); specialist
founding/survival; world-layer server receipts; phone proof;
S17 staged unpublished. Public V0.06.
