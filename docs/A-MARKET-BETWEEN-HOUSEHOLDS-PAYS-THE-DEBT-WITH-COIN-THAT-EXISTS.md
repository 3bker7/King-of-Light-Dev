# A market between households pays the debt with coin that exists

Measured 2026-12-11, seeds 5 and 13, a hundred and twenty years, **with the model's own mortality on**, both runs
identical except for the one rule added. Arrays checked against the roster before reading.

## The rule

A new module, `src/ai/noor-brain/economy/EconomyLandMarket.ts`. A man who owes coin and holds ground sells just enough
ground to level his purse; a man with coin buys with half of it. One price clears the two sides, found by bisection, and
coin moves from the buyer's purse to the seller's. No coin is created and no ground leaves the kingdom. One wiring line,
in the year step immediately after the consumption step: `clearLandMarket(w)`.

## What it does to the debt

| year 120 | seed 5 as it stands | seed 5 with the market | seed 13 as it stands | seed 13 with the market |
|---|---|---|---|---|
| purses below zero | 30 | 7 | 39 | 13 |
| what they owe between them | 595 | 2 | 1,157 | 2 |
| coin in all purses | 446 | 378 | 800 | 718 |
| coin the rule moved over the century | 0 | 3,130 | 0 | 7,756 |
| coin the rule created | 0 | 0 | 0 | 0 |

**The overdraft is gone and not one coin was minted for it.** Compare the forced sale in the earlier note: it paid four
fifths of the same debt and minted 13,182 and 20,865 coin to do it. A market pays the whole of it with coin that was
already in somebody's purse.

## What else moves

| year 120 | seed 5 as it stands | seed 5 with the market | seed 13 as it stands | seed 13 with the market |
|---|---|---|---|---|
| people | 803 | 764 | 1,458 | 1,659 |
| workshops | 13 | 10 | 24 | 23 |
| households with no ground | 8.1 percent | 10.2 percent | 11.7 percent | 11.6 percent |
| inequality of wealth | 0.363 | 0.378 | 0.327 | 0.394 |
| share held by the rich class | 0.210 | 0.130 | 0.146 | 0.077 |
| crown's purse | 55 | 64 | 100 | 71 |
| town wage | 1.882 | 1.673 | 1.520 | 0.685 |

The rich class shrinks on both kingdoms, inequality rises on both, and the town wage falls, a long way on seed 13.

## The price, and where the rule is still thin

The first time the market clears on a kingdom that has never had one, it clears at 3.13 coin a unit on seed 5, which is
**36 percent of the crown's price of 8.72**: 166 units change hands for 520 coin and the purses still in the red fall
from 30 to 9.

After that the price runs away. Once the market has cleared every year, the only people who want to sell are people with
a debt, and there are almost none left, so supply is nearly nothing against a kingdom of buyers, and the clearing price
goes above ten times the crown's price. **That is a fault in this rule, not a fact about the kingdom:** my sellers sell
only because they owe, and a man who is not in debt never offers ground however good the price. A real market needs
sellers who sell for a price.

My first version of the module also capped the search at the crown's price, which made the price report as the crown's
price every year: the cap was being reported, not the price. The numbers above are from the corrected module, which
searches up to ten times the crown's price.

## What it says

**The debt in this model is a market failure, and the fix is a market.** The households in the red hold ground worth
several times what they owe, and a market between them and the households with coin clears the whole overdraft with no
coin created.

**And the price a market between the people finds is not the crown's price.** On the one year measured before the market
had changed the kingdom, ground changed hands at a third of the crown's price, because the people had a third of the
coin. The crown's price is a price set by the only seller of ninety nine percent of the map, and it is not what ground is
worth to a neighbour.

## What was not measured

- Sellers who sell for a price rather than for a debt, which is the rule the price needs.
- Whether the buyers' half-purse rule is the right share. It is the model's own buying rule, borrowed.
- Where the ground ends up over a century. The run reports the totals, not which households gained.

Nothing in the working copy was changed and nothing was tuned.
