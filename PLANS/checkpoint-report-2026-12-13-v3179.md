# Checkpoint V3.179 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- `jobsEqual` (`src/game/absenceProduction.ts`): direct named-field
  comparison of every TransportJob field plus order payer/payee/
  priceSilver, instead of allocating Object.keys arrays for every
  job on every quiet absence tick.

## Rejected by measurement (not shipped, files restored)

Instinct's decomposition stands: decision-private similarity is
wheat farm + shop; removing wheat raises poverty unless equivalent
income seats exist first. Two alternative-seat attempts measured
seed11/12mo and rejected:

- Cafe founding signal (recorded demand >=4) + drink margin
  valuation + daily dining + cheaper cafe (90->45): cafe founded
  in BOTH cells, similarity 27.27% -> 36.67%, no-tax wallet
  poverty 13.33% -> 17.65%. Root found: drink/meal have no bourse
  price, so the margin law valued cafe output at 0 and always
  redirected its signal upstream; leisure prices (drink 4 silver,
  1 visit/month, cap 20) cannot pay a 12-gold wage.
- Cheaper hotel (120->45, 3->2 workers): hotel founded only in
  trade-dominant no-tax, similarity 25.76%, employment 94.12%,
  but wallet poverty 29.41% (owner illiquid, no guest income).
  Adding merchant guest nights paid from finite neighbor purses
  (50 silver/night, bounded by staffed capacity and border units)
  let the owner fund a mill instead of the weaver: similarity
  42.42%, poverty 17.65%. Rejected; alternative seats must not
  finance convergence.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.178: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43 (two-cell run); economy not certified.

## Tests

- `tests/v3179-cert-speed-test.ts` 3/3, `absence-v393` 24/24.
- TypeScript clean, build green, version gate V3.179.

## Next

Alternative income seats that diverge by path without financing
the shared wheat chain; owner liquidity months 10-12; certificate
speed; specialist founding/survival; phone proof; S17 staged
unpublished. Public V0.06.
