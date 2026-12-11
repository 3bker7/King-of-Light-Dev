# Shrinking the ground does not shrink the kingdom

Measured 2026-12-11 with the economy built the way the game builds it, seeds 5 and 13, then the same economy with the
kingdom's total ground cut from a hundred and forty thousand units to seven hundred, one two hundredth. Run in a
scratch copy; nothing in the working copy was changed.

## What happened

| | seed 5, as built | seed 5, ground cut | seed 13, as built | seed 13, ground cut |
|---|---|---|---|---|
| population, year 20 | 72 | 72 | 65 | 65 |
| population, year 60 | 419 | 436 | 849 | 751 |
| population, year 120 | 6,705 | 12,277 | 15,343 | 33,034 |
| households, year 120 | 447 | 594 | 847 | 1,250 |
| workshops, year 120 | 108 | 127 | 444 | 475 |
| hungry households, year 120 | 0 | 0 | 0 | 0 |

## What it says

**Taking away ninety nine and a half percent of the land makes the kingdom bigger.** Population at year 120 nearly
doubles on both seeds, households rise, workshops rise, and nobody goes hungry on either run.

**The ground does not set the population.** The birth rule does, and it does not check whether there is land to live
on. A kingdom with seven hundred units of ground feeds twelve thousand people and reports no hungry household.

**So the model cannot be shrunk to a village by giving it less land.** That was the obvious way to make it fit a map
of a hundred and forty four plots, and it runs the wrong way.

**I do not have the mechanism.** The direction is measured twice, on two seeds, and I have not established why less
ground produces more people. It is recorded here as a measurement and an open question, not as an explanation.

## What it means

Making the model describe a village is not a matter of moving one number. Either the birth rule gains a check against
the land, or the game's world grows, or the model's kingdom stays a country that the player is told about rather than
walks through.

This is the third place the scale question has appeared, after the houses and the plots, and it is the one that says
the model's size is not an accident of the ground.

Nothing in the working copy was changed and nothing was tuned.
