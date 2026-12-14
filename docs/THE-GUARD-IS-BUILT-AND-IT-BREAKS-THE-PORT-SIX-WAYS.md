# The guard is built, and it breaks the port six ways

The decision was to apply the wage guard in the model rather than in a throwaway copy: a wage permanently zeroed by a
year with no firms is arithmetic damage, not a wage outcome. I built it, ran the suite, and it does not go in as it
stands. This note is what happened.

## What is built

`EconomyWageRule.ts`, new: the model's own rule with one condition added, `nextTownWage({ wage, demand, supply, adjust,
floor, ceiling })`. A year with no demand or no supply returns the wage unchanged; any other year moves it by the
shortage and clamps it to the floor and the ceiling. Nothing else about the rule is different, and no number in it is a
design choice. `tests/noor-brain-wage-rule-test.ts`: sixteen checks, all passing, including seventy-eight years without
firms not ending the wage, the next year with firms moving it again, and the known limit stated openly: a wage already at
zero that faces demand stays at zero, because this file does not invent an anchor.

## What it does to the kingdom, measured in the model

One line in `laborMarket()` calling that rule. Five seeds, eighty years, medians, the repo's own tree:

| floor | wage share | town wage | employed | people paid | poverty | population | firms |
|---|---|---|---|---|---|---|---|
| 0, before | 0.0% | 0.000 | 27 | 0 | 9.5% | 297 | 9 |
| 0, after | **10.0%** | 0.659 | 30 | 40 | **6.9%** | 303 | 13 |
| 0.35, before | 15.8% | 2.342 | 24 | 26 | 6.7% | 346 | 11 |
| 0.35, after | 13.9% | 0.938 | 18 | 23 | **8.1%** | 329 | 4 |

The wage never reaches zero in any of the five seeds once the guard is in.

**And the floor's own case gets slightly worse**: 6.7% poverty before the guard, 8.1% after, with fewer firms and a lower
wage. The floor was not only masking the bug; the kingdom that had the bug also had a floor that lifted the wage to 2.34
coin, and the corrected kingdom settles at 0.94. Any sentence about what the floor does has to be measured again after
the guard, not before it.

## What it breaks

Six checks in `tests/noor-brain-economy-brakes-test.ts` fail with the guard in and pass without it, and they are the
port's parity contract:

- "with the brakes off the run is unchanged: every column of every year, to a rounding of the last bits": 1,016 of 5,160
  cells identical, 4,144 differ from year 2.
- "with the brakes on the braked kingdom is the reference's, to the man": identical for 10 years, then parted at year 11.
- "until the port's drift first shows, the know-how, food price and living standard are the reference's": drift first
  shows at year 4.
- "the starvation draw is the reference's: the same births, deaths and people every year": parted at year 39.
- and two more that read from those.

That is not a bug in the guard: it is the guard doing what it says. The model's whole reason for existing is to reproduce
its reference for the same seed and settings, and a corrected wage path stops it doing that. **The parity contract and
the correction cannot both be the default.**

## What is not done, and why

The one line is **reverted**. The working copy is untouched, the module and its test are in, and the measurement above was
made with the line in place and taken out again. Applying it is a decision about the port's contract, which is his, not
mine, and not a thing to slip in under an instruction about a bug.

The two shapes it could take, both one line and both measurable the same way:

1. **The guard becomes the default and the parity contract yields**, with the six checks re-baselined against the
   corrected model. The port stops being a bit-for-bit port and becomes the model, which is a real change in what this
   codebase is for.
2. **The guard goes behind a setting** that defaults to the reference behaviour, so the port stays a port and a kingdom
   that wants a wage which survives a year without firms turns it on. The default kingdom keeps the defect.

There is no third option that keeps both, and I am not going to pretend there is.
