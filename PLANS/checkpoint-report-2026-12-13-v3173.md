# Checkpoint V3.173 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- Absence unchanged-detection (`src/game/absenceProduction.ts`):
  direct equality with early exit replaces the dual-hash snapshot
  of warehouse/stores/totals/jobs/gold on every quiet absence tick
  (hashPair/cnWalk were ~8% of the seed11 welfare CPU profile).
  Before-state objects are never mutated by a tick (warehouse
  cloned by production+chain, stores copy-on-write through the
  storeOf door, totals cloned, jobs cloned); the one shared nested
  object, a job's frozen order whose priceSilver can be rewritten
  in place, is cloned in the snapshot. A false "changed" only runs
  the next tick normally; a false "unchanged" cannot occur, so
  event jumps stay proven.
- Welfare profile cell ~89s -> ~72s; cert welfare cell 83.3s ->
  79.3s under contention. No speed closure claimed.

## Rejected by measurement (not shipped, file restored exactly)

- Grand market as first-of-family trade depth instead of a second
  shop (seed11 no-tax diag): never requested — founder capital
  cannot carry the 260-gold cost — and removing the shop-duplicate
  signal worsened the trajectory (poor 3/19, jobless 4, wheat farm
  died month 11, unmet food 23). Hotel stays uneconomic locally:
  3 wages (~39 gold/mo) vs rare 15-gold stays gated at wealth
  150-320 with a 5% monthly chance. Trade-path seats need visitor
  demand or cheaper founding, not a signal rename.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.172: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy not certified.

## Tests

- `tests/v3173-cert-speed-test.ts` 10/10 (no hash snapshot, order
  cloned, inputs unmutated, skipped hour == per-second hour
  warehouse/stores/totals/gold, skipping engaged 3226 ticks).
- `tests/absence-v393-test.ts` 24/24, `v3166-cert-speed` 14/14.
- TypeScript clean, build green, version gate V3.173.

## Consultants

Instinct task sent via Telegram from احمد's named account only;
Instinct asked for احمد's personal confirmation and a GitHub link
+ full report to understand before starting — parent is sending
that. Nothing from Instinct inspected/linked yet. ChatGPT/Gemini
content still reaches this agent only as inspect notices.

## Next

Similarity trade-path seats with real visitor demand or cheaper
founding; owner liquidity months 10-12; certificate speed (chain
tick dominant); specialist founding/survival; world-layer server
receipts; phone proof; S17 staged unpublished. Public V0.06.
