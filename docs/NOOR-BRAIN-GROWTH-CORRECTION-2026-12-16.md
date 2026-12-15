# Correction: the households were not the reason, and the first capacity curve was wrong

16 December 2026. This note corrects a finding reported an hour earlier, and records what replaced it.

## What was said, and what was wrong with it

The first wiring of the new birth rule into the model's own kingdom (`docs/NOOR-BRAIN-KINGDOM-GROWTH-WIRING-2026-12-16.md`)
measured that the rule refused 97 to 98 births in a hundred, and I read that as "the households are too poor to
reproduce". The number was right and the explanation was wrong, for two reasons.

**The first reason: the curve, not the households.** `capacityMultiplier` in `EconomyFertility` held a household back
once it had more than one and a half dependants per working adult. In this model a household of five with one working
head is ordinary, so almost every family was zeroed by that term alone - the rule was refusing the shape of a normal
household, not its poverty. The curve now runs from two dependants per worker (no penalty) down to six (no capacity),
and the test that used to assert "three dependants per hand means no birth" now asserts the opposite, with seven as the
barren case.

**The second reason: the count mixed two things.** `fertilityDraws` counted every household-year evaluated, so a year in
which the household's own rate produced no birth at all was recorded as a refusal by the kingdom. The adapter now
separates the two: `drawn` (the household's rate produced a birth) and `refused` (a birth was drawn and the kingdom said
no). Only the second is a refusal.

## What the corrected measurement says

`runKingdom`, forty people, a hundred years:

| seed | old purse rule | new rule, before the correction | new rule, after |
|---|---|---|---|
| 7 | 40 -> 0, 14 births | 40 -> 0, 4 births, "174 of 178 refused" | 40 -> 4, 17 births, 0 of 17 refused |
| 3 | 40 -> 30, 66 births | 40 -> 0, 7 births, "430 of 437 refused" | 40 -> 0, 21 births, 0 of 21 refused |
| 11 | 40 -> 0, 2 births | 40 -> 0, 0 births, "34 of 34 refused" | 40 -> 0, 0 births, 0 of 0 refused |

And the income reading on the same kingdom, at year forty:

- seed 3: twelve households, none below its keep, median household holding a hundred and sixty-seven months of its keep,
  ten of twelve able to carry one more dependent today.
- seed 7: three households, none below its keep, median two hundred and sixty-seven months, all three able to carry one
  more.

So the households are not poor, the kingdom's gate refuses none of the births it is offered, and the kingdom still
shrinks. What is left is the number of births the households produce at all, and the deaths: seed 7 draws seventeen
births against fifty-three deaths in a century.

## What that points at next

Not the birth rule, and not relief. The next question is why so few births are produced in the first place - how many
households contain a married couple of child-bearing age at all, and how long a household stays in that state. That is
household formation and marriage, which the model already simulates, and it is where the next measurement goes.

The lesson kept in the model: a curve that encodes a guess about normal households will refuse normal households, and a
count that mixes "nothing happened" with "the kingdom said no" will hide it.
