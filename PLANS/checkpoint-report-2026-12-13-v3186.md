# Checkpoint V3.186 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Answer to احمد: what now after similarity was fixed?

Similarity (decision-private) is 9.09% < 15% PASS and held.
Next binding work: family similarity roots (old families still
FAIL, official metric is احمد's decision), seed42 welfare
wallet-poverty root (arrivals dilute purses; income poverty low),
craft-cell founding measurement, owner liquidity months 10-12,
certificate speed, phone proof. This slice took certificate
speed; seed42 diag confirmed the poverty jump lands with the
month-12 arrival wave (adults 18->24, poor 5->11, jobless 1),
so it is a new-arrival purse/timing root, not seat shortage.

## Shipped — certificate speed, exact-preserving

- Job snapshot (`src/game/absenceProduction.ts`): holds job
  references + captured order priceSilver array instead of a
  spread clone of every job on every quiet absence tick. Jobs
  are cloned per chain tick, so before-state objects are never
  mutated; only the shared frozen order's priceSilver can be
  rewritten in place, and that is exactly what is captured.
  jobsEqual compares the same fields and values.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.185: no-tax `cd856a56`,
  welfare `045fff31`; silverDelta 0 both; rerun/resume identical.
- Wallet poverty 13.33% / 19.05% (held); employment
  86.67% / 100%; arrears 0.
- Decision-private similarity **9.09% < 15% PASS** (held).
- Old families still FAIL: path 77.48 / building 60.00 /
  job 33.33 / class 77.66 / outcome 79.04 / overlap 83.03.
- Certificate 40/43; economy not certified. Official metric
  still احمد's decision.

## Tests

- `tests/v3186-cert-speed-test.ts` 5/5, absence-v393 24/24.
- TypeScript clean, build green, version gate V3.186.

## Next

Family similarity roots; seed42 arrival-purse root; craft-cell
founding measurement; owner liquidity months 10-12; certificate
speed; phone proof; S17 staged unpublished. Public V0.06.
