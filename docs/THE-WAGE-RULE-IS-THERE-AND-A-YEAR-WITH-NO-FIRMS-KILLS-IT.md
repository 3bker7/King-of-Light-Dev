# The wage rule is there, and a year with no firms kills it

The labour market does not clear. Firms asked for 90.1 units of labour against 24 available, twenty-four people were
matched and none was paid, and the shortage never raised the wage. This is the answer to why.

## The rule is there

`laborMarket()` in the model reads, in effect:

```
ratio = demand / supply
wage_town = clip(wage_town * ratio ^ wage_adjust, floor, 6.0)
```

That is a wage that answers a shortage: demand three times supply multiplies the wage by about 1.39 at the model's
adjustment of 0.25. The mechanism exists, it is the one the comment says it is, and there is no other writer of the wage
in a headless run.

## And it is killed by its own arithmetic

Traced year by year, one kingdom, at a wage floor of zero:

| year | demand | wage before | wage after |
|---|---|---|---|
| 1 | 0 | 0.900 | 0.900 |
| 2 | **0** | 0.900 | **0.000** |
| 3 | 0 | 0.000 | 0.000 |
| 4 to 80 | any | 0.000 | **0.000** |

A year with no firms has no demand, the ratio is zero, and **the wage is multiplied by zero. Zero is absorbing**: every
later year multiplies zero by something, and the wage never comes back. The shortage in year thirty cannot raise a wage
that is already nothing, because the rule updates the wage from the wage.

At the setting the model ships with, a floor of 0.35 baskets, the same trace reads 0.900 to 0.2939 in year two, then
0.2676, 0.2775, 0.3243, 0.3267: **the floor is the only thing that recovers the wage**, and it recovers it because it is
the only term that does not depend on the wage's own last value.

So the answer to the question asked is: a rule that is there, and overridden by its own arithmetic. Not missing, not
disabled by another system, and not a design decision: a multiplicative update from a value that can reach zero.

## What the model does if the wage is allowed to move

One line, in a throwaway copy: a year with no demand leaves the wage where it is. Five seeds, eighty years, medians, all
runs from one tree with the patched tree carrying a marker.

| variant | wage share | town wage | employed | people paid | poverty | population | firms |
|---|---|---|---|---|---|---|---|
| as it stands, floor 0 | 0.0% | 0.000 | 27 | 0 | 9.5% | 297 | 9 |
| as it stands, floor 0.35 | 15.8% | 2.342 | 24 | 26 | 6.7% | 346 | 11 |
| demand guard, floor 0 | **10.0%** | 0.659 | 30 | 40 | **6.9%** | 303 | 13 |
| demand guard, floor 0.35 | 13.9% | 0.938 | 18 | 23 | 8.1% | 329 | 4 |

With the guard and no floor at all, the wage finds a level of its own, 0.659, pays 10.0% of income in wages, pays forty
people rather than twenty-six, and leaves poverty at 6.9% against the floor's 6.7%. **The floor is not needed for the
poor; it is masking a bug.**

## What is his to decide, and what is mine to report

- **The one-line guard is not a fix I can make.** It changes the working copy, and the standing rule is new files only.
  It is measured, it is one line, and it is in the note.
- **Whether the kingdom should have a wage floor at all is a design decision**, and the table above is the first
  measurement of what the model does without one when the wage is not dead.
- **The deeper question is not this bug.** Even with the guard, firms demand far more labour than exists and the wage
  settles where it settles: this model matches hands to firms and pays them, but it does not ration work by price. That
  is a design question about the labour market, not a defect with a one-line answer.

## What is honest about it

- **Five seeds, one horizon, no ruler.** The floor is set from outside and held.
- **The guard changes more than the bug**: at a floor of 0.35 it also lowers the wage share from 15.8% to 13.9%, because
  the wage no longer falls to zero and recovers differently. The comparison at floor 0.35 is between two different
  histories, not one history with and without a bug.
- **The patched copy is throwaway and marked**; the working copy is untouched and no file in it was edited.
- **A one-line change is still a change.** It needs his approval before it goes anywhere near the game.

Nothing in the working copy was changed and nothing was tuned.
