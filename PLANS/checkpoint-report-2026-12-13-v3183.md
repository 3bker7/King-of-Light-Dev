# Checkpoint V3.183 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — alternative income seats, similarity down, poverty held

- Unmet-food signal (`src/game/businessSignals.ts`): stocked crops
  + standing broker shop + no wheat/mill/bakery chain standing and
  no flour/bread output means food exists and is purchasable, so
  the recorded gap is income, not production. A materially
  trade-dominant kingdom names `cotton_farm` — exactly
  `wheat_farm`'s seats and wage (2 workers, 10 gold), feeding the
  weaver chain in its own trade kind — instead of copying the
  sustenance kingdom's wheat chain (Instinct: equivalent
  seats/wages first). True shortage (no crops, no broker, or a
  standing chain link) still names bakery/mill/wheat.
- Measured seed11 no-tax: cotton founded month 10 in wheat's
  place; private mix cotton/flax/shop x3 instead of
  wheat/flax/weaver/shop x2.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints: no-tax `cd856a56` (changed, real behaviour),
  welfare `045fff31` (identical); silverDelta 0 both;
  rerun/resume identical.
- Wallet poverty 13.33% / 19.05% (unchanged); employment
  86.67% / 100%; arrears 0.
- Decision-private similarity 27.27% -> **9.09% < 15% PASS**
  (only the shared shop overlaps now).
- Old families still FAIL: path 77.48 / building 60.00 /
  job 33.33 / class 77.66 / outcome 79.04 / overlap 83.03.
- Certificate 40/43 (the 3 fails are the similarity-family
  gates); economy not certified. Official metric still احمد's
  decision; no compliance claimed on decision-private alone.
- Open goals still do not move these measured numbers (real
  clock / live tick, outside the deterministic harness).

## Tests

- `tests/v3183-income-seats-test.ts` 6/6,
  `v3160-offpath-alternative` 5/5.
- TypeScript clean, build green, version gate V3.183.

## Next

Craft-path equivalent income seats; family similarity
(path/class/outcome/overlap) roots; owner liquidity months
10-12; certificate speed; specialist founding/survival; phone
proof; S17 staged unpublished. Public V0.06.
