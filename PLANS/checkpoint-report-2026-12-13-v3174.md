# Checkpoint V3.174 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — certificate speed, exact-preserving

- Loss-law memo (`src/game/chains.ts`): verdicts keyed by theme
  with a [mid, broker] pair instead of a template-string key
  allocated per call (chainCycleLossMaking ~2.3% self time in the
  seed11 welfare profile despite the V3.159 memo). Same verdicts,
  same bypass for custom brokerPrice.
- Rejected before shipping: staffing identity cache keyed by
  cubes/citizens array references — same arrays can be mutated in
  place between calls (job assignment), so identity cannot prove
  staffing inputs unchanged. Reverted exactly; fingerprint cache
  stays the exactness door.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.173: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta 0; rerun/resume identical.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0.
- Decision-private similarity 27.27% > 15% FAIL; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome
  78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy not certified. No speed closure
  claimed (contention).

## Tests

- `tests/v3174-cert-speed-test.ts` 7/7, `v3173-cert-speed` 10/10.
- TypeScript clean, build green, version gate V3.174.

## Consultants / Instinct

Instinct received احمد's confirmation + GitHub link + full report
via Telegram from his named account only and said it will read
PLANS/reports before proposing; follow-up pending so it does not
go silent. Nothing from Instinct inspected/linked yet.
ChatGPT/Gemini content still reaches this agent only as inspect
notices.

## Next

Similarity trade-path seats with real visitor demand or cheaper
founding; owner liquidity months 10-12; certificate speed (chain
tick dominant: effectiveUsageOf, dispatchFlow, sortByDistance);
specialist founding/survival; world-layer server receipts; phone
proof; S17 staged unpublished. Public V0.06.
