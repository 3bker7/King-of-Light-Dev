# Why men do not form households: the funnel, counted

16 December 2026. Follows `docs/NOOR-BRAIN-FORMATION-2026-12-16.md`, which found that the model's town holds plenty of
people and plenty of coin and very few couples. This note counts where a marriage stops.

## How it was counted

`Kingdom.ts` already walks every man each year and asks four things in order: is he free to marry (not already in a
household, of age, and earning), is there an unmarried girl of fifteen to forty in his own village, does his own rule
give him a reason to go through with it (`enterHousehold` -> `decideMove('household', ...)`), and then do her family and
the police papers accept him. Each of those steps now has a counter, and the counters are added by the patch
`docs/NOOR-BRAIN-MARRIAGE-FUNNEL-2026-12-16.patch` - applied with `git apply`, checked to apply cleanly, and checked to
produce exactly the file it was taken from.

## What it found

`runKingdom`, forty people, a hundred years, hardship on:

| seed | man-years examined | not free to marry | no unmarried girl in his village | his own rule found no reason | refused by her family | refused at the papers | marriages formed | births |
|---|---|---|---|---|---|---|---|---|
| 7 | 1,073 | 535 (50%) | 294 (27%) | 227 (21%) | 10 | 1 | 6 | 14 |
| 3 | 2,290 | 1,416 (62%) | 446 (19%) | 399 (17%) | 11 | 0 | 18 | 66 |
| 11 | 1,069 | 437 (41%) | 279 (26%) | 325 (30%) | 27 | 0 | 1 | 3 |

## What it means

Three things, in order of size.

**Most man-years are not candidates at all.** Half to two thirds of the men examined each year are already in a household,
too young, too old, or without a livelihood. That is not a refusal; it is the shape of the population, and it is the
largest single block.

**A quarter of the rest stand in a village with no unmarried girl.** Between nineteen and twenty-seven per cent of
man-years are spent where there is no one to marry. That is a matching problem - a village of a few dozen people runs
out of unmarried women long before it runs out of men who want a household.

**Then his own rule says no.** Between seventeen and thirty per cent of man-years end there: the man's own condition -
his income, his wealth, his standing - does not give him a reason to ask. This is the only one of the three that is a
condition the model could plausibly change, and it is the one the review's capacity work speaks to directly.

**Her family almost never refuses.** Ten to twenty-seven refusals in a century, and the papers never refused anybody.
The picture of a kingdom held back by families guarding their daughters is wrong in this model; the bottleneck is
upstream of the ask.

## Where the next measurement goes

Two candidates, and they are different problems. The village shortage is a matching and geography question: what happens
if a man can look for a wife in the next village, and what stops him. The man's own "no reason" is an income and standing
question, and it is the one that connects back to the capacity work: work that pays and a household that can keep itself.

The next measurement is the village shortage, because it is the cheaper of the two to test and it is not a change to any
rule - it is the same man, looking one village further.
