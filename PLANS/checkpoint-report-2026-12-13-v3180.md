# Checkpoint V3.180 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- `computeStaffingUncached` (`src/game/production.ts`): nested
  numeric maps for private-worker counts instead of a
  template-string key per private worker / private slot; the two
  building slots are walked by index instead of allocating a slots
  array with two entry objects per player cube; private-owner set
  and eligible-worker count are built by direct loops instead of
  map/filter allocations. Same counts, same slot order (0 then 1),
  same candidates, same staffing result.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.179: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0; rerun/resume identical.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43 (two-cell run; the 3 fails are the similarity
  gates); economy not certified.
- Open goals (V3.167–V3.172) still do not move these measured
  numbers: they run on the real clock / live tick, outside the
  deterministic certificate harness, so similarity and poverty in
  this measurement are unchanged by them. Real-player effect
  remains unmeasured until phone/real play.

## Tests

- `tests/v3180-cert-speed-test.ts` 5/5, `v3179-cert-speed` 3/3.
- TypeScript clean, build green, version gate V3.180.

## Next

Alternative income seats that diverge by path without financing
the shared wheat chain (Instinct: equivalent seats/wages first);
owner liquidity months 10-12; certificate speed; specialist
founding/survival; phone proof; S17 staged unpublished.
Public V0.06.
