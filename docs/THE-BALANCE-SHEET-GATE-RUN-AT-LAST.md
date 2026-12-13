# The balance sheet's gate, run at last

> ## CORRECTION, same day: the ten-fold difference is over forty years, not in year forty
>
> The table below was headed "year forty" and the column "tax taken" was the tax the kingdom collected **over the whole
> forty years**, because the counter was left running across the loop. In the fortieth year alone the two kingdoms are
> nearly equal: **4.03 coin for seed 5 against 3.74 for seed 23**, on incomes of 44 and 50, with 15 of 17 households
> above the line in the one and 20 of 23 in the other, one household in each capped by its cash, and the top four payers
> carrying 51.5% and 54.1% of the year's tax.
>
> **And the year-forty figures in this block are themselves wrong.** 4.03 and 3.74 were recomputed with a one-basket
> threshold; the model's threshold is two. The real fortieth-year tax is 0.92 against 0.52, and the diagnosis is in
> `THE-TAX-COMES-FROM-THE-ONE-HOUSEHOLD-ABOVE-TWO-BASKETS.md`. The gate still passes on the forty-year totals, which are
> read from the payments the model made.
>
> So the gate still passes and it passes for a sharper reason: two kingdoms that end forty years with the same wealth,
> 579 and 591 coin, have collected **ten times different tax over the forty years** - 35.10 against 3.43 - and are almost
> identical in the fortieth year. One taxed steadily and the other barely taxed at all until the end. The wealth a
> kingdom ends with says nothing about what its fisc did on the way there.
>
> The decomposition that follows in the note is still the right one for the year, and it is now the wrong frame for the
> gate: what separates these two kingdoms is when they taxed, not how their wealth was split. That is left below as
> written, with the year-forty figures added above it.

The first ranked candidate came with its own test, and the pass that built it measured the tax base instead of running
it: "two kingdoms with the same total wealth but different distributions should behave differently in believable ways.
If they do not, the balance sheet is adding nothing." That test is run here, on the current model, five seeds, year
forty, no relief patch, the model's own tax.

## The measurement

| seed | households | total net wealth | of which cash | tax taken over forty years |
|---|---|---|---|---|
| 5 | 17 | 579 | 35.0 (6.0%) | **35.10** |
| 13 | 26 | 614 | 52.2 (8.5%) | 1.75 |
| 17 | 24 | 653 | 52.4 (8.0%) | **63.57** |
| 23 | 23 | 591 | 45.5 (7.7%) | **3.43** |
| 29 | 20 | 560 | 49.4 (8.8%) | 12.07 |

Two kingdoms 1.9% apart in total net wealth, 579 against 591 coin, collected **10.2 times** as much tax as each other
over the forty years: 35.10 against 3.43. Per coin of wealth over the period, one paid 6.06% and the other 0.58%. In the
fortieth year alone they are 4.03 against 3.74 (see the correction at the head).

## What that does and does not show

**It passes the candidate's test in the direction the candidate predicted**: the same total wealth, a different
distribution, and a kingdom whose fisc behaves differently by a factor of ten. A model that read only the total would
call those two kingdoms the same.

**It does not show the balance sheet is the reason.** The cash shares of the two are nearly equal, 6.0% and 7.7%, so the
cap on the tax is not what separates them: what separates them is how far the income sits above the threshold in a few
households. The distribution that matters here is the distribution of income, not of the wealth split the balance sheet
was built to read.

## What is honest about it

- **Five seeds, one year.** The pair was chosen as the closest in total wealth among five, not drawn from a population.
- **The reason is not diagnosed.** A 10.2x tax difference with a 1.7-point cash-share difference needs its own
  decomposition: how much is above the threshold in each kingdom, and how many households are.
- **The model's tax is still one instrument**, so the only channel a distribution can reach the fisc through is the
  income test and the cash cap. The public finance module is what would open the other channels, and it is not wired.

Nothing in the working copy was changed and nothing was tuned.
