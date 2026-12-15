# The game's offline path is the wrong instrument for a population reading, and the live one costs five seconds a year

**What the kingdom is made of, first line as the rule says:** the game's own state, fresh, four buildings on the grid
(well, sea, farm, house), tax policy take fifteen per cent, seed 4242, no other actions taken.

## The offline path cannot simulate the time it advances

`simulateOfflineProgress` caps every absence at ninety hours, three and three quarter days, per call. The report says so
itself: `wasCapped` true, `elapsedSeconds` 324000 against `daysElapsed` ninety. Asking it for a month at a time gives a
month of calendar and three and three quarter days of simulation, so every month of a five-year reading would be a
fast-forward.

Run it uncapped instead, three days a step, and it is honest but unaffordable: the cost per step grows with the
population, from under two seconds at eighteen people to twenty-eight seconds at thirty-eight, so a single year costs tens
of minutes and five years costs hours.

**So no population reading in this note, or in the withdrawn one before it, came from the offline path as it stands.**

## The live path runs ten years in twenty-six seconds

Sending the game its own tick, one hour at a time, no other actions:

| year | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| population | 12 | 18 | 18 | 18 | 18 | 18 | 18 | 18 | 18 | 18 |
| crown gold | 1668 | 1660 | 1653 | 1643 | 1636 | 1629 | 1619 | 1612 | 1602 | 1595 |

**It holds, and it stands still.** From the second year to the tenth the population is eighteen people, unmoved, while the
crown's gold bleeds slowly from 1668 to 1595. Ten years cost twenty-six seconds, so a sixty-seed reading over twenty years
is an afternoon's work rather than an impossibility.

**What this does not establish, and it is the important caveat.** This was the tick alone. The played game also passes
other actions through its reducer, and a path that only ticks may not run every cycle the played game runs, so the flat
line from year two may be the harness and not the kingdom. Before any share from it is called a birth rate, the tick path
has to be shown to run the same cycles as a played day.
