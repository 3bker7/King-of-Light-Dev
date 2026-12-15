# The kingdom on the game's own path does not hold a population and does not empty: it swings

**What the kingdom is made of, first line as the rule says:** the game's own state, fresh, four buildings on the grid
(well, sea, farm, house), tax policy take fifteen per cent, seed 4242, nothing else placed and no other action taken.

**Units, checked against the engine's own definitions before any figure below.** One tick is 24 game seconds; one game day
is 3,600 ticks (86,400 game seconds); the offline path simulates at most 90 real hours per call, and the game counts one real
hour as one game day (`MAX_OFFLINE_REAL_SECONDS = 90 * 3_600`, `MAX_OFFLINE_GAME_DAYS = 90` in the clock constants). So one
step of the probe is 90 game days, four steps are one game year of 360 days, and the report below reads the population at
each whole game year with the quarter-year points where the swing turns.

## The reading, seed 4242, six game years

| game year | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| population | 38 | 40 | 37 | 30 | 41 | 36 |

The quarter-year points show what the yearly line hides: it rises to 38 in the first three quarters, holds 38 to 40 through
the second year, peaks at 50 in the third quarter of year three, then falls without a single birth for two and a half years
to 19 at the third quarter of year five, then jumps back to 41 with fourteen births and ten arrivals in one quarter.

**So the population is a cycle of about two and a half game years: a birth pulse, a die-off with no births at all, then
another pulse.** It neither settles nor empties. Every step reports `wasCapped` false, so this is simulated time, not a
fast-forward.

Crown gold drifts up through all of it, 2508 to 11959, so the crown is not what limits the cycle.

## What is not established

**One seed, six game years.** The certification seeds are not run yet; at the cost measured here, about a minute a step at
forty people and four steps to a game year, one seed to ten game years is about forty minutes of compute and six seeds is
four hours. That is the honest price of this reading and it is why the report names one seed.

**And no share here is a birth rate.** The births come in pulses that coincide with arrivals, so a rate computed across the
six years would average a boom and a bust into a number that describes neither.
