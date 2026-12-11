# The two birth numbers are the strongest brake in the model

Measured 2026-12-10 with the economy built the way the game builds it, seeds 5 and 13. Two runs each: the model
as it stands, and the model with the two fertility elasticities set to zero, which is the only change. No file
in the working copy edited, no number moved.

## What the two numbers are

Births per person per year are

    0.45  x  (income ratio) ^ -0.28  x  (skill) ^ -0.18

with the income ratio clipped between 0.2 and 8 and skill between 0.5 and 3. All three numbers are authored; the
model's own note says the 0.45 was "tuned only so the kingdom reaches 100k inside a plausible span". Both
elasticities are negative, so richer households have fewer children and more skilled households have fewer.

## What turning them off does

| | seed 5 | seed 13 |
|---|---|---|
| births per year, last ten years, as the model stands | 211 | 507 |
| births per year with both elasticities at zero | 1,432 | 1,859 |
| population at year 120, as it stands | 6,705 | 15,343 |
| population at year 120, elasticities at zero | 33,639 | 43,612 |

**The two elasticities cut births by 85 and 73 percent.** The kingdom is five times and nearly three times
larger at year 120 without them.

## The kingdom does not reach a hundred thousand inside the shadow

With the elasticities as they stand, the population passes 100,000 at year 186 on seed 5 and year 163 on seed 13.
The shadow the game runs stops at 120 years, so the played world never sees a kingdom of a hundred thousand
people. At the year it stops, the kingdoms hold 6,705 and 15,343 people.

## Why the effect is so large

Both multipliers are below one for most people for most of the run. A household with twice the average income
gets 2^-0.28, which is 0.82 of the births; a person with twice the median skill gets 2^-0.18, which is 0.88. In
a kingdom where the median skill is 1.78 and most households are above the average income as the economy grows,
both multipliers sit under one for the bulk of the population and compound. Six tenths of a birth per person
becomes a tenth.

## What is design and what is measured

The direction is authored: the model's author chose that richer and more skilled people have fewer children. The
size is measured: 85 and 73 percent of all births, and the difference between a kingdom of seven thousand and
one of thirty-three thousand at the same year.

## What it means

These two numbers are the reason the population is small enough for every household to be modelled by hand, and
they are also the reason the shadow's hundred and twenty years never reach the scale the model's note was aiming
for. Both facts belong on the decisions page next to the shadow's horizon, because moving the horizon and moving
these two numbers do the same thing to the size of the kingdom.

Nothing was tuned.
