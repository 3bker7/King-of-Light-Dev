# The gate across six seeds and two constructions: nothing grows, and the cost follows people and days

**What the kingdom is made of, first line as the rule says:** the game's own fresh state, which already carries eight house
units, a mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a well, a farm and a sea, plus six neutral
villages on the grid. On top of that the plain four (a well, a sea, a farm and a house) are placed on four of its plots and
the tax policy takes fifteen per cent.

**Units.** The heavy village steps 90 game days at a time and takes forty steps to reach ten game years. The light village
steps 30 game days at a time and takes a hundred and twenty steps to reach the same ten game years. One tick is 24 game
seconds and one game day is 3,600 ticks in both. Every step in every reading reports `wasCapped` false, because the path's
cap is 90 game days per call and neither step exceeds it.

**The two constructions, described separately and never mixed:**
- **Heavy**: the crown's six non-labour buildings (mosque, mill, palace, diamond shop, signal tower, wheat farm) become a
  shop with a house above each, so the village gains paid seats and housing without losing food, water or shelter.
- **Light**: two of those six become a shop with a house above, so the change in seats is smaller and the village keeps more
  of its original shape.

## The six readings

| seed | construction | y1 | y2 | y3 | y4 | y5 | y6 | y7 | y8 | y9 | y10 | peak | end |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4242 | heavy | 34 | 26 | 30 | 21 | 32 | 24 | 18 | 24 | 25 | 16 | 38 | 16 |
| 11 | heavy | 37 | 38 | 26 | 18 | 28 | 28 | 35 | 26 | 20 | 17 | 40 | 17 |
| 42 | heavy | 31 | 50 | 36 | 22 | 15 | 26 | 18 | 23 | 23 | 20 | 50 | 20 |
| 101 | light | 36 | 43 | 31 | 27 | 38 | 39 | 33 | 36 | 25 | 32 | 45 | 32 |
| 7777 | light | 23 | 19 | 21 | 40 | 46 | 34 | 27 | 33 | 39 | 43 | 46 | 43 |
| 20261209 | light | 24 | 32 | 53 | 34 | 26 | 32 | 40 | 45 | 42 | 40 | 55 | 40 |

**The direction is the same in both constructions.** Every seed rises, falls, and rises again; none of the six climbs
across the ten years, and the peaks sit between 38 and 55 against a plain village that peaks at 44. The highest reading in
the whole set, seed 20261209 at 53 in its third year, is followed by a fall to 26 by year five.

## The gate, step by step

The growth rule needs three things at once: satisfaction at least 60, housing capacity above the population, and fewer
employed adults than job seats.

- **Employed adults were below job seats in only 2 of 40 steps on seed 4242, 6 of 40 on 11, 6 of 40 on 42, 22 of 120 on 101,
  24 of 120 on 7777 and 23 of 120 on 20261209.** The vacant seat almost never exists, so the growth rule almost never fires.
- **Satisfaction sat below its sixty gate for half the steps**: 20, 21 and 22 of 40 on the heavy seeds and 84, 61 and 54 of
  120 on the light ones, and dropped below the thirty-five shrink gate a handful of times on every seed.
- **Housing capacity was 65 on the heavy village and 45 on the light one**, and the population reached or passed capacity on
  four seeds, so housing was not what stopped them either.

## The cost, learned the hard way

**The cost of a reading follows the number of people and the number of game days simulated, not the number of shops.** The
light village, built to be five times cheaper, ran at almost the same cost per game day as the heavy one, and a 90-day step
outgrew a two-minute call on both. Splitting the step to 30 game days did not change the total cost; it only made each
piece finish and save. That is why three seeds were read on the heavy village and three on the light one rather than all
six on the same one.

## What this establishes

**Nothing in the game as it stands turns more buildings into growth.** Three constructions before this (plain, with an
employer, richer) and two here, across eighteen seed-readings, and every one settles in a band and then falls. The one
thing that would change it is a rule that makes growth proportional to the people already there, with housing and paid work
following the people rather than the people following the buildings. That recommendation, and the evidence behind it, is in
the note for Biro and Moos.
