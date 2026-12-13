# Checkpoint V3.177 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- `dispatchFlow` (`src/game/chains.ts`): ~35 flows are named every
  chain tick and most source themes do not stand in a given
  kingdom; the flow now returns before the cache-key join and
  target filter when no source slot stands. Single-theme target
  keys skip the join; a 0/1-target list needs no copy before the
  sort, and the dispatch loop never mutates the list it iterates.
- `sortByDistance`: a 0/1-entry list is already in distance
  order; the score Map and effective-usage reads (pure, no side
  effects) are skipped for it. Most dispatch target lists are
  singletons.
- Seed11 welfare certificate cell 82.1s (V3.176) -> 65.6s;
  no-tax 9.7s -> 9.4s (contention caveat, no speed closure
  claimed).

## Rejected by measurement (not shipped, file restored exactly)

- Standing-private chain-completion exemption in the dominant-
  family signal filter (`businessSignals.ts`): allowing the
  missing consumer of a standing private upstream through the
  trade filter (seed11 no-tax private weaver + flax, no
  clothing_factory) changed nothing — fingerprints identical,
  private mix unchanged. Founder capital / request priority
  binds, not signal absence alone. Same root as the V3.173
  grand-market and V3.176 cafe rejections: trade-path seats need
  real visitor demand or cheaper founding, not a signal rename.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.176: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0; rerun/resume identical.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy not certified.

## Tests

- `tests/v3177-cert-speed-test.ts` 5/5, `v3176-cert-speed` 5/5.
- TypeScript clean, build green, version gate V3.177.

## Next

Similarity trade-path seats with real visitor demand (hotel
serving traveling merchants paid from finite neighbor purses) or
cheaper founding; owner liquidity months 10-12; certificate
speed (computeStaffing / numericMapEqual dominant); specialist
founding/survival; world-layer server receipts; phone proof;
S17 staged unpublished. Public V0.06.
