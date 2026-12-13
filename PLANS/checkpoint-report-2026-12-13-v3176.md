# Checkpoint V3.176 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- Absence jump (`src/game/absenceProduction.ts`): one pass fills
  the three progress mirrors (was three map callbacks per tick),
  and the jump copy touches only cubes that actually gained
  progress (sparse slice + replace) instead of mapping every
  cube with template-string delta lookups. Unchanged cubes keep
  object identity; changed cubes spread identically; a
  progress-only chain delta still marks its cube, matching the
  old full-map result.
- Profile seed11 no-tax diag: absence jump map was ~10% self
  time; diag wall 13.7s -> 9.8s (contention caveat, no speed
  closure claimed).

## Rejected by measurement (not shipped, file restored exactly)

- First-cafe leisure signal from eligible citizens (wealth>=30,
  age>=15, count>=4, no cafe/hotel/restaurant): the current
  signal needs leisureRevenue>0 with no venue, which is near
  dead. Seed11 no-tax diag final state identical (private
  shop2/flax/weaver/wheat, poor 2-of-15, jobless 2) — the
  signal never became a founded request; founder capital /
  request priority binds, not signal absence alone.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.175: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0; rerun/resume identical.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy not certified.

## Tests

- `tests/v3176-cert-speed-test.ts` 5/5, `v3175-cert-speed` 6/6,
  `absence-v393` 24/24.
- TypeScript clean, build green, version gate V3.176.

## Next

Similarity trade-path seats with real visitor demand or cheaper
founding; owner liquidity months 10-12; certificate speed
(dispatchFlow / computeStaffing / numericMapEqual dominant);
specialist founding/survival; world-layer server receipts;
phone proof; S17 staged unpublished. Public V0.06.
