# A century of bookkeeping is a hundred and twenty eight thousand entries

Measured 2026-12-11 by running the economy for a hundred and twenty years on seeds 5 and 13 and counting every
movement the ledger records, with the wall clock taken for the whole run. No file edited, no number moved.

| | seed 5 | seed 13 |
|---|---|---|
| entries over a hundred and twenty years | 83,339 | 127,720 |
| entries in the busiest year | 2,923 (year 120) | 5,642 (year 120) |
| entries in the last ten years | 25,174 | 43,041 |
| the last ten years as a share of all entries | 30% | 34% |
| time to simulate the whole century | 563 milliseconds | 873 milliseconds |

## What it says

**A century of this kingdom is cheap to compute.** Under a second for a hundred and twenty years on either kingdom, on
a laptop.

**The bookkeeping is what grows.** Every movement of coin is recorded with a cause: nearly a hundred and thirty thousand
entries on the larger kingdom, and a third of them fall in the last ten years.

**The last decade is the expensive part of any handover.** If the game applied every movement, the final ten years alone
would be forty three thousand entries on the larger kingdom, delivered ten years at a time by the bridge the game
already uses.

## What it means

Speed is not the obstacle to wiring this model into a game. The obstacle is that the model describes a kingdom of
thousands making millions of small payments, and the game's own world has a hundred and forty four plots and a
treasury of hundreds.

Nothing was changed and nothing was tuned.
