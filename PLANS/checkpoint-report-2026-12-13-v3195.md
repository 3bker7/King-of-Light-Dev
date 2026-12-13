# Checkpoint V3.195 — 2026-12-13

Development only. Public remains V0.07; no new public publish
without احمد's explicit word. Accuracy first, then speed.

## احمد: full progress bar + reward UI/UX for every mission
- Every goal card (daily/weekly/monthly/challenge) now shows a
  full-width progress bar with percent, current/target and
  remaining, plus its status (not started / in progress /
  complete awaiting treasury / reward arrived).
- Compound goals show every requirement bar: monthly 35k/50k
  show resources AND login-days bars; invite-friend shows the
  friend-days bar. Overall percent is the bottleneck requirement.
- Rewards are structured chips with icons (royal coin / gold per
  citizen / silver per citizen / diamond), claimed state turns
  green "الجائزة وصلت".
- Each tab shows an overall progress bar for the whole period.
- Play-time goals now read the real recorded play clock
  (kingsCoin.play.playedMs for today) — real minutes, never
  invented; hour goal stays optional, exactly 1 royal coin.
- Level objectives and the chosen personal goal also got the
  full-width bar with percent.

## احمد: daily goals increase, not fixed — random, equal value/effort
- Pool grew to 37 daily goals; 20 are drawn each day (login +
  optional hour anchored, 18 drawn across play/manage/collect/
  trade/world/build/invest/people categories).
- Draw is deterministic for day+account and stored in the save:
  reloading can never re-roll an easier set; only selected goals
  can claim, so the whole pool cannot be farmed in one day.
- Equal value/effort: same-category swaps balance the drawn set
  to a total reward score of 675..725 silver-equivalents every
  day/account (measured over 280 day/account draws) — no jackpot
  day, no poor day, category mix preserved.
- Anti-cheat unchanged: progress only from real observed events,
  receipt-backed player facts, no double claim, clock-backward
  claims nothing; forged selection ids are rejected on hydrate.
- Daily counters (invest/local-trades/contracts) now reset on
  day rollover with the rest.

## Tests
`v3195-goals-progress-rotation` 22/22, `v3167-open-goals` 27/27
(selection-aware), `v3171-optional-hour-coin` 9/9,
`v3169-goal-funding` 7/7, `v3170-goal-anticheat` 13/13,
`v3172-invite-friend` 16/16, `v3194` 25/25, TypeScript clean,
build green, version gate V3.195. Phone proof owed by احمد.
