# Two groups that look the same today did not live the same years

The fourth of the six ranked candidates from the outside pass, turned into a measured improvement. Every figure below is
measured in the repo: five seeds, forty years each, the live model with the measured relief fix in place.

## The candidate

Give social groups a memory. For each group track its current position, what it has paid, what it has received, past
concessions, broken promises, how long deprivation has lasted and how much influence it believes it has. Twenty years of
heavy payment should not look like one year of it, and a concession should not wipe out history on the day it lands.

## Before: what the model keeps about a group

The model reads a group's year: how many households, whether they are short of what they need, how much say they seem to
have, and it keeps a short record of the loud events, a riot or a flight, that fades by half every thirty years. What it
does not keep is the account. The coins themselves pass through a ledger that records every movement by payer, cause and
year, and then the year ends and nothing adds them up per group. The tax a household paid over forty years is knowable
only if somebody keeps the sum.

So here is a pair of kingdoms whose landless households are, on every field the model reports today, the same households.

| | seed 5 | seed 17 |
|---|---|---|
| landless households at year forty | 2 | 2 |
| what they paid in year forty | 0.00 | 0.00 |
| short of their needs in year forty | no | no |
| **years on record short of their needs** | **14** | **16** |
| **longest unbroken run** | **5** | **8** |
| **what they received over forty years** | **13.00** | **15.38** |
| **how their believed influence moved** | **+0.04** | **-0.22** |

Same present. One group has gone without for eight years running; the other has never managed more than five in a row.
The model's own report cannot tell a reader which kingdom he is in.

The landed households show the same blind spot with money instead of years:

| seed | households at year forty | paid in year forty | paid over forty years | years short of need |
|---|---|---|---|---|
| 5 | 18 | 3.93 | 40.63 | 2 |
| 13 | 21 | 0.23 | **2.23** | 0 |
| 17 | 22 | 3.21 | **56.49** | 7 |
| 23 | 24 | 1.54 | 9.14 | 0 |
| 29 | 20 | 0.60 | 4.20 | 3 |

Two kingdoms with twenty-one and twenty-two landed households, both paying a couple of coins this year, are **twenty-five
times apart** in what those households have paid over the record, and one has had seven years of need against the
other's none.

## After: the account book

`src/ai/noor-brain/economy/EconomyGroupMemory.ts`, a new module. The caller names the groups, records each year's payment
and receipt, says whether the group was short that year, and records concessions and promises. The module keeps the
totals, the unbroken runs, the age of the last concession in years of record, the promises kept, broken and still open,
and how far the believed influence has moved. `samePresent` says whether two groups look alike today, and
`recordDifference` lists where their records do not agree.

It carries no poverty line and no weight of its own: a year is deprived only if the caller says so, and a promise is
open until somebody settles it. Open is never quietly counted as kept.

## Verdict: adopted

It answers the question the model could not: two groups identical on every field the kingdom reports today, and 5
against 8 years of unbroken need behind them. That is the difference the candidate asked for, measured, not assumed.

## What is honest about it

- **It is not wired.** New files only: the module and its test.
- **The influence field is a stand-in in the measurement.** The model has no reading of how much say a group believes it
  has, so the run above puts the group's share of the kingdom's adults in that field. The field belongs to the caller;
  nothing in the module invents a belief.
- **The two big groups empty out.** By year forty almost every household in this model holds land, so the landless and
  townsmen groups have two households or none. Their records mostly describe years when they existed, and the pair above
  was chosen because both still had two households. A group's account does not disappear when its households do.
- **A record is not a cause.** The account says a group paid for twenty years and went without for eight; it does not
  prove that the payment caused the deprivation. That link is a question for the model's own rules, not for this book.
- **The concession and promise parts are unexercised in the model.** No concession and no promise was recorded in these
  runs, because the model has neither; both are tested at the module level only.

`tests/noor-brain-group-memory-test.ts`: thirty-eight checks, all passing, including that a concession does not erase the
deprivation before it, that a concession dated off the record is not aged against it, that an unsettled promise is never
counted as kept, that two groups with the same present are still told apart by their records, and that nothing divides by
zero when a group has no households.

Nothing in the working copy was changed and nothing was tuned.
