# Two of the ruler's fourteen levers do nothing at all

Measured 2026-12-11 with the economy built the way the game builds it, one setting changed at a time from the neutral
default, a hundred and twenty years each, seed 5; and the two settings that changed nothing re-run on seed 13. Nothing in
the working copy was changed.

## The sweep, seed 5, at year 120

| the setting, changed alone | population | workshops | landless | inequality of wealth | rich | the crown's purse | town wage |
|---|---|---|---|---|---|---|---|
| the default | 6,705 | 108 | 0.051 | 0.423 | 0.494 | 748 | 3.042 |
| thrift 0.2 | 5,701 | 91 | 0.058 | 0.426 | 0.470 | 592 | 3.065 |
| thrift 3.0 | 7,012 | 223 | 0.068 | 0.423 | 0.440 | 1,043 | 3.051 |
| schooling 0.2 | 7,354 | 119 | 0.074 | 0.421 | 0.352 | 604 | 2.379 |
| schooling 3.0 | 8,337 | 217 | 0.059 | 0.424 | 0.413 | 848 | 2.076 |
| trust 0.1 | 9,446 | 35 | 0.076 | 0.364 | 0.141 | 431 | 0.533 |
| trust 0.5 | 8,241 | 214 | 0.048 | 0.400 | 0.416 | 984 | 2.021 |
| tax rate 0 | 6,972 | 117 | 0.067 | 0.406 | 0.443 | 0 | 3.256 |
| tax rate 0.5 | 9,377 | 268 | 0.068 | 0.639 | 0.277 | 7,296 | 2.591 |
| tax threshold 0 | 7,206 | 137 | 0.049 | 0.449 | 0.406 | 900 | 2.661 |
| tax threshold 4 | 6,937 | 263 | 0.056 | 0.396 | 0.502 | 354 | 2.676 |
| relief share 0 | 7,208 | 139 | 0.068 | 0.396 | 0.305 | 5,543 | 2.472 |
| relief share 1 | 6,952 | 119 | 0.042 | 0.416 | 0.472 | 283 | 2.296 |
| property 0.5 | 7,432 | 94 | 0.055 | 0.325 | 0.230 | 343 | 2.560 |
| property 0.9 | 6,303 | 158 | 0.064 | 0.401 | 0.376 | 676 | 2.142 |
| favouritism 0.5 | 6,705 | 108 | 0.051 | 0.423 | 0.494 | 748 | 3.042 |
| favouritism 1.0 | 6,705 | 108 | 0.051 | 0.423 | 0.494 | 748 | 3.042 |
| no movement | 6,705 | 108 | 0.051 | 0.423 | 0.494 | 748 | 3.042 |
| no workshops at all | 12,112 | 0 | 0.083 | 0.202 | 0.115 | 338 | 0.217 |
| no ground for households | 72,321 | 2,380 | 0.348 | 0.956 | 0.006 | 0 | 0.245 |
| permit 1 | 8,301 | 124 | 0.071 | 0.448 | 0.339 | 701 | 2.619 |
| permit 3 | 6,723 | 171 | 0.078 | 0.464 | 0.452 | 992 | 3.042 |
| craft forbidden | 8,293 | 125 | 0.046 | 0.403 | 0.343 | 484 | 2.526 |
| trade forbidden | 6,790 | 93 | 0.043 | 0.422 | 0.403 | 467 | 2.765 |

## The two that do nothing

**Favouritism does nothing, at any value.** Setting it to a half and to the whole produced the same kingdom to the digit:
same population, same workshops, same inequality, same purse, same wage. Seed 13 agrees.

**Forbidding movement does nothing.** With movement forbidden the kingdom is the default kingdom to the digit, on both
seeds.

**The likely reasons, not confirmed.** Favouritism cuts the tax rate for the top tenth, and the tax is capped by the coin a
household holds; if the richest households are already paying the cap, cutting the rate changes nothing. Movement only
happens when the town wage beats the farm wage by a margin, and the farm wage is pinned at four while the town wage ends
at three, so nobody wants to move and forbidding it changes nothing.

## What it says

**Two of the fourteen levers a ruler would hold are dead.** A player given them would turn them and see nothing happen,
which is the worst thing a lever can do.

**The live ones are strong and some are cliffs.** Forbidding ground for households takes inequality from 0.423 to 0.956
and the population from six thousand to seventy two thousand; forbidding workshops takes inequality the other way, to
0.202, and the rich from half the kingdom to a ninth; a tax rate of a half multiplies the crown's purse tenfold and takes
inequality to 0.639.

**Trust is the sharpest of the culture seams.** At a tenth, workshops fall from a hundred and eight to thirty five and the
rich from half the kingdom to a seventh.

## What it means

The ruler's panel, if it were ever built, would need two dials removed or fixed, and the rest labelled as cliffs rather
than dials: a small turn of three of them moves the kingdom more than any other change measured in this series.

Nothing in the working copy was changed and nothing was tuned.
