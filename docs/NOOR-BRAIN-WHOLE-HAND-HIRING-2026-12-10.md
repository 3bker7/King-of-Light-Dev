# Handing out hired hands without rounding: every available hand is hired, and the shortage stays

Follow-up to `docs/NOOR-BRAIN-HIRED-HANDS-LOST-2026-12-10.md`, which measured that rounding down per household throws away 57 to 84 percent of the hands the countryside offers.

## The change (in a scratch copy, not the repo)
The hired hands are given out whole: each household gets its floor, and the hands left over go one each to the households with the largest fractions, the way the town hiring already picks. Nothing else was touched. Applied to a copy of the kingdom code and run.

## Measured (seeds 7, 5, 13, year 400)
| Seed | People, as the game is | People, hands given whole | Hands available | Hands hired, as the game is | Hands hired, whole | Share of the land's need never done, as is | With whole hands |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | 86,116 | 103,922 (+21%) | 3,358 | 1,661 | 3,358 | 19.8% | 17.8% |
| 5 | 73,676 | 33,327 (-55%) | 1,270 | 775 | 1,270 | 35.9% | 39.6% |
| 13 | 43,982 | 22,654 (-48%) | 976 | 156 | 976 | 40.2% | 40.3% |

## Reading
- The change does exactly what it says: on every seed the hands hired equal the hands available, so no hand is lost to rounding any more.
- It does not fix the shortage. A fifth to two fifths of the work the land needs is still not done, because what is missing is family labour, not hired hands: the land wants far more hands than the households living on it have adults. Hiring every landless adult on the countryside covers only 4 to 5 percent of the land's need.
- And the kingdom's path swings as wildly as every other change in this model: up a fifth on seed 7, down a half on the other two. So the rounding is a real defect, worth fixing on its own terms, but it is not the thing that holds the countryside back.

## What holds the countryside back (design choice, to be measured next)
The land asks for more hands than the households on it have. Either the land per household is too high, or the hands per unit of land is too high, or households are not being formed on the land. The next unit measures which.

## Limits
Three seeds, year 400, one runner, one changed line; the copy is mine, nothing is proposed to the owner yet.
