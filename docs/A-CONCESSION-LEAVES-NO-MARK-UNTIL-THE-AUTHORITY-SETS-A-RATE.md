# A concession leaves no mark until the authority sets a rate

> ## CORRECTION, added after the fact: the title and the "before" table below are wrong
>
> **A concession does land on a default kingdom.** The claim that it had no handle was my reading, not the model's
> behaviour, and it came from a mismatch: the experiment ran the model out of a copy taken before the concession was
> wired into the tax, and called the newer concession module from the repo outside that copy. The module wrote a field the
> copy never read. Run again from one source tree, the concession bites exactly as designed.
>
> The corrected measurement, three seeds, sixty years, a quarter of the crown's take given up every year, the repo's own
> model with no relief patch in it:
>
> | seed | effective rate at year one | first divergence | treasury at year sixty |
> |---|---|---|---|
> | 5 | 0.1350 against 0.1800 | treasury, income and the tax take at year 2; prices at 3; poverty at 31 | 146.6 against 124.9 |
> | 13 | 0.1350 against 0.1800 | treasury, income and the tax take at year 6; prices at 7; poverty at 59 | 100.1 against 84.5 |
> | 17 | 0.1350 against 0.1800 | treasury, income and the tax take at year 6; prices at 7; poverty at 31; firms at 41 | 245.5 against 197.7 |
>
> And the setting makes no difference: an authority with no rate falls back to the settings' eighteen percent, so
> "unset" and "eighteen percent" give the same numbers, seed for seed.
>
> What survives from the pass: the trace module, its tests, and the finding that a concession does leave a permanent mark
> and in a readable order. What does not survive: the title, the "nothing diverged" row, and the paragraph explaining why
> a default kingdom could not feel a concession. They are left below as written, not deleted, because a wrong claim that
> is quietly removed is a wrong claim that will be made again. The treasury figures in the table below are also from the
> older copy, which carried the relief patch, so they are not comparable with the corrected ones above.

The second of the six ranked candidates from the outside pass, turned into a measured improvement. Every figure is
measured in the repo.

## The candidate

Make political decisions leave a permanent mark, and prove it with matched experiments decomposed year by year,
"recording when each underlying variable first diverges rather than discovering at year 600 that the tax base moved".

## Before: the concession measured against its own kingdom

The crown's concession is a share of its own take given up. Run against a matched kingdom with no concession, a quarter
given up every year for sixty years, three seeds, eight variables: the treasury, the tax take, total income, poverty,
population, firms, the land price and the food price.

| the kingdom's authority | what diverged |
|---|---|
| **rate unset, which is the model's default** | **nothing, in any seed, in any variable, in sixty years** |
| rate set to eighteen percent | everything, and in an order worth reading |

With a rate set, the trace names the years:

| variable | the year it first moved |
|---|---|
| the tax take, the treasury, total income | two to six |
| the land price, the food price | three to seven |
| poverty | seventeen to fifty |
| population | twenty-eight to fifty |
| firms | thirty-two to fifty-two |

And the consequence is permanent: the treasury at year sixty falls from 95.5 to 20.3, from 18.3 to 1.6 and from 131.4 to
0.5 in the three seeds.

## Why the default kingdom sees nothing

`neutralAuthority()` sets `tax_rate: null`. The concession multiplies that field by one minus the share given up, and the
guard in the concession function refuses to touch anything that is not a number, so on a default kingdom it returns zero
and does nothing. The tax the kingdom actually pays is read from the settings instead, which the concession never reaches.

**So the concession is not ineffective: it has no handle.** The model's own default is a kingdom whose ruler never set a
rate, and in that kingdom no political gesture about tax can land at all.

## After: the trace

`src/ai/noor-brain/economy/EconomyDivergenceTrace.ts`, a new module that takes two runs' yearly readings and reports, per
variable, the first year they differ beyond a relative tolerance, both values at that year, the gap at the end, and the
order the variables moved in. `describeTrace` prints it as the lines above.

It decides nothing and reads no economy: hand it two series and it says where they part.

## Verdict: adopted

It measures what the candidate asked for and the model could not say before: **which variable moved first, and in what
order**. On the concession it produces the finding above; on any matched pair it produces the same reading, so the claim
is repeatable rather than anecdotal.

## What is honest about it

- **It is not wired.** New files only: the module and its test.
- **The concession itself is not fixed**: this pass measures that it has no handle on a default kingdom and does not
  change that. Whether the authority should carry a rate by default is a design question, and it is Ahmed's.
- **The order of divergence is a property of the model's year**, not a claim about which cause is more important: a
  variable that moves first is a variable the year's arithmetic reaches first.

`tests/noor-brain-divergence-trace-test.ts`: nineteen checks, all passing, including that a run against itself has no
first divergence, that a rounding tail is not called a decision, that unequal runs stop at the shorter one, and that a
variable only one run carries is reported missing rather than crashing the comparison.

Nothing in the working copy was changed and nothing was tuned.
