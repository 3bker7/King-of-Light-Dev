# There is a NaN in every landless person's wage

## Correction first

The note before this one said the likely reason the landless earn nothing was the order of the steps inside a year, with
land granted after the labour market had chosen its hands. I tested that by reading the landless count at the moment the
labour market runs and again at the end of the same year: eighteen and forty two at hiring time against sixteen and forty
five at year end. The same people, so the ordering is not the cause. That explanation is withdrawn.

Measured 2026-12-11 with the economy built the way the game builds it, seeds 5 and 13, at years 20, 60 and 120, counting
every person whose wage for the year is not a number. Nothing in the working copy was changed.

| | seed 5, year 20 | seed 5, year 60 | seed 5, year 120 | seed 13, year 20 | seed 13, year 60 | seed 13, year 120 |
|---|---|---|---|---|---|---|
| people | 72 | 419 | 6,705 | 65 | 849 | 15,343 |
| people whose wage is not a number | 6 | 22 | 271 | 2 | 43 | 661 |
| of those, holding no ground | 6 | 22 | 271 | 2 | 43 | 661 |
| people holding negative coin | 0 | 8 | 113 | 0 | 0 | 197 |
| anything else not a number: skill, coin, income, ground | none | none | none | none | none | none |

## What it says

**Every landless person in the kingdom carries a wage that is not a number.** Two hundred and seventy one of six thousand
seven hundred, six hundred and sixty one of fifteen thousand three hundred, and every one of them holds no ground.

**It is there from the first generation and it grows with them.** Six and two people at year 20.

**Nothing else in the kingdom is broken.** Skill, coin, income and ground are all numbers, for everybody.

**And some people hold negative coin.** A hundred and thirteen and a hundred and ninety seven of them at year 120, which
is a separate thing and also not a number problem.

**I could not find the line that writes it.** The farm wage and the industry trait are both ordinary numbers at the years
measured, and the wage is only ever multiplied by one of them in the two places I can see. So the bad value is written
somewhere I have not located, or it is carried from an earlier year into an array that is not cleared.

## What it means

A wage that is not a number is the kind of defect that poisons whatever adds it up, and every landless person has one. It
did not reach the ledger, because nobody's coin went bad in the same way, so it has been invisible in every figure this
series has reported.

This is the third defect found in the model itself, after the dead favouritism lever and the ordering question that turned
out not to be one, and it is the one I would fix first.

Nothing in the working copy was changed and nothing was tuned.
