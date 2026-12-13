# Checkpoint V3.185 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- `freeUnitsFor` (`src/game/chains.ts`): store/inbound read once
  (was 3x each plus a re-read inside `effectiveUsageOf`);
  effective usage computed inline over the already-read objects
  with the identical physical loop. Broker reserve, capacity
  law and arithmetic unchanged.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.184: no-tax `cd856a56`,
  welfare `045fff31`; silverDelta 0 both; rerun/resume identical.
- Wallet poverty 13.33% / 19.05% (held); employment
  86.67% / 100%; arrears 0.
- Decision-private similarity **9.09% < 15% PASS** (held).
- Old families still FAIL: path 77.48 / building 60.00 /
  job 33.33 / class 77.66 / outcome 79.04 / overlap 83.03.
- Certificate 40/43; economy not certified. Official metric
  still احمد's decision; no compliance claimed on
  decision-private alone.
- Seed42 same slice (declared): decision-private 9.09%;
  wallet poverty 27.27% / 45.83%, income poverty 9.09% / 4.17%;
  certificate 39/43. Welfare wallet poverty on seed42 is an
  open root (arrivals dilute purses while income poverty stays
  low) — not hidden, not fixed by this slice.
- Open goals still do not move these measured numbers (real
  clock / live tick, outside the deterministic harness): the
  goals changed player linkage/rewards, not yet measured
  similarity or poverty.

## Tests

- `tests/v3185-cert-speed-test.ts` 4/4,
  `v3184-craft-income-seats` 9/9.
- TypeScript clean, build green, version gate V3.185.

## Next

Family similarity roots; seed42 welfare wallet-poverty root;
craft-cell founding measurement (sheep capital 55 vs wheat 30,
specialist difficulty intentional); owner liquidity months
10-12; certificate speed; phone proof; S17 staged unpublished.
Public V0.06.
