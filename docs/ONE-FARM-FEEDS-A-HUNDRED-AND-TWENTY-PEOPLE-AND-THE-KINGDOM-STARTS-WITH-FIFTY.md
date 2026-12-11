# One farm feeds a hundred and twenty people, and the kingdom starts with fifty

Computed 2026-12-12, following from the note that the game's calendar is the mint: if a building turns over sixty times a
day, then what it makes in a day is a kingdom's whole daily need several times over.

The game's own appetite constants: one unit of food feeds one person a day, one unit of water serves two people a day.

## What one building of each kind feeds

| building | a game day's output | people it feeds | a fifty person kingdom needs |
|---|---|---|---|
| farm, or wheat farm | 120 crops | 120 | 0.42 of a farm |
| bakery | 120 bread | 120 | 0.42 of a bakery |
| mill | 96 flour, which bakes into 192 bread | 192 | 0.26 of a mill |
| well | 240 water | 480 | 0.10 of a well |

## What it says

**Every food building in the game is between two and ten times the size of the kingdom it starts in.** One farm, one
mill and one bakery feed a hundred and twenty people; the game opens with fifty. One well waters four hundred and
eighty.

**So the player's first farm is over capacity on the day he builds it**, and the second farm is a business that sells
rather than a farm that feeds. There is no point in a played kingdom where a farm is fully used by its own people.

**That is the calendar again, in mouths rather than in gold**: the same sixty batches a day that make a farm a mint also
make it four times too big for the town around it. A kingdom that grows to two hundred people would finally use the
farm it built on day one.

## What it means for the wiring

The model's kingdom is a household economy: a farm's harvest feeds the household that works it, and the surplus is
small. **The game's farm feeds two and a half households for every household that works it**, before the mill and the
bakery turn the same harvest into bread for more. Any wiring that keeps the game's building sizes must accept that its
kingdom is an exporter from the first day, and any wiring that keeps the model's household economy must shrink what a
building makes in a day, which is the batch-length decision.

Nothing in the working copy was changed and nothing was tuned.
