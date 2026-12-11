# The shadow is a fixed film, not a projection of this game

Read 2026-12-11 in the working copy: the shadow runtime, the two places it is called, and the seed it uses.
Nothing edited, nothing run.

## The clock

- The model has one clock: a year. One advance is one year, and nothing in the economy knows about a month.
- The game runs a month at a time. The shadow is advanced once per twelve month boundary, from the monthly
  processor and from the offline catch-up.
- Catch-up is capped at ten years per restore. A player who comes back after twenty game years finds the shadow
  ten years further on, and the rest arrives on later restores.

## The seed

The shadow's seed is derived once from the game's own identity string, the next citizen number and the list of
citizen ids, and then stored in the save and reused. It is stable once created and arbitrary in its origin: the
kingdom the shadow describes was chosen by the roster at the moment the shadow first ran.

## The replay

Every advance rebuilds the economy from the seed and replays it from year one up to the target year. The save
carries no economy state, so this is the only way to resume, and the hundred and twenty year bound exists to keep
that replay from stalling a restore.

## What it says

**The shadow cannot be affected by anything the player does.** It is a deterministic function of one number, the
seed, and of the number of years elapsed. Two players with the same seed and the same number of game years see the
same kingdom, whatever either of them built, taxed, spent or lost.

**It is a film, not a projection.** A projection takes the present as its input. This takes a seed.

**And it is rebuilt, not continued.** Each advance re-simulates the whole history, so there is no state to carry
and nothing accumulates between runs except the year count.

## What it means for wiring

Everything the earlier notes measured about this kingdom is true of the film. If the shadow is ever to say
anything about the game the player is actually running, the game has to feed it: its population, its coin, its
prices, its decisions. That is precisely what the shadow rule forbids today, on purpose, so that the model can
never move a player's gold.

So the wiring question is not "should the model's numbers be shown". It is "should the model be allowed to read
the game". Until it does, the notes describe a kingdom that exists beside the player's and not the player's own.

Nothing was tuned.
