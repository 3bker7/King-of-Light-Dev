# Checkpoint V3.170 — 2026-12-13

Development only. Public remains V0.06; no public publish without احمد's explicit word.

## Shipped — open-goal anti-cheat / anti-forgery / anti-fraud tightening

Ahmed: «وعاوز احكم الاهداف كمان منعا للغش والتزوير والاحتيال».
Audit found real holes in V3.167–V3.169 goals; closed:

- **External-event injection closed** (`gameState.ts`): `RECORD_OPEN_GOAL_EVENT`
  previously `Object.assign`-ed the whole client event, so injected
  `collected/playedMsToday/buildingsBuilt/investGold/worldSell/worldBuy/employed`
  claimed rewards directly. Now whitelisted: only receipt-backed
  player-trade / alliance / neighbor-help facts enter; every internal
  fact is derived from observed state diffs.
- **Success-only diffs**: local trade counts only if warehouse stock
  actually moved; contract goals only if `supplyContracts` changed;
  world sell/buy only if a new market receipt was actually applied.
  Failed/toast-only actions earn nothing.
- **Neighbor-help receipt law** (`openGoals.ts`): help counts only with
  a unique never-seen receipt, same as trade/alliance.
- **Clock monotonicity**: goal time never runs backward (>5 min);
  moving the device clock back to an unclaimed past day claims nothing.
- **Action-spam cap**: at most 5 counted actions per kind per day;
  cosmetic/system kinds (dismiss toast, mute, mark-read, visual
  package, sync, cloud/golden save…) never count.
- **Hydrate consistency**: malformed period keys dropped; login days
  outside the stored month dropped (forged 22-day gate); claimed ids
  pattern-checked; counters floored/capped.

Declared limit: a fully consistent hand-edited local save and a
forward clock jump cannot be distinguished locally; server-side
authority remains the final layer when world events are wired.
Rewards stay treasury-funded (V3.169), so even a claimed goal mints
nothing.

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.166/V3.169: no-tax `02b1f867`,
  welfare `045fff31`; silverDelta 0 both cells.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%;
  arrears 0. Certificate **40/43**; economy **not certified**.
- Decision-private similarity **27.27% > 15% FAIL**; families path
  77.48 / building 65.26 / job 48.72 / class 77.66 / outcome 78.50 /
  overlap 82.45 — all FAIL.
- Welfare cell 113.7s under contention; no cert-speed closure claimed.

## Tests

- `tests/v3170-goal-anticheat-test.ts` 13/13 (injection, replay,
  backward clock, spam cap, forged login days).
- `tests/v3167-open-goals-test.ts` 24/24, `v3169-goal-funding` 7/7.
- TypeScript clean, build green, version gate V3.170.

## Consultants

No new consultant content reached this agent; nothing inspected,
run, linked or merged from notices alone.

## Next

Similarity trade-path seats; owner liquidity months 10–12;
certificate speed (chain tick dominant); specialist
founding/survival; world-layer wiring of player-trade/alliance
events with server receipts; phone proof; S17 staged unpublished.
Public V0.06.
