# Every building in the game repays in between ninety and two thousand batches of its own production

Computed 2026-12-12, following from the correction that a payback is a ratio: the build cost in silver divided by what
one batch makes after its inputs are paid for. That number is scale-free: it survives any change of prices, wages or
units, so it is the one number that says how patient a building is.

## The table

| building | build cost, silver | margin a batch | batches to repay | batches a day | payback, days |
|---|---|---|---|---|---|
| cotton farm | 3,508 | 38 | **92** | 40 | 2.4 |
| flax farm | 3,508 | 32 | 110 | 48 | 2.4 |
| forest | 2,000 | 16 | 125 | 48 | 2.7 |
| wheat farm | 3,008 | 23 | 131 | 40 | 3.5 |
| farm | 3,008 | 23 | 131 | 40 | 3.5 |
| orchard | 5,508 | 42 | 131 | 24 | 5.9 |
| well | 2,012 | 12 | 168 | 80 | 2.1 |
| pasture | 4,508 | 23 | 196 | 30 | 7.2 |
| sea | 4,000 | 20 | 200 | 60 | 3.6 |
| quarry | 5,016 | 24 | 209 | 36 | 6.4 |
| gem mine | 30,032 | 120 | 250 | 14 | 19.2 |
| iron mine | 11,024 | 40 | 276 | 26 | 12.4 |
| bakery | 7,040 | 22 | 320 | 60 | 5.5 |
| copper mine | 13,024 | 40 | 326 | 24 | 15.9 |
| gold mine | 22,032 | 60 | 367 | 18 | 23.7 |
| oil well | 18,024 | 40 | 451 | 20 | 25.8 |
| jeweller | 20,032 | 40 | 501 | 15 | 36.4 |
| mill | 6,040 | 10 | 604 | 48 | 13.7 |
| blacksmith | 13,052 | 20 | 653 | 30 | 25.8 |
| tannery | 8,016 | 12 | 668 | 40 | 18.2 |
| shoe workshop | 11,048 | 12 | 921 | 40 | 25.1 |
| workshop | 16,056 | 12 | 1,338 | 24 | 108.5 |
| weaver | 5,516 | 4 | 1,379 | 48 | 36.3 |
| clothing factory | 11,048 | 8 | 1,381 | 40 | 39.5 |
| carpenter | 9,016 | 4 | 2,254 | 36 | 86.7 |

## What it says

**No building in the game asks for more than about two thousand of its own batches**, and the cheap ones ask for a
hundred. In any ordinary economy a building asks for years of its own output: a shop that paid for itself in two
thousand days of trading would be a miracle, and the game's buildings pay for themselves in two thousand batches because
the batches come sixty a day.

**The batch count is where the buildings differ from each other.** The carpenter needs 2,254 batches because it keeps
four silver on a twenty silver tool; the cotton farm needs 92 because it keeps thirty-eight on a fifty-six silver
harvest. That spread is the real design content of the building table: what each trade keeps per batch.

**And the batch count is the one number a rescale cannot touch.** If the price level were multiplied by any number at
all, this column would not move by a digit.

## What it means for the wiring

This is the number the game and the model can be compared on honestly, because neither the coin nor the silver appears in
it: **how many batches of its own production must a building sell before it has paid for itself.** The game's answer is
92 to 2,254. The model's farm answers about eleven harvests. So the game's buildings are between ten and two hundred
times more patient than the model's, and they still repay a thousand times faster in real play, which is the subject of
the next note.

Nothing in the working copy was changed and nothing was tuned.
