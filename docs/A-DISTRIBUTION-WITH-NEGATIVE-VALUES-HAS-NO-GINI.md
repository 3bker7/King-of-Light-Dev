# A distribution with negative values has no gini

Recorded 2026-12-11 from a measurement that returned an impossible number. No run of its own beyond the correction.

## What happened

The first pass of the poverty sweep computed the inequality of income per adult across households, and one kingdom at
year 60 came back with **5.509**. A gini coefficient lies between zero and one. The number was not a finding, it was my
arithmetic: the formula sums the sorted values weighted by their rank, and a single negative value in the list moves the
sum past what the formula can carry.

## What the model does

Sixteen people in six and a half thousand report a negative income, from a tax charged to a head or a workshop closing at
a loss. Their households are few: nought to three in any of the five kingdoms at the four years measured.

## The correction

Households with a negative income are excluded from the inequality figure and counted beside it. The corrected figures
across five kingdoms and four years run from **0.195 to 0.466**, which is a range a gini can have.

## What it says

**The series has now had three measurement artefacts that looked like findings**: the adult-equivalent buckets, the wage
that was not a number, and this. All three were caught by the same rule: check the range of a number before believing it.

**And it leaves a real question unanswered**: what a kingdom's inequality is when a few households have less than
nothing. There is no standard answer, and this series does not need one yet because the households involved are nought to
three.

Nothing in the working copy was changed and nothing was tuned.
