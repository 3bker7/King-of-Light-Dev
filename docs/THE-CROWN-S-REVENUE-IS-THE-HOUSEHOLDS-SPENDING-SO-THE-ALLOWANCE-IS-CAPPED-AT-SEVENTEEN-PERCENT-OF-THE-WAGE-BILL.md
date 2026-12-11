# The crown's revenue is the households' spending, so the allowance is capped at seventeen percent of the wage bill

Computed 2026-12-12 from the game's living allowance cap and its retail rules, following from the note that the gap
between a household's income and its basket is closed by a transfer.

## The loop

- Households buy food from the crown's own shelves at the live bourse price, and the crown's operating revenue is that
  spending.
- Households' income is their wages plus the allowance.
- The allowance is capped at **fifteen percent of last month's treasury operating revenue**.

So, in a kingdom where the only income is wages and the allowance, and where all of it is spent on food:

> allowance ≤ 15% of (wages + allowance), which solves to **allowance ≤ 17.6% of the wage bill**.

## What it says

**The cap ties the transfer to the wage bill, not to the food bill.** However hungry the kingdom is, the allowance cannot
exceed about a sixth of what its employers pay, because the crown's revenue is made of the same money.

**So a kingdom whose wages are small cannot feed itself by policy.** The transfer redistributes what the crown already
took; it cannot create a coin. Any kingdom that needs more than a sixth of its wage bill in support is a kingdom whose
wage bill is too small for its population, and the arithmetic will say so every month.

**And the loop has only one way out: money from outside it.** An endowment spent down, an export sold to the bourse, or
imports sold on. Those are the only three, and the next notes measure them.

## What it means for the wiring

This is a constraint the model does not have, because the model has no crown retail: its households buy from the market
and the market's money comes from sales, so there is no cap and no transfer.

**A model wired into this game has to respect the loop**: a household's income is wages plus at most a sixth of the wage
bill, and anything the model believes about household budgets has to fit inside that. That is a hard arithmetic bound,
not a policy choice.

Nothing in the working copy was changed and nothing was tuned.
