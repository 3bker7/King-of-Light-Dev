# The two baskets are not the same number

Measured 2026-12-11 in the model, seeds 5 and 13, and read in the game's own wage index. No file edited.

## The model's basket and wage

| year | basket, seed 5 | town wage | wage in baskets | basket, seed 13 | town wage | wage in baskets |
|---|---|---|---|---|---|---|
| 20 | 0.88 | 0.279 | 0.32 | 0.92 | 0.269 | 0.29 |
| 60 | 0.77 | 0.298 | 0.39 | 0.79 | 0.255 | 0.33 |
| 100 | 0.67 | 2.311 | 3.45 | 0.72 | 2.902 | 4.04 |
| 120 | 0.64 | 3.042 | 4.74 | 0.68 | 2.343 | 3.43 |

## The game's basket and floor

The game keeps a living basket index, around a hundred at the start, and a minimum wage of twelve gold. The
target floor is twelve gold times the smoothed basket index divided by a hundred, rounded to half a gold, and it
moves once a quarter in steps capped as a share of the floor already paid.

## What it says

**The same word, two different things.** The model's basket is a price in the model's own coin, under one coin for
a basket by year 120. The game's basket is an index around a hundred. Neither can be handed to the other.

**The model's wage is not a person's pay.** It is a price per unit of labour. A household's income is what the
model compares with a basket, and that comparison is the one that matters: 1.70 baskets at year 20 rising to 4.41
on one kingdom, and 1.55 to 3.62 on the other.

**The model's wage outruns its basket and the game's floor is designed not to.** The model's town wage rises from
0.279 to 3.042, eleven times, while its basket falls by a third. The game's floor is built to follow the basket so
that pay keeps its buying power, not to multiply.

## What it means for wiring

If the model's town wage were dropped into the game's minimum wage, the floor would rise eleven fold over a
hundred years against a basket that moved by a third. That is not the same policy the game's index implements, and
it is the sort of change that would arrive quietly.

A conversion has to answer three questions first: which basket, which unit of labour, and which month. None of the
three is settled anywhere in the code today, and all three are Ahmed's to settle, because they decide whose
economy the game is.

Nothing was tuned.
