# The shape is the game's and the period is the seed's: six seeds, ten game years each

**What the kingdom is made of, first line as the rule says:** the game's own fresh state, four buildings on the grid
(well, sea, farm, house), tax policy take fifteen per cent, nothing else placed and no other action taken, seed by seed.

**Units, checked against the engine's clock constants before any figure.** One tick is 24 game seconds; one game day is
3,600 ticks; the offline path simulates at most 90 real hours per call and the game counts one real hour as one game day
(`MAX_OFFLINE_REAL_SECONDS`, `MAX_OFFLINE_GAME_DAYS` in the clock constants). So one step of the probe is 90 game days, four
steps are one game year of 360 days. Every step in all six readings reports `wasCapped` false.

## Population at each whole game year

| seed | y1 | y2 | y3 | y4 | y5 | y6 | y7 | y8 | y9 | y10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 4242 | 38 | 40 | 37 | 30 | 41 | 36 | 39 | 38 | 41 | 31 |
| 11 | 40 | 40 | 27 | 20 | 39 | 39 | 38 | 28 | 32 | 38 |
| 42 | 41 | 38 | 40 | 37 | 30 | 34 | 40 | 34 | 39 | 35 |
| 101 | 40 | 35 | 40 | 33 | 20 | 13 | 40 | 41 | 40 | 38 |
| 7777 | 40 | 26 | 27 | 41 | 39 | 30 | 24 | 20 | 40 | 35 |
| 20261209 | 39 | 33 | 44 | 38 | 41 | 36 | 28 | 17 | 28 | 40 |

**Across all six seeds the population never falls below 13 and never reaches zero.** The lowest point of the whole set is
seed 101 at game year six, thirteen people. The highest is seed 20261209 at year three, forty-four.

## The pulse

A pulse is a quarter where births and arrivals together reach eight people.

| seed | pulse game years | gaps between them | median gap | deepest low |
|---|---|---|---|---|
| 4242 | 0.25, 0.5, 2.25, 5.0, 7.0, 8.5 | 0.25, 1.75, 2.75, 2.0, 1.5 | 1.75 | 19 |
| 11 | 0.5, 1.0, 4.5, 8.25, 9.5 | 0.5, 3.5, 3.75, 1.25 | 2.375 | 20 |
| 42 | 0.25, 0.5, 0.75, 3.0, 4.0, 5.75, 6.5, 8.75 | 0.25, 0.25, 2.25, 1.0, 1.75, 0.75, 2.25 | 1.0 | 23 |
| 101 | 0.25, 0.5, 3.0, 6.25, 6.5 | 0.25, 2.5, 3.25, 0.25 | 1.375 | 13 |
| 7777 | 0.25, 0.5, 0.75, 2.25, 2.75, 3.5, 4.0, 8.0, 8.25 | 0.25, 0.25, 1.5, 0.5, 0.75, 0.5, 4.0, 0.25 | 0.5 | 16 |
| 20261209 | 0.25, 0.5, 1.0, 3.0, 8.75, 9.75 | 0.25, 0.5, 2.0, 5.75, 1.0 | 1.0 | 17 |

**The period scatters from half a game year to nearly four, so it belongs to the seed and not to the game.** Every seed
pulses in its first half year, because the founding population is young; after that they diverge completely.

**The shape does not scatter.** On all six, the pattern is the same three moves:

1. a fall, with births absent for years at a time, while deaths continue;
2. one quarter, sometimes two, where births and arrivals arrive together and the population doubles or triples;
3. a hold near forty, then the fall again.

Seed 7777 shows it plainly: forty-two people at game year 4.75, sixteen at 7.75, forty again at 8.25.

## What is not the cause

**The crown's purse is not what ends a pulse.** On every seed the crown's gold rises through the falls: 2508 to 12473,
2178 to 9492, 2288 to 13696, 2393 to 12120, 2087 to 11760, 2355 to 12707. A kingdom going from forty-two people to sixteen
is getting richer the whole way down.

## What this does not establish

**It does not say the game is wrong.** It says what the game does on the construction tested: four buildings, a fifteen per
cent take, nothing else placed. A different construction may pulse differently, and that is the next question, not this one.

**It does not give a birth rate.** A rate averaged across a pulse and a trough describes neither, and the pulses here are
concentrated in single quarters, so the honest unit is the pulse, not the rate.

**And the ten-year horizon is not a settlement.** Three of the six seeds are still falling when the reading stops (4242 at
31, 7777 at 35, 42 at 35), so the figures are a reading at ten years, not a long-run level.
