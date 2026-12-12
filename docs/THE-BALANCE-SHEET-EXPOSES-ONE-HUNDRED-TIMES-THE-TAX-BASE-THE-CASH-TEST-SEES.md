# The balance sheet exposes a hundred times the tax base the cash test sees

The first of the six ranked candidates from the outside pass, turned into a measured improvement. Nothing in this note
comes from the outside reading: every figure is measured in the repo, before and after.

## The candidate

Give every household a proper balance sheet, and separate income, wealth, liquidity and consumption, because a farm can
have a harvest and no cash, a merchant stock and no cash, and a tax should see the difference. The outside pass named its
own test: two kingdoms with the same total wealth but different distributions should behave differently, and if they do
not, the balance sheet is adding nothing.

## Before

Measured on the model as it stands: five seeds, the measured relief line, live mode, the model's own mortality.

| year | households whose wealth covers them but whose cash does not | what the tax sees on cash above two baskets | the same rate on net wealth above the same floor | households whose bill would move |
|---|---|---|---|---|
| 40 | 4.8% | 0.6 coin | 94.0 coin | 95% |
| 80 | 7.6% | 3.6 | 451.1 | 95% |
| 120 | 10.2% | 56.3 | 1,862.3 | 92% |

**The distinction is real and it grows**: one household in ten at a hundred and twenty years holds wealth it cannot
spend, and the tax sees about one percent of the wealth that is there.

## After

`src/ai/noor-brain/economy/EconomyHouseholdBalanceSheet.ts`, a new module with no rate in it, read against the same
kingdoms. It reports each household's cash, ground value, capital, net wealth, needs, liquidity, solvency, a standing on
four cases, and a taxable capacity above a floor of two baskets.

| year | secure | illiquid but solvent | cash-rich and wealth-poor | insolvent | absent | capacity on net wealth | capacity on cash | the ratio |
|---|---|---|---|---|---|---|---|---|
| 40 | 21 | 1 | 0 | 0 | 1 | 522.4 | 3.6 | **146 times** |
| 80 | 61 | 4 | 0 | 0 | 5 | 2,506.3 | 19.7 | **127 times** |
| 120 | 175 | 17 | 0 | 0 | 6 | 10,346.1 | 312.7 | **33 times** |

Households with an adult, medians of five seeds.

## The outside pass's own test, run

`tests/noor-brain-balance-sheet-test.ts`, eighteen checks, all passing. Two kingdoms holding a hundred each, one in coin
and one in ground:

- the same total wealth, and they are **not** in the same standing: one secure, one illiquid but solvent;
- their liquidity differs by a hundred to nothing, and their solvency is identical;
- a cash-only base charges the coin-rich kingdom ninety-eight and the land-rich one nothing;
- the balance sheet sees the same capacity in both.

**That is the test the outside pass asked for, and the balance sheet passes it.**

## Verdict: adopted

It measures better here on the test its own candidate set. It separates households the cash test cannot see, it exposes a
tax base one to two orders of magnitude larger without touching a single household below a two-basket floor, and it names
the four cases the model was flattening into one.

## What is honest about it

- **It is not wired.** New files only: the module and its test. The one wiring line is in the module's header, at the
  point where the year's tax base is computed.
- **No insolvent household appeared in these five seeds**, so the insolvent branch is proved by the test and not by the
  model's own state.
- **The capacity is not a rate.** What a king would charge on it is a setting and a decision, and the module deliberately
  carries no number.

Nothing in the working copy was changed and nothing was tuned.
