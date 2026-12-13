# One number calls two kingdoms the same when their poverty is not the same

The third of the six ranked candidates from the outside pass, turned into a measured improvement. Every figure below is
measured in the repo: five seeds, forty years each, the live model with the measured relief fix in place.

## The candidate

Replace the single poverty number with a household welfare model: income security, consumption security, asset security
and persistence, with categories for the temporarily poor, the chronically poor, the asset-poor, the income-poor but
asset-secure, and the subsistence-insecure. Keep the existing counter as the comparable headline, but stop letting it
stand for the kingdom's welfare.

## Before: what the one number says about five kingdoms at year forty

| seed | households | below one basket | hungry this year |
|---|---|---|---|
| 5 | 62 | 27.4% | 9 |
| 13 | 73 | 38.4% | 12 |
| 17 | 61 | 26.2% | 6 |
| 23 | 66 | 31.8% | 11 |
| 29 | 75 | 36.0% | 7 |

Now the pair the headline cannot tell apart. Seeds 5 and 17 sit **1.19 points** apart on the headline, 27.4% against
26.2%. On everything else that makes them different societies:

| | seed 5 | seed 17 |
|---|---|---|
| below one basket | 27.4% | 26.2% |
| subsistence-insecure, short of food at year forty | **14.5%** | **9.8%** |
| chronically poor, below one basket in half their years | **8.1%** | **16.4%** |
| income-poor but holding three or more baskets of net worth | **11.3%** | **4.9%** |
| secure | 66.1% | 68.9% |
| households hungry at year forty | 8 | 6 |

Same headline. In one, half again as many people are short of food; in the other, twice as many are poor as a standing
condition rather than a bad year, and the poor mostly have nothing behind them. A ruler told "27%" and "26%" would think
he was looking at the same kingdom twice.

## What the record says that the year cannot

Chronic is a property of the record, not of the day. Of the twenty-three poor households across the five seeds at year
forty, most were poor in at least half their observed years: the chronic count is 5, 4, 10, 7 and 12, against a
temporarily-poor count of 0, 1, 0, 0 and 4. **In this model poverty is mostly not a bad year. It is a standing state**,
and the headline has no way to say so.

## After: the reading

`src/ai/noor-brain/economy/EconomyHouseholdWelfare.ts`, a new module that reads each household's own record year by year
and puts it in one of six categories, in this precedence:

| category | what it means |
|---|---|
| subsistence_insecure | ended the year short of the food it needed |
| chronically_poor | below one basket in at least half its observed years, three years minimum on record |
| income_poor_asset_secure | below one basket this year, holding three or more baskets of net worth |
| temporarily_poor | below one basket this year, no record of it, no cushion |
| asset_poor | above one basket this year, owns no land, no capital, under a basket of coin |
| secure | everything else |

The headline is kept exactly: below one basket in the last year observed, over the households observed. It is the first
line of the reading, and the categories are added beside it, not instead of it.

## Verdict: adopted

It measures better than the headline on the only test that matters: two kingdoms the headline calls identical, 1.19
points apart, are 8.3 points apart in chronic poverty and 4.7 points apart in hunger. That difference is a fact about
those two kingdoms that the model could not state before this pass.

## What is honest about it

- **It is not wired.** New files only: the module and its test.
- **The asset-poor category is empty in the model.** Not one household in any of the five seeds, 61 to 75 households
  each, is above the line and owns nothing at year forty. The category is sound arithmetic and it is exercised in the
  tests, but in this model it currently counts nobody, so its usefulness here is unproven rather than shown.
- **Three thresholds are design choices, not measured results**: chronic at half the observed years, a cushion at
  three baskets, hunger at the engine's own five percent. Each is an option a caller can change, and none was tuned to
  produce the table above.
- **The panels cover forty years and only households that existed**: a household that died before year forty leaves a
  shorter record, and a one or two year record can never be called chronic by construction.
- **The category split does not by itself prove a society is worse off.** It says what kind of poverty a kingdom has,
  not how much of it there is; the headline still answers that question and is still the number to compare across
  kingdoms.

`tests/noor-brain-household-welfare-test.ts`: thirty-six checks, all passing, including that the headline is preserved
unchanged, that a one-year record is never chronic, that a household above the line owning nothing is invisible to the
headline, that hunger outranks a cushion, and that every household lands in exactly one category.

Nothing in the working copy was changed and nothing was tuned.
