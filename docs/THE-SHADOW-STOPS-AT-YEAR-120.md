# The shadow stops at year 120 and stays there

Read and measured 2026-12-11. The bound is in the runtime; the numbers are the same economy run past it, seeds 5
and 13, the game's own settings. No file edited.

## What the runtime does

The shadow has a hard bound of a hundred and twenty years. Past that point the advance function returns the record
it was given, unchanged: no error, no notice, no handback. It also advances at most ten years per restore, so a
save opened after a long absence catches up ten years at a time rather than in one jump.

## What the kingdom would be past the bound

| | seed 5 | seed 13 |
|---|---|---|
| people at year 120 | 6,705 | 15,343 |
| people at year 160 | 35,862 | 89,252 |
| people at year 200 | 180,761 | 548,995 |

## What it says

**A player who plays past a hundred and twenty game years sees a frozen shadow.** The snapshot stops moving and
the record keeps being saved with the same numbers, so if the shadow is ever shown, it will show a kingdom that
stopped growing while the game kept going.

**The kingdom it would have shown is not a small difference.** At year 200 the same settings give 180,761 and
548,995 people, which is twenty seven and thirty six times the population at the bound. The bound is not a detail
at the edge of the run; it is the point where the projection is cut off from a kingdom that keeps doubling.

**Why the bound exists is sound.** The save carries no economy state, so the shadow is rebuilt from the seed by
replaying every year up to the bound. Every extra year is replay time on a restore, and the bound is what stops a
forged or ancient month count from stalling the game. That is a good reason for a bound.

## What it means

The two questions about the shadow are now separate and both on the decisions page. Item 2 is the horizon: how
far the projection should run. Item 10 is whether it should kill its own people. Neither can be answered well
without the other, because the population at year 200 above is a population in which nobody has ever died.

If the shadow is ever shown to a player, both will show. If it is never shown, neither does, and the model is a
measured instrument that the game keeps in a drawer.

Nothing was tuned.
