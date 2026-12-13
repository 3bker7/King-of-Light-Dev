# Checkpoint V3.169 — 2026-12-13

Development only. Public remains V0.06; no public publish without احمد's explicit word.

## Shipped — open-goal rewards treasury-funded, no mint, session gate

Measured regression after V3.167/V3.168 open goals: cert seed11
silverDelta **-245** both cells, certificate 37/43, goal reward
force-unlocked King's Coin (wage levy) and minted citizen wealth +
coin reserve with no debit. Live TICK also carried no `now`, so
collect/play goals could never progress in real play.

Fix (`gameState.ts`, `App.tsx`):

- Every silver of goal reward is paid from the treasury: citizen
  grants land in each citizen's silver purse, coin reserve backing
  is debited the same exact silver. Whole gold is broken into
  treasury silver first (gold accounts are integer-only; fractional
  debit/wealth floors away on hydrate — measured -260 before this).
- If the treasury cannot cover the full reward, the claim is
  deferred (un-claimed, Arabic notice), never minted, treasury
  never negative.
- No forced King's Coin unlock: wage levy starts only when the
  village stands (monthly-boundary rank).
- Session gate (anti-cheat, Ahmed): goals start only from a live
  tick or explicit world-layer event; harness/offline-timestamped
  actions before any session claim nothing.
- Live TICK now carries `now: Date.now()`, so login/collect/play
  goals and play-time accrual actually progress in real play.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints back to V3.166 exactly: no-tax `02b1f867`, welfare
  `045fff31`; silverDelta **0** both cells.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0. Certificate **40/43**; economy **not certified**.
- Decision-private similarity **27.27% > 15% FAIL**; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome 78.50 /
  overlap 82.45 — all FAIL.
- Welfare cell 85.2s; no cert-speed closure claimed this slice.

## Tests

- `tests/v3169-goal-funding-test.ts` 7/7 (conservation incl.
  save/hydrate, no forced unlock, deferred claim mints nothing).
- `tests/v3167-open-goals-test.ts` 24/24. TypeScript clean, build
  green, version gate V3.169.

## Consultants

No new consultant content reached this agent; nothing inspected,
run, linked or merged from notices alone.

## Next

Similarity trade-path seats; owner liquidity months 10–12;
certificate speed (chain tick dominant); specialist
founding/survival; world-layer wiring of player-trade/alliance
events; phone proof; S17 staged unpublished. Public V0.06.
