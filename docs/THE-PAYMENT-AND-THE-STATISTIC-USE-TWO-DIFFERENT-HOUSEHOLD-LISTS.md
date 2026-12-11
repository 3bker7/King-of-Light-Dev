# The payment and the statistic use two different household lists

Read from the model's code on 2026-12-12, to explain the misses measured in the two notes before this one. **This is a
hypothesis with a mechanism, not a measurement**, and it is labelled as such.

## What the code does

- The year's incomes are computed against one reading of the households, taken at the start of the income step.
- The relief is paid to the households in **that** reading, to the head of each.
- The poverty statistic the model reports is computed from a **fresh reading of the households at the end of the year**,
  after marriages, deaths, births and homestead claims have moved people between households.

## What that would explain

**A household formed during the year is in the statistic and not in the payment**, so it appears poor and unpaid in its
first year, which is exactly the shape of the misses: no land, one adult, no income.

**And a household that dissolved during the year is in the payment and not in the statistic**, so its relief is spent on
people who are now counted somewhere else.

**Together those two would produce the pattern measured**: most poor households paid, one to three missed, and the paid
ones receiving more than their gap because the pool of recipients is smaller than the pool of need.

## What would settle it

One run that prints the household list used for the payment beside the list used for the statistic, and says which
households are in one and not the other. That is a small change to the instrumented copy and it is the next measurement
this series should make.

Nothing in the working copy was changed and nothing was tuned.
