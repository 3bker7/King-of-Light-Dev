# Checkpoint V3.172 — 2026-12-13

Development only. Public remains V0.06; no public publish without احمد's explicit word.

## Shipped — Ahmed goals exact + valuable balancing + our own goals

- **Daily login + at least 1 hour play = exactly 1 royal coin,
  optional, never mandatory** (`play60` in `src/game/openGoals.ts`).
  Diamonds are the skin currency and stay for rare
  monthly/alliance/invest goals; the hour pays a coin, not a diamond.
- **Monthly exact table**: collect 35000 resources + 22 login days
  = 5 royal coins + 45 gold per citizen; collect 50000 + 18 login
  days = 5 coins + 45 gold per citizen + 2 diamonds.
- **Valuable economic balancing**: every reward stays treasury-funded
  (V3.169) and is deferred un-claimed if the treasury cannot cover
  it, so Ahmed's generous table never mints money, never breaks
  silver conservation, and cannot inflate the economy by itself.
  Anti-cheat/anti-forgery law (V3.170) unchanged: success-only
  diffs, receipt-backed world events, clock monotonicity, spam cap.
- **Our own added goals**: 3 local trades/day = 0.3 coin;
  2 contracts/neighbor-helps/day = 25 silver per citizen.
  Daily board is now **20 open goals** (any resource/building/
  player), plus weekly/monthly/once goals.

## Measured (seed11, 12 months, no-tax + welfare)

See cert output in checkpoint final; similarity/poverty unchanged
from V3.170 unless cert says otherwise: decision-private similarity
27.27% > 15% FAIL, wallet poverty 13.33% / 19.05%, employment
86.67% / 100%, certificate 40/43, economy not certified.
Goals are real-clock only; deterministic cert harness untouched.

## Invite-friend goal (endless, exact)

- Every invited friend who logs in 15 days AND completes the daily
  hour mission on those days earns the inviter **7 diamonds + 10
  gold per citizen** — endless, no cap on friends, once per friend,
  receipt-backed progress only.
- New player code reward exact: **3 diamonds + 300 gold + 3 royal
  coins + 3 gold per citizen**.
- Code box in Settings, **new account only, first 10 hours, then
  closes forever** (also closes after use); self-invite rejected;
  invite code is the player's own ID shown in Settings.
- Declared limit: friend-progress facts arrive via the world layer
  with unique receipts (anti-cheat law); server authority remains
  the final layer. Gold-per-citizen/coin parts stay treasury-funded
  and defer un-claimed if uncovered; diamonds + 300 gold are the
  recorded system grant Ahmed specified.

## Tests
- `tests/v3172-invite-friend-test.ts` 16/16 (10h box, exact code
  reward, self/late rejection, two friends endless 7+10 each,
  no-hour no reward, forged progress rejected).

- `tests/v3171-optional-hour-coin-test.ts` 9/9 (login alone no coin,
  under hour no full coin, full hour exactly 1 coin 0 diamonds,
  no double claim, Arabic optional label).
- `tests/v3167-open-goals-test.ts` 26/26 (monthly 35000/22 and
  50000/18 exact, 45+45 gold, 2 diamonds).
- `v3170-goal-anticheat` 13/13, `v3169-goal-funding` 7/7.
- TypeScript clean, build green, version gate V3.172.

## Next

Similarity trade-path seats; owner liquidity months 10–12;
certificate speed; specialist founding/survival; world-layer
server receipts; phone proof; S17 staged unpublished. Public V0.06.
