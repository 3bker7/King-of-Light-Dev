# The game's calendar is the mint, not its prices

Computed 2026-12-12 from the game's clock and cycle constants, on the same arithmetic as the farm, bakery and building
notes.

## The two numbers that make a mint

- **A production tick is twenty-four game-seconds**, so a game day is **3,600 ticks**.
- **A building advances its cycle one second per tick** while it is staffed and fed, so a cycle of N ticks completes
  N/3,600 of a day.

Put together: a cycle of sixty advances sixty ticks, which is twenty-four game-minutes of the clock, so a bakery
finishes sixty batches in a single game day and twenty-one thousand six hundred in a game year.

| building | ticks a batch | batches a game day | batches a game year |
|---|---|---|---|
| well | 45 | 80 | 28,800 |
| bakery | 60 | 60 | 21,600 |
| mill | 75 | 48 | 17,280 |
| wheat farm | 90 | 40 | 14,400 |

## What the batch would have to be instead

Payback scales with cycle length: halve the batches a year and the payback doubles. So the length a batch needs for an
ordinary asset is arithmetic, not opinion.

| building | today | payback today | batch for a ten-year payback |
|---|---|---|---|
| bakery | 60 ticks | 5.5 days | 39,273 ticks, **10.9 game days** |
| wheat farm | 90 ticks | 3.5 days | 91,915 ticks, **25.5 game days** |
| well | 45 ticks | 2.1 days | 77,296 ticks, **21.5 game days** |

**A bakery would have to bake one batch every eleven game days, and a farm to bring in one harvest every twenty-five, for
either to be an ordinary asset.** Today the bakery bakes one every twenty-four game-minutes.

## What it says

**The prices are not what makes the game a mint.** The bakery's bread at twenty silver against fourteen of flour is a
perfectly ordinary margin; it is the twenty-one thousand batches a year that make it a printing press. The same holds
for the farm, the well and the mine.

**The lever is the ratio of one batch to one day, and it is one to sixty today.** Two ways to move it, and they are the
same lever:

- **Make a batch take days**: the cycle lengths in days rather than in seconds, which is what the payback table above
  says the numbers would have to be.
- **Stop giving a building 3,600 production ticks a day**: fewer ticks a day, or a cycle that advances per game-hour
  rather than per tick, which is the same thing said in the clock instead of in the building.

Both are design choices about the game's time, not about its economy, and both are Ahmed's to make: this note only says
where the mint actually is.

## What it means for the wiring

The model's farm harvests on a season and its workshops turn over in weeks; the game's buildings turn over sixty times a
day. **No price, wage or build cost can reconcile those two clocks**, which is why every comparison in this series has
come out three orders of magnitude apart, and why the model's farm at ten and a half years is not the anomaly to fix.

Nothing in the working copy was changed and nothing was tuned.
