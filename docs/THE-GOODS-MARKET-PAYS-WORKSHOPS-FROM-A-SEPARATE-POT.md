# The goods market pays the workshops from a separate pot

Measured 2026-12-10 with the economy built the way the game builds it, seeds 5 and 13, a hundred and twenty
years, plus a reading of the code. No file edited, no number moved.

This corrects a line in the note on what closes the workshops, which said the town's demand for goods runs two
to three times what the workshops make. That is true of what households intend to spend, and it is not what
happens to the money.

## The numbers at year 120

| | seed 5 | seed 13 |
|---|---|---|
| what households planned to spend on goods | 2,438 | 3,331 |
| what they actually spent | 2,297 | 3,171 |
| what the workshops sold | 1,412 | 2,466 |
| unsold output | 0 | 0 |

## What the code says

A household's spending on goods is taken out of its purse in full and paid to the market. Separately, each
workshop's revenue is worked out from what it produced, and it is credited that revenue as profit. The two
numbers are computed independently: the workshop's revenue does not come out of the households' spending, and
the households' spending does not go to the workshops.

So on seed 5 in the last year, households handed over 2,297 and the workshops were credited 1,412. The
difference, 885, left the households and reached nobody.

## What it means

This is the second leak of the same kind found in two days, the first being the coin paid for ground. In both
cases a household pays in full and the receiving side is not credited, so the money leaves the economy.

It also means the goods market is not a market in any accounting sense: what is paid and what is received are
two different quantities with no relationship to each other, and the workshops are paid for what they make
whether or not anyone paid for it.

Whether that is intended is a design question and Ahmed's. It is worth knowing because it explains, along with
the ground leak, why the median household holds no money at all while the town around it is busy.

Nothing was tuned. Both kingdoms are the unchanged model with the game's own settings.
