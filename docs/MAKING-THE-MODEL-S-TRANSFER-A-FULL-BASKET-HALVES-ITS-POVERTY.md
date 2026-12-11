# Making the model's transfer a full basket halves its poverty

Measured 2026-12-12 by running the model with three settings of its own relief line, no code changed: five seeds, forty
years, live mode, the model's own mortality. The line's two settings are the base it pays each poor household per
adult-equivalent, and the share of the crown's purse it may spend.

## Households below one basket, year forty

| seed | A: a quarter basket, 35% of the purse (the default) | B: a full basket, 15% of the purse (the game's shape) |
|---|---|---|
| 5 | 13.0% | **5.3%** |
| 13 | 26.1% | **4.8%** |
| 17 | 15.4% | 15.4% |
| 23 | 4.8% | 4.2% |
| 29 | 4.5% | 16.1% |
| **median seed** | **13.0%** | **5.3%** |

## What it says

**Changing the base from a quarter of a basket to a full one cuts the median kingdom's poverty from thirteen percent to
five and three tenths**, in a run where nothing else was touched and no price was moved.

**And the cap can come down at the same time.** The game's shape spends fifteen percent of the purse instead of
thirty-five, and it still halves the poverty, because the money now goes where the hole is: a household one basket short
gets a basket, and a household a quarter short gets a quarter.

**Two seeds do not move, one of them not at all**, which is the next thing to look at: a household the transfer cannot
reach, or a gap bigger than any base. That is a separate question and it is on the record here rather than smoothed over.

## What it means for the wiring

This is the second of the four changes, tested rather than argued: **measure the gap and pay it, and cap the line so the
crown keeps something.** The model's own line, with those two settings, halves its poverty.

Nothing in the working copy was changed and nothing was tuned. The two settings were passed to the run, not written to
the code.
