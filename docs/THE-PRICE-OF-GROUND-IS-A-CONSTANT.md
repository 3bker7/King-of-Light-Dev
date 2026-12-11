# The price of ground is a constant

Measured 2026-12-11 with the economy built the way the game builds it, seeds 5 and 13, reading the price of ground,
technology, the price of food and the share of ground households own at years 20, 60 and 120. The formula is read in
the code. No file edited, no number moved.

## Seed 5

| year | ground price | technology | food price | share of ground owned |
|---|---|---|---|---|
| 20 | 7.75 | 1.106 | 0.82 | 0.000 |
| 60 | 7.28 | 1.572 | 0.64 | 0.003 |
| 120 | 8.56 | 3.479 | 0.45 | 0.067 |

## Seed 13

| year | ground price | technology | food price | share of ground owned |
|---|---|---|---|---|
| 20 | 8.26 | 1.086 | 0.88 | 0.000 |
| 60 | 7.26 | 1.431 | 0.67 | 0.004 |
| 120 | 8.74 | 2.494 | 0.51 | 0.101 |

## The formula, exactly

The price of ground is nine years of food, times the square root of technology, times one plus twice the share of the
kingdom's ground that households own. Seed 5 at year 120: 9 × 0.45 × 1.865 × 1.134 = 8.57, against a measured 8.56.
Seed 5 at year 20: 9 × 0.82 × 1.052 = 7.77, against a measured 7.75. The three numbers explain the price to the
penny.

## What it says

**Two terms cancel.** Technology tripled and the price of food halved over a hundred and twenty years. The square
root of three is 1.73 and a half is 0.5, so the product barely moves. The price of ground therefore goes 7.75, 7.28,
8.56 on one kingdom and 8.26, 7.26, 8.74 on the other: down nine percent, then up eighteen, in a century in which
every other price in the model moves by a factor of ten.

**The ownership term is the only one that reacts to anything, and it barely gets to.** Households own 6.7 and 10.1
percent of the ground, so the term is 1.13 and 1.20 instead of 1.00. Even a kingdom where households owned every acre
would only treble the price.

**Doubling the kingdom's ground moves the price by seven percent.** Run with twice the ground available, seeds 5 and
13 give 7.95 and 8.16 at year 120 against 8.56 and 8.74: exactly the ownership term shrinking, because food and
technology are untouched. Landlessness barely responds either: 0.051 and 0.072 become 0.058 and 0.084.

## What it means

The price of ground carries no news. A kingdom that is running out of ground does not see the price rise in a way
anyone would notice, and a kingdom with twice as much ground does not see it fall. If this price were wired into the
game, a player watching it would learn nothing about scarcity, and a player trying to corner the market would find
that the price they pay barely moves as they buy.

That is a fact about the mechanism, not a proposal. The one number a person could reasonably want to change is the
nine, and nothing has been changed.

Nothing was tuned.
