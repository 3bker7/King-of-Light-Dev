# Checkpoint V3.182 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- Absence tick (`src/game/absenceProduction.ts`): only the 13
  produced totals are captured in an aligned array instead of
  spreading the whole totals object every tick; trade quantity
  counted by loop instead of reduce; gold snapshot compared by
  loop instead of every-closure. Same values, same deltas.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.181: no-tax `02b1f867`, welfare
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

- `tests/v3182-cert-speed-test.ts` 3/3, `v3181-cert-speed` 3/3,
  `absence-v393` 24/24.
- TypeScript clean, build green, version gate V3.182.

## Next

Alternative income seats that diverge by path without financing
the shared wheat chain (Instinct: equivalent seats/wages first);
owner liquidity months 10-12; certificate speed; specialist
founding/survival; phone proof; S17 staged unpublished.
Public V0.06.
