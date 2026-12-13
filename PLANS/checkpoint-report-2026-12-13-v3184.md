# Checkpoint V3.184 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — craft-path equivalent income seats

- Unmet-food signal (`src/game/businessSignals.ts`): V3.183 gave a
  materially trade-dominant kingdom cotton_farm income seats
  (wheat's exact 2 workers / 10 gold) when stocked crops + a
  standing broker shop prove the gap is income, not production.
  V3.184 completes the equal-paths triangle: a materially
  craft-dominant kingdom names sheep_pasture — also exactly
  wheat_farm's seats and wage (2 workers, 10 gold), wool feeding
  the weaver in its own craft kind. Sustenance keeps the wheat
  chain; true shortage (no crops, no broker, standing chain
  link) still names bakery/mill/wheat. No path copies another
  path's chain to pay its people; no path gets extra seats/wages.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.183: no-tax `cd856a56`,
  welfare `045fff31`; silverDelta 0 both; rerun/resume identical.
  (Seed11 pair is trade vs sustenance; the craft branch is
  unit-proven, not yet founded in a measured cell — declared.)
- Wallet poverty 13.33% / 19.05% (held); employment
  86.67% / 100%; arrears 0.
- Decision-private similarity **9.09% < 15% PASS** (held).
- Old families still FAIL: path 77.48 / building 60.00 /
  job 33.33 / class 77.66 / outcome 79.04 / overlap 83.03.
- Certificate 40/43 (3 fails are similarity-family gates);
  economy not certified. Official metric still احمد's decision;
  no compliance claimed on decision-private alone.
- Open goals still do not move these measured numbers (real
  clock / live tick, outside the deterministic harness).

## Tests

- `tests/v3184-craft-income-seats-test.ts` 9/9,
  `v3183-income-seats` 6/6.
- TypeScript clean, build green, version gate V3.184.

## Next

Family similarity (path/class/outcome/overlap) roots; craft-cell
founding measurement (sheep capital 55 vs wheat 30); owner
liquidity months 10-12; certificate speed; specialist
founding/survival; phone proof; S17 staged unpublished.
Public V0.06.
