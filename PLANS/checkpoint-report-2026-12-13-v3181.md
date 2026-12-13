# Checkpoint V3.181 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- Chain tick (`src/game/chains.ts`): demolition cleanup only
  allocates the filtered jobs array when a leg actually vanished
  (salvage side effects run for exactly the same invalid legs);
  FIFO earlier-claims sums and loading-congestion count are single
  loops instead of filter/reduce allocations per delivery. Same
  sets, same sums, same order.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.180: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0; rerun/resume identical.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43 (two-cell run; the 3 fails are the similarity
  gates); economy not certified.
- Open goals still do not move these measured numbers (real
  clock / live tick, outside the deterministic harness); whether
  they changed real play remains unmeasured until phone/real play.

## Tests

- `tests/v3181-cert-speed-test.ts` 3/3, `v3180-cert-speed` 5/5.
- TypeScript clean, build green, version gate V3.181.

## Next

Alternative income seats that diverge by path without financing
the shared wheat chain (Instinct: equivalent seats/wages first);
owner liquidity months 10-12; certificate speed; specialist
founding/survival; phone proof; S17 staged unpublished.
Public V0.06.
