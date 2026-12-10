# The countryside is short of hands it already has: farm hiring loses most of the hands it asks for

Found while measuring how much of the farm work is done by hired hands.

## What the code does (read, not inferred)
`KingdomEconomy.ts` lines 543 to 566. The hands the land wants are `land * farm_labor_per_land`. Family labour covers what it can, and the rest is "excess" per household. The kingdom works out how much of the countryside's available labour to take, then gives each household its share of that take, rounded down: `hired[i] = floor((excess[i] / excessSum) * take)`.

## Measured (seeds 7, 5, 13, year 400)
| Seed | Hands the land wants | Family labour | Hands available on the land | Hands actually hired | Hands lost to rounding | Share of available hands lost | Share of the land's need never done |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | 51,929 | 39,987 | 3,899 | 1,661 | 2,238 | 57% | 20% |
| 5 | 55,996 | 35,142 | 2,639 | 775 | 1,864 | 71% | 36% |
| 13 | 37,966 | 22,538 | 1,006 | 156 | 850 | 84% | 40% |

Hands lost to rounding is the countryside's available labour minus what the farms hired.

## Reading
- Farms are chronically short of hands, and not because the hands are not there: on every seed the landless adults who could be hired are more than the farms end up with, and most of the difference is lost in the rounding, not in the matching. With many households each owed a fraction of a hand, rounding down throws away more than half of them.
- So a fifth to two fifths of the work the land needs is never done, while thousands of landless adults stand idle on the same land. That is the "neither on a farm nor in a town" group from the double-count note, seen from the other side.
- This changes what a town class can be built on. Any change that flags more people as townsmen takes them out of this pool, but the pool is already mostly wasted, which is why the founding probe collapsed the kingdom rather than growing the towns.

## What I would change (design choice, named, not measured)
Give out the hired hands so that no hand is lost to rounding: hand out whole hands one at a time in order of need, the way the town hiring already picks the best first. That is a change of a few lines in the owner's file and it would put back the two to three thousand hands the farms are asking for.

## Limits
Year 400 only, three seeds, one runner; the reading uses the kingdom's own expressions and arrays for that year, not a traced year by year history.
