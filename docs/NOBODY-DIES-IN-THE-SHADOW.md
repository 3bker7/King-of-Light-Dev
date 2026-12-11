# Nobody dies in the shadow, and every note in this series was measured there

Measured 2026-12-11 with the economy built the way the game builds it, seeds 5 and 13, a hundred and twenty
years, run twice: once as the game runs it, and once with the model's own mortality switched on. The only change
between the two runs is which side kills. No file edited, no number moved.

## What the code says

The model has two ways for people to die. With mortality set to `layer`, the model itself draws every death. With
it set to `game`, the economy kills nobody: the game reports its deaths and the economy takes them. Live mode, the
mode the game runs, defaults to `game`.

The game's shadow runtime builds the economy in live mode and never passes a mortality option, so the shadow runs
with `game`, and nothing ever reports a death to it. Measured over a hundred and twenty years on both seeds: **zero
deaths inside the economy.**

## What that does to the kingdom

| | seed 5 | seed 13 |
|---|---|---|
| people at year 120, as the shadow runs | 6,705 | 15,343 |
| people at year 120, with the model's mortality on | 803 | 1,458 |
| households | 447 against 124 | 847 against 205 |
| workshops | 108 against 13 | 444 against 24 |
| town wage | 3.042 against 1.882 | 2.343 against 1.520 |
| wealth inequality | 0.423 against 0.363 | 0.402 against 0.327 |
| crown's treasury | 748 against 55 | 846 against 100 |
| deaths inside the economy over the run | 0 against 638 | 0 against 1,048 |

## What it says

**The shadow's kingdom is eight to ten times the size it would be with death in it.** 6,705 against 803, and
15,343 against 1,458. The population grows from 72 to 6,705 by births alone.

**Everything downstream is inflated with it.** Eight times the workshops, twice the wage, a treasury fifteen times
the size, and a distribution a good deal more unequal, because with no death there is no dividing of estates and
no household ever comes to an end.

**This is a correction to how the whole series reads, not to any single number.** Every note written so far is a
description of the shadow as the game runs it: brakes off, no soil, no politics, and nobody dying. Those notes are
accurate about that kingdom. They are not a description of what the reference model produces, and the gap between
the two columns is the size of that difference.

## What it means

If the shadow is meant to project the kingdom's future, then a kingdom where nobody dies is projecting a future
that cannot happen: the households pile up, no estate is ever divided, and the workshops never lose an owner to
old age. If the shadow is only a background number for the advisor, that may be an acceptable simplification, but
it should be a decision and not a default nobody noticed.

Either way, every note in this series now carries its setting, and the setting is a kingdom with no deaths in it.

Nothing was tuned. Item 10 on the decisions page records this.
