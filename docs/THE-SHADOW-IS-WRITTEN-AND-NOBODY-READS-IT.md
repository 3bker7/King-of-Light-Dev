# The shadow is written every year and nobody reads it

Read 2026-12-11 in the working copy: the shadow runtime, the save, the state tick, the advisor, and the tests.
Nothing edited, nothing run beyond the reads.

## What the shadow is

Once per game year, at each twelve month boundary, the game builds the economy beside itself and advances it one
year. The result is a snapshot: year, population, households, the four class shares, median and mean income
against a basket, two inequality readings, five prices, the number of workshops, unemployment, the town share and
the crown's treasury. Every gold movement the year produced is counted, summed and emptied into a shadow sink.

The runtime is explicit that the shadow never reads or writes the game's own gold, citizens' wealth or
population. It is a projection beside the game, not a part of it.

## Who reads it

Four places, all of them plumbing:

- the runtime, which builds and sanitizes it,
- the save, which writes it out and reads it back,
- the state tick, which carries it from one month to the next,
- one test, which checks that it survives a save and a restore.

Nothing else. No advisor reads it, no screen shows it, and no rule in the game consults it. Searching the whole
working copy for the snapshot's own fields, the population, the class shares, the income ratios, the inequality
readings and the prices, finds them only in the economy itself, in the types, in the save and in the runtime.

## What that means

**The shadow cannot mislead a player, because no player ever sees it.** That answers the worry in the previous
note about a kingdom where nobody dies: today it is a number in a save file.

**It also delivers nothing.** A full economy is built and run every game year, and its output is stored unread.
That is the honest description of where this sits: the model works, it is measured, and it is not yet connected to
anything a player or a ruler touches.

## What would make it matter

Either showing it, so a player can see the kingdom's economy in the numbers the notes use, or wiring it into a
rule, so that a price, a wage or a treasury in the shadow changes something in the game. The second is the one
that needs a decision from Ahmed, because it is the difference between a projection and a second economy running
beside the first, and the game already carries its own salaries, its own treasury and its own coin.

Nothing was tuned.
