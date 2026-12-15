# CORRECTION AT THE HEAD, 15 December: the trajectory below is withdrawn

**Three fresh runs of the same construction, in two separate processes, reproduce each other exactly: months one to six
give 18, 36, 38, 38, 38, 39 people.** The table further down gives 20, 15, 11, 7, 12, 40 on the same construction and the
same seed, and that reading does not reproduce. It is withdrawn as a statement about the kingdom and kept below only as a
record of what was run and what was claimed from it.

**And the path itself cannot answer the question it was run to answer.** The game's own offline report says every month
was capped: `wasCapped` true on every month, with ninety days of clock elapsed and three and three quarter days actually
simulated (elapsedSeconds 324000 against daysElapsed 90). So a month on this path is a fast-forward that ticks a few days
and moves the calendar thirty, and a five-year reading on it is not five years of played time.

**Two claims in the table below were also wrong on their own terms.** The monthly report does carry deaths and arrivals:
they sit in a nested population-causes block, with births, arrivals, deaths and emigration, and my probe read them from
the top of the report where nothing exists. Births read six then twelve, arrivals four then six, deaths zero, emigration
zero on the first two months.

The title of this note is therefore wrong too. What is established is the capping, not the emptying.

# The population on the game's own path does not hold, and the game's own report cannot say why

**What the kingdom is made of, first line as the rule says:** the game's own state, fresh, four buildings on the grid
(well, sea, farm, house), tax policy take fifteen per cent, one step of thirty days standing for one month, seed 4242,
read for fifty-nine months. Nothing from the Noor Brain is involved in this reading.

## The trajectory

| month | 6 | 12 | 18 | 24 | 30 | 36 | 42 | 48 | 54 | 59 |
|---|---|---|---|---|---|---|---|---|---|---|
| population | 20 | 15 | 11 | 7 | 12 | 40 | 30 | 19 | 10 | 6 |

**It falls for two years, jumps to forty in the third, then falls for the next two.** Whatever this is, it is not a kingdom
that holds a population: at five years it is down to six people.

## Two things the reading cannot attribute, both flagged rather than explained

1. **The game's own monthly report returns no death count.** Births come back as a number, arrivals as zero, and deaths as
   not-a-number on every month after the first. So the fall cannot be split into deaths and emigration from the report.
2. **The jump from twelve to forty between month 30 and month 36 comes with four births and no arrivals.** Twenty-eight
   people appear that the report does not account for. Either the population figure counts something other than the citizens
   the report tracks, or people enter by a path the report does not name. Until that is understood, no share computed on this
   path can be trusted as a birth rate.

## What this does not establish

**It does not say the model is at fault, and it does not say the game empties.** It is one seed, one construction of four
buildings, five years, and the population is still moving when the reading stops. The certification harness has its own
trajectory and the two are not comparable until this path is run longer and the two unattributed items above are resolved.
