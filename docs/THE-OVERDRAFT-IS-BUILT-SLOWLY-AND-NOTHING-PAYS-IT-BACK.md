# The overdraft is built slowly and nothing pays it back

Measured 2026-12-11, seeds 5 and 13, a hundred and twenty years, **with the model's own mortality on**, reading the
purses and the year's land trade every tenth year. Arrays checked against the roster before reading.

## The build-up

| year | seed 5 people | seed 5 purses below zero | seed 5 what they owe | seed 13 people | seed 13 purses below zero | seed 13 what they owe |
|---|---|---|---|---|---|---|
| 10 | 24 | 0 | 0 | 28 | 0 | 0 |
| 20 | 44 | 1 | 2 | 54 | 0 | 0 |
| 30 | 61 | 1 | 13 | 80 | 0 | 0 |
| 40 | 83 | 3 | 58 | 114 | 2 | 3 |
| 50 | 101 | 3 | 55 | 165 | 3 | 13 |
| 60 | 145 | 5 | 80 | 223 | 5 | 56 |
| 70 | 187 | 6 | 59 | 319 | 4 | 54 |
| 80 | 267 | 10 | 44 | 438 | 14 | 221 |
| 90 | 349 | 13 | 151 | 606 | 17 | 330 |
| 100 | 448 | 22 | 298 | 812 | 34 | 619 |
| 110 | 616 | 20 | 293 | 1,078 | 32 | 798 |
| 120 | 803 | 30 | 595 | 1,458 | 39 | 1,157 |

**No wave, no crash: a steady build.** The overdraft is nothing for the first thirty years, appears as a handful of
purses, and then roughly doubles in the last twenty. On seed 13 it reaches 1,157 coin against a kingdom whose whole coin
stock is 800.

## Nothing pays it back

The model has exactly one rule that turns ground back into coin to cover a shortfall: the distress sale. It fires when a
household's essentials are bigger than its cash plus its income, and it sells just enough ground to cover the food.

| year 120 | seed 5 | seed 13 |
|---|---|---|
| ground sold to eat in the year | 3 units | 16 units |
| purses in the red | 30 | 39 |
| what those purses owe | 595 | 1,157 |

**So the only rule that could pay an overdraft down does not see it.** It looks at food, not at the purse. A man can be
a thousand coin in the red and the rule that sells ground to feed him reports that he is eating fine.

## Why the purse goes red at all

Two rules in the year read the same coin and neither knows about the other:

1. the household buys ground with half of what is spare after keeping one basket per adult and the year's essentials;
2. the household spends in the market with the share of its available coin that it does not save, which was worked out
   before the ground was bought.

Both spend the same spare coin. When the two together ask for more than the purse holds, the model's answer is not to
ration, or to refuse the second, or to sell ground: it is to write the purse below zero and carry on. That is the same
door the debt note describes, and this is the arithmetic that sends people through it.

## What it means for the wiring

A debt record would have something to collect from here, and a distress sale that reads the purse rather than the food
bill would be the rule that does the collecting. Neither is wired. Until one is, the model's coin stock is a number that
has already had an invisible overdraft taken out of it, and the game, which clamps gold at nothing, would show a citizen
holding ground and no gold without any record of why.

## What was not measured

- Whether the two rules double-spend in every year or only in the years a household buys ground: the flows were measured
  at year 120 only.
- The crown's remaining ground. The snapshot field I read for it was empty and returned the full 140,000 by default, so
  the figure is not in this note.

Nothing in the working copy was changed and nothing was tuned.
