# The tax comes from the one household above two baskets

Why one kingdom collected thirty-five coin of tax over forty years and another three and a half, with the same wealth at
the end. The answer is in the model's own rule, read this time instead of reconstructed.

## The rule as it actually is

The tax is eighteen percent of a household's income **above two baskets per adult-equivalent**, capped by the coin the
household is holding at that moment. The threshold is `tax_threshold`, and it is **2**, not 1. Three of my earlier
recompositions used 1 and produced tax figures that were three times the model's; they are corrected below.

## What that does in two kingdoms

| seed | tax over forty years | years with a household above two baskets | the largest payer's share of the year |
|---|---|---|---|
| 5 | 35.10 | 27 of 40 | 100% in years 20 and 30, 45% in year 40 |
| 23 | 3.43 | 29 of 40 | 100% in year 10, 62% in year 30, 31% in year 40 |

**In the years that mattered, one household paid the kingdom's whole tax.** Seed 5, year thirty: sixteen households, two
above two baskets, and the larger of them, with an income of 13.96 coin against an allowance of 2.77, paid all 2.01 coin
the crown collected. Seed 23 clears the threshold in just as many years, and collects almost nothing, because what clears
it there clears it barely: its largest payer in year thirty paid 0.03.

So the difference between the two kingdoms is not liquidity (no household in either had its tax capped by its purse), and
it is not the cash share of wealth. It is **how far above two baskets the richest household stands**. One kingdom has a
household eleven times the allowance; the other has none.

## The corrections this note carries

- The first figure I gave was "35.10 against 3.43 in year forty". Wrong frame: those are forty-year totals, and the
  fortieth year alone is **0.92 against 0.52**.
- The second figure I gave was "4.03 against 3.74 in year forty". Wrong arithmetic: those were recomputed with a
  one-basket threshold. The model's threshold is two, and the fortieth year's real tax is 0.92 against 0.52.
- The mechanism I first suspected, the cash cap, is measured and rejected: **no household in either kingdom had its tax
  capped by its purse** in the years examined.

## What is honest about it

- **Two kingdoms, examined in depth; five in the wider table.** The pattern is shown in the two that differ most, not
  proved across a population.
- **The threshold is a setting** (`tax_threshold`, 2 today) and a ruler's choice. A threshold of one basket would make
  the tax reach many more households, and this note does not say which is better: it says what the two does.
- **This is a property of a flat rate on a high threshold**: revenue tracks the richest household, not the kingdom. That
  is a mechanism, not a verdict, and it is the kind of thing the public finance module was built to let a ruler change.
- **Every figure here is the model's own tax**, read from the payments it made, not recomputed from its rule.

Nothing in the working copy was changed and nothing was tuned.
