# The farm wage is pinned at four, and the countryside ends up paying more than the town

Measured 2026-12-11 with the economy built the way the game builds it, seeds 5 and 13, reading the model's five
prices at years 20, 60, 100 and 120. The ceiling is read in the code. No file edited, no number moved.

## Seed 5

| year | food | ground | town wage | farm wage | basket |
|---|---|---|---|---|---|
| 20 | 0.82 | 7.75 | 0.279 | 0.351 | 0.88 |
| 60 | 0.64 | 7.28 | 0.298 | 0.473 | 0.77 |
| 100 | 0.49 | 7.47 | 2.311 | 4.000 | 0.67 |
| 120 | 0.45 | 8.56 | 3.042 | 4.000 | 0.64 |

## Seed 13

| year | food | ground | town wage | farm wage | basket |
|---|---|---|---|---|---|
| 20 | 0.88 | 8.26 | 0.269 | 0.200 | 0.92 |
| 60 | 0.67 | 7.26 | 0.255 | 0.315 | 0.79 |
| 100 | 0.57 | 7.76 | 2.902 | 4.000 | 0.72 |
| 120 | 0.51 | 8.74 | 2.343 | 4.000 | 0.68 |

## What it says

**Food and the basket fall, ground barely moves, the town wage multiplies, and the farm wage stops.** By year 100
both kingdoms pay the farm hand exactly 4.000, and they pay it still at year 120.

**Because it is a ceiling in the code.** The farm wage is the town wage times seven tenths, scaled by the demand for
farm hands against the supply, and then held between a floor and four. Once the kingdom grows past the point where
that formula would pay more than four, four is what it pays.

**So the countryside ends up paying more than the town.** At year 120 the farm wage is 4.000 against a town wage of
3.042 and 2.343: thirty one and seventy one percent higher.

**The basket falls faster than food.** The basket goes 0.88 to 0.64 while food goes 0.82 to 0.45, so a basket costs
more than a unit of food by the end, which is what a basket of several things does.

## What it means

The farm wage is the one price a player would notice immediately if it were wired: it stops moving, and the
countryside it describes pays better than the town. Nobody chose that outcome; it is the ceiling biting after year
100 on both kingdoms.

That is a fact for the wiring decision, not a proposal. It is also a number worth putting in front of Ahmed,
because a ceiling of four is a number somebody typed, and the model has now run past it.

Nothing was tuned.
