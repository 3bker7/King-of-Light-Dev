# Does looking one village over change anything? Mostly it moves the block, not the marriages

16 December 2026. Follows `docs/NOOR-BRAIN-MARRIAGE-FUNNEL-2026-12-16.md`, where a quarter of man-years were spent in a
village with no unmarried girl. This tests the cheapest possible fix: the same man, looking one village further, with no
change to any marriage rule.

## What was changed

One option on the town's own run: `wifeSearch: 'next'`. When a man's own village holds no unmarried girl of fifteen to
forty, he takes the first village that does. Nothing else moved - the ask, the papers, the household rule and the
bridewealth are untouched. The change is in `docs/NOOR-BRAIN-WIFE-SEARCH-2026-12-16.patch`, which applies on top of the
counters patch and was checked to produce exactly the file it was taken from.

## What it measured

`runKingdom`, forty people, a hundred years, hardship on, seeds 7, 3 and 11:

| seed | marriages, own village | marriages, one village over | births, own village | births, one village over | town at the end |
|---|---|---|---|---|---|
| 7 | 6 | 6 | 14 | 14 | 0 -> 0 |
| 3 | 18 | 28 | 66 | 95 | 30 -> 47 |
| 11 | 1 | 1 | 3 | 3 | 0 -> 0 |

And the reason each man did not marry, counted the same way in both runs:

| seed | run | not free | no girl in his village | his own rule found no reason |
|---|---|---|---|---|
| 7 | own village | 535 | 294 | 227 |
| 7 | one village over | 535 | 2 | 515 |
| 3 | own village | 1,416 | 446 | 399 |
| 3 | one village over | 2,011 | 0 | 1,008 |
| 11 | own village | 437 | 279 | 325 |
| 11 | one village over | 437 | 41 | 549 |

## What it means

The search works exactly as intended: the "no girl in his village" block collapses, from 294 to 2 man-years on seed 7 and
from 446 to none on seed 3. But the marriages barely move on two of the three seeds, and the reason is visible in the
same table: **the block does not disappear, it moves.** As soon as geography stops refusing him, the man's own rule
refuses him instead - "no reason" rises from 227 to 515 on seed 7, and from 399 to 1,008 on seed 3.

So the village shortage was a real cost but not the binding one. The binding one is the man's own condition: the rule that
decides whether a man has a reason to take a wife at all - his income, his wealth, his standing. That is the same
condition the capacity work is about, and it is where the next measurement belongs.

One result is worth keeping: on seed 3 the change is large - ten more marriages, twenty-nine more births, and a town of
forty-seven instead of thirty at the end of the century. Geography is not nothing; it is simply not enough on its own.
