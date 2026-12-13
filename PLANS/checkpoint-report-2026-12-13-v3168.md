# Checkpoint V3.168 — 2026-12-13

Development only. Public remains V0.06; no public publish without احمد's explicit word.

## Shipped — Ahmed's OPEN goals, calibrated by his own correction

Ahmed ordered open daily/weekly/monthly goals (no fixed "build a tree"), then corrected: he exaggerated, adjust to avoid inflation/unrealistic economy; rewards must stay valuable; at least 15 daily goals; no forced-hour feeling.

`src/game/openGoals.ts` (new) + reducer hooks (`gameState.ts`) + advisor home (`AdvisorOverlay.tsx`) + save/hydrate (`types.ts`):

- **17 open daily goals**: login (counts by itself), optional 10/30-minute play tiers, 10/30 management actions, 5 distinct action kinds, collect 25/50 of ANY resource, local trade, trade with 1/5 players, world-market sell, world-market buy, build ANY building, invest 100 gold in your people, employ one more citizen, contract/help a neighbor.
- **Weekly**: collect 2000 → 2 royal coins + 1 gold/citizen.
- **Monthly**: collect 10000 + 22 login days → 5 coins + 3 gold/citizen; 15000 + 22 days → 5 coins + 3 gold/citizen + 2 diamonds; employment target = max(20, +25% over month-start crew, recalculated monthly) → 2 coins + 1 gold/citizen; trade 250 distinct players → 3 diamonds.
- **Once/cumulative**: alliance with >3 players → 3 diamonds once; invest in your people 500 gold → 2 coins, 2000 → 1 diamond (king pays/waives + citizen's own project money, recorded from approved project total cost).
- **Anti-inflation calibration**: wage ~12 gold/month and basket 5 gold/person, so daily citizen grants are silver-scale (10–50 silver), daily coins fractional (0.2–0.5, whole coins weekly/monthly), diamonds rare. Ahmed's original 45 gold/citizen, 35000/50000 resources, 20 players/day, 1000 players/month, 10000 invest were scaled down under his explicit correction; structure and reward kinds preserved.
- Progress only from real observed events (real-clock ticks warehouse inflow, successful market actions, new buildings, approved projects, explicit `RECORD_OPEN_GOAL_EVENT` for player trade/alliance/investment from the world layer). No double claim per period; deterministic harnesses without `now` are untouched, so economy measurement is unchanged by construction.
- Royal coins credit the existing King's Coin balance with reserve backing; diamonds credit `adminDiamondCredit`; citizen grants land in each citizen's wealth. Advisor shows all goals, progress, coin/diamond balances.

## Measured / honest state

- Similarity **27.27% > 15% FAIL** (V3.166 measurement; goals do not claim to fix it). Wallet poverty 13.33% / 19.05%, employment 86.67% / 100%, certificate 40/43, economy **not certified** — unchanged, goals activate only on real-clock play.
- Consultant inspection: Gemini T317 and ChatGPT goals-design notices reached this agent without content; nothing from them was inspected, run, linked or merged. Parent must forward actual content. Ahmed's calibration rules above were applied directly.

## Tests

- `tests/v3167-open-goals-test.ts` 24/24 (login without forced hour, optional play tiers, calibrated collect/week/month+22 logins, employment +25%, trade/alliance/market/invest/build, ≥15 daily goals claimed in one rich day, no double claim, hydrate clamp).
- TypeScript clean, build green, version gate V3.168.

## Anti-cheat / anti-forgery / anti-fraud (Ahmed)

- Player-trade and alliance facts count ONLY with a unique world-layer receipt id; missing or replayed receipts are rejected (ring of last 500). World-market purchase counts as player trade only with its proven market receipt.
- Collect counting is capped per tick (500) so cycling goods warehouse/shop cannot farm it; counters clamped on hydrate; action spam capped and system actions excluded from management-action goals.
- No double claim per period (claimed ring); rewards derive from observed state diffs, never from a client-claimed amount. Server-side authority remains the final layer when world events are wired.

## Next

Similarity trade-path seats; owner liquidity months 10–12; certificate speed; specialist founding/survival; world-layer wiring of player-trade/alliance events into `RECORD_OPEN_GOAL_EVENT`; phone proof; S17 staged unpublished. Public V0.06.
