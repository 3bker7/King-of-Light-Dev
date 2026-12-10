# Why trading houses disappear when the culture layer is on: the regard for trade is set below the regard for craft

Measured 2026-12-10, seeds 5 and 13, a hundred and twenty years, with and without the emergence layer, plus a
reading of the code. No file edited, no number moved.

## The three conditions are not the reason

A trading house is supposed to need skill above 1.15, more than twelve units of coin, and enough school years.
Counting candidates who meet all three, at year 120:

| | seed 5 | seed 13 | seed 5, emergence | seed 13, emergence |
|---|---|---|---|---|
| candidates (coin, skill, town) | 540 | 789 | 596 | 659 |
| meet all three | 398 | 484 | 428 | 456 |

So under the culture layer there are 428 and 456 adults who satisfy every stated condition for a trading
house, and the number of trading houses is zero. The conditions are not what stops them.

## What does

The culture layer writes a regard for each sector: trade is set to 0.55 plus 0.45 times the layer's norms,
while craft and service are set to 1.0. With norms between 0.4 and 0.6 in the runs measured, the regard for
trade lands between 0.73 and 0.82 against 1.0 for craft. The founding step picks the sector by that regard,
so trade is never picked while craft and service are set at the maximum.

## What this means

The merchant economy of the played world exists because the culture layer is off and the regard for trade
therefore sits at its default, which is at least as high as the others. Turning the layer on quietly makes
trade the least regarded sector in the kingdom and the trading houses vanish, without anything saying so.

That is worth knowing before the settings decision is made: turning on the culture layer is not a neutral
"let culture move" change. It sets a permanent thumb on the scale against trade, and the number that does it
(0.55 plus 0.45 times norms) never reaches 1.0 unless norms reach 1.0.

Nothing was tuned. Both columns are the unchanged model; the only difference is the culture layer.
