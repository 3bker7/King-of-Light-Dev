# Calibrating the rates to a real society: mortality moves, births do not, and the chain explains why

16 December 2026. Follows `docs/NOOR-BRAIN-VILLAGE-SIZE-2026-12-16.md`, which found the model running thirteen to fifteen
births and seventeen deaths per thousand against a pre-industrial thirty-five to forty and thirty to thirty-five. This
tries to set the rates where they belong and finds the ceiling is not in the rates.

## What was changed

Two switches on the town's own run, both off by default:

- `mortalityScale`, a multiplier on every death probability. `1` is the model as it stands, about `3` reproduces a
  pre-industrial death rate.
- `fertilityBaseline`, an override for the fertility module's baseline.

And one correction to the adapter that reads a household for the birth rule: a household's food security and its reserve
are now read from what it earns plus what it holds over the year, not from the coin in its hand on the day the dice are
rolled. Read from the purse alone, nearly every household scored near zero and no baseline could lift the birth rate.
The change is in `docs/NOOR-BRAIN-DEMOGRAPHY-CALIBRATION-2026-12-16.patch`, checked with `git apply` against clean copies
of both files.

## What it measured

`runKingdom`, two hundred people, a hundred years, seed 3, the two-stage birth rule on:

| fertility baseline | mortality scale | births per 1,000 | deaths per 1,000 | people at the end |
|---|---|---|---|---|
| 0.20 | x2 | 11.4 | 24.8 | 37 |
| 0.35 | x2 | 20.5 | 21.3 | 184 |
| 0.50 | x2 | 23.8 | 22.1 | 243 |
| 0.35 | x3 | 18.5 | 31.3 | 39 |
| 0.50 | x3 | 23.2 | 30.7 | 80 |
| 0.80 | x3 | 27.5 | 30.1 | 148 |
| 0.80 | x4 | 27.7 | 35.6 | 80 |

## What it means

**The mortality switch works as asked.** At x3 the model runs thirty to thirty-one deaths per thousand, which is a
pre-industrial society's rate. That part is a calibration and it is now available.

**The birth switch saturates far below the target.** Even at a baseline of 0.8 - more than four times the module's own -
births reach twenty-seven per thousand and stop climbing, against a target of thirty-five to forty. The baseline is not the
limiter; something downstream of it is.

**The limiter is the funnel, and it is the chain this work has been following all along.** A birth needs a married woman of
child-bearing age, a marriage needs a man whose month's livelihood clears twenty-four silver, his livelihood is cut by
crowding, crowding is what a village of five men does, and the villages are five men because the kingdom is small. Turning
up the birth rate at the top of that chain cannot create marriages at the bottom of it.

So the demographic calibration is necessary and not sufficient. The next version has to be built the other way round: work
that clears the line, in villages large enough to carry enough trades, producing households, and only then a birth rate
that a real society would recognise. Setting the rates first would make the model grow for a reason that is not in it.

## Where this leaves the whole chain

Measured, in order, each one committed with its numbers:

1. The birth rule refused normal families; the capacity curve was wrong and is corrected.
2. The town holds plenty of people and very few couples; most people live in no household.
3. A quarter of man-years are spent in a village with no unmarried girl, and looking one village over only moves the block.
4. The block is the man's own rule, and its largest term is his income: twenty-four silver a month.
5. That income is set by crowding: every man under the line clears it if his trade is not full.
6. Crowding is what a village of five men does, and a bigger kingdom carries more households but still shrinks.
7. The rates are a third of a real society's, and raising them alone does not fix it, because the funnel sets the ceiling.

The next build is therefore the one the review asked for at the start and this chain now has numbers for: work that pays
above the line, and settlements large enough to carry the trades that pay it.
