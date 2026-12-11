# Some purses are deep in the red and nobody owes anything

Checked the way the last correction requires: the arrays were read only up to their own length, and the length was
confirmed to cover the whole roster before any count was taken. Measured 2026-12-11 with the economy built the way the
game builds it, seeds 5 and 13, at years 20, 60 and 120. Nothing in the working copy was changed.

## The checks first

| | seed 5 | seed 13 |
|---|---|---|
| entries in the purse array against people in the kingdom, year 120 | 8,192 against 6,705 | 16,384 against 15,343 |
| entries in the debt array against people | 8,192 against 6,705 | 16,384 against 15,343 |

Both arrays cover the whole roster, so the counts below are counts of real entries.

## The purses

| | seed 5, year 20 | seed 5, year 60 | seed 5, year 120 | seed 13, year 20 | seed 13, year 60 | seed 13, year 120 |
|---|---|---|---|---|---|---|
| people whose purse is below zero | 0 | 8 | 113 | 0 | 0 | 197 |
| what they owe between them | 0 | 60.48 | 15,426.90 | 0 | 0 | 15,171.56 |
| the deepest | 0 | 25.67 | 4,412.46 | 0 | 0 | 1,746.04 |
| people with any debt recorded | 0 | 0 | 0 | 0 | 0 | 0 |

## Who they are

Three of the deepest, at year 120 on seed 5: a man of a hundred and forty seven holding eight hundred and fifty eight
units of ground and earning two hundred and sixty seven a year, with a purse of minus four thousand four hundred and
twelve; a man of a hundred and forty four holding five hundred and thirty two units and earning a hundred and fifty four,
minus two thousand three hundred and forty two; a man of a hundred and thirty one holding four hundred and ninety nine and
earning a hundred and ninety three, minus two thousand two hundred and eighty five.

## What it says

**A man with a thousand gold of ground and a good income can carry a debt of four thousand.** His land is worth far more
than he owes, and the model never nets the two.

**And nothing in the kingdom is recorded as debt.** The debt array is zero for every person on both kingdoms, at every
checkpoint.

**This is not corruption, it is the design.** The one function every coin movement goes through adds the amount to the
purse and never floors it, so a purse that goes below zero simply stays there. The tax rule next door is careful to cap
itself at the coin a household holds, which shows the model knows how to avoid this and does not do it everywhere.

## What it means

Every wealth figure in this series, including the person-level inequality of 0.94, treated a negative purse as a real
negative asset and added it to the man's land. That is one way to read it, and it is the model's own way.

For a wiring it matters more than it looks: the game clamps gold at nothing and has no debt, so a citizen carrying minus
four thousand has no representation there at all.

Nothing in the working copy was changed and nothing was tuned.
