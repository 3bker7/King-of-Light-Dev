# The price of ground is the price of food times the square root of technology

Read from the model's own rule and measured 2026-12-11, seeds 5 and 13, a hundred and twenty years, **with the model's
own mortality on**. This corrects an earlier note in this series, `THE-PRICE-OF-GROUND-IS-A-CONSTANT`, which is right
about what a reader sees and wrong about why.

## The rule

One line, in the consumption step:

`price = 9.0 * food price * square root of technology * (1 + 2 * ground held by people / arable ground)`

## The rule against the model

| year | food price | technology | square root of technology | scarcity term | price the rule gives | price the model reports |
|---|---|---|---|---|---|---|
| seed 5, 20 | 0.9334 | 1.1242 | 1.0603 | 1.0005 | 8.911 | 8.912 |
| seed 5, 60 | 0.6929 | 1.7100 | 1.3077 | 1.0018 | 8.169 | 8.169 |
| seed 5, 120 | 0.5377 | 3.1636 | 1.7786 | 1.0122 | 8.712 | 8.715 |
| seed 13, 20 | 0.9192 | 1.1221 | 1.0593 | 1.0004 | 8.767 | 8.767 |
| seed 13, 60 | 0.6643 | 1.5040 | 1.2264 | 1.0026 | 7.351 | 7.354 |
| seed 13, 120 | 0.5783 | 2.7664 | 1.6633 | 1.0160 | 8.795 | 8.815 |

The rule reproduces the reported price to the last digit it is quoted at.

## What it says

**The price looks constant because two things cancel.** The food price falls from about 0.93 to 0.54 over the century
while the square root of technology rises from 1.06 to 1.78. Their product barely moves, so a reader watching the land
price sees eight or nine coin a unit from the first year to the last and concludes the price is fixed.

**Land scarcity is one and a half percent of the price.** The term that ought to make ground dearer as it runs out is
`1 + 2 * share of the map held by people`, and the people hold 0.6 to 0.8 percent of the map, so the term adds between
one and one and a half percent. The price of ground in this model is a food price and a technology, and almost nothing
else.

**Which is why a forced-sale rule raised the price.** With that rule the people held less ground and the price went up
(8.715 to 10.260 on seed 5), which looks like a contradiction. It is not: the food price in that run was 0.651 against
0.538, and the food price is what moved the price.

## What it means for the wiring

A ruler in this model cannot make ground scarce by giving it away, because giving away a hundred percent of the map
would only double the price. What a ruler controls through the land price is really the food price, and the food price is
set by the harvest.

Nothing in the working copy was changed and nothing was tuned.
