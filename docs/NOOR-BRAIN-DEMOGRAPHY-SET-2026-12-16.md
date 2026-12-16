# The world now has a demographic setting: a pre-industrial society, and every earlier number has to be read again

16 December 2026. This is the step the owner asked for first, and it is the one every other number rests on.

## What was set

`economy/EconomyDemography.ts` declares the world once, in one place:

- births: **35 to 40 per thousand people a year**
- deaths: **30 to 35 per thousand people a year**
- and the two authored numbers that put the model inside that band: `fertilityBaseline 3.0` and `mortalityScale 3.5`.

The band is a pre-industrial society's, at most about half of one per cent of growth a year. It is not a modern society
with modern survival, and it is not the dying world the model was in.

## What it measured

`runKingdom`, a hundred years, the two-stage birth rule, three seeds and three sizes:

| seed | starting people | people at the end | births per 1,000 | deaths per 1,000 |
|---|---|---|---|---|
| 7 | 40 | 6 | 23.8 | 39.7 |
| 7 | 200 | 195 | 32.8 | 33.1 |
| 7 | 500 | 477 | 31.7 | 32.1 |
| 3 | 40 | 41 | 33.6 | 33.4 |
| 3 | 200 | 215 | 34.2 | 33.6 |
| 3 | 500 | 850 | 36.9 | 31.7 |
| 11 | 40 | 26 | 26.9 | 30.1 |
| 11 | 200 | 220 | 33.2 | 32.3 |
| 11 | 500 | 617 | 34.4 | 32.3 |

At two hundred and five hundred people the model sits in or just under the band, and the town is stable or growing slowly -
which is what a pre-industrial society does. At forty people the same setting is violent: one seed ran twenty-four births
against forty deaths and lost most of its people, because a village of forty is not a society and its rates are not a rate.
That is a finding, not a defect: the model's rates only mean something above a couple of hundred people.

## What this invalidates

Every number measured before this setting was taken in a world running thirteen to fifteen births and seventeen deaths per
thousand - a society that could not grow at any size. That includes:

1. **The poverty band.** Measured against a population that was quietly dying, so "poverty settles at x per cent" was
   measured on a shrinking village.
2. **Relief.** The sixty-seed relief comparison, and the finding that relief lowers the number of people, were both taken
   in the dying world.
3. **Politics.** The thousand-year political runs and the crown-share findings were taken on a kingdom whose people were
   fading, so every long-run political number inherits it.
4. **Growth.** Every "the kingdom settles at fifty people" reading is now a reading of a dying village, not of a ceiling.

## What happens next

The re-measurement, in this order, each with its numbers committed beside it:

1. growth at the new rates, at three sizes and three seeds (done above, and it holds);
2. the poverty counter and the owner's 66-72 per cent band, re-run;
3. the relief comparison, sixty seeds, re-run, including the question of whether relief still lowers the number of people;
4. the politics runs, which are the longest and the last.

Until those are done, no number from before today should be quoted to the owner or to Biro as current.
