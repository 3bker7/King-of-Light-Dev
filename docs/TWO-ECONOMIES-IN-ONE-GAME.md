# Two economies in one game

Read 2026-12-11 in the working copy: the game's own state and the model's. Nothing edited, nothing run.

## What the game already carries

The game has an economy of its own, and it is not small. Reading the state and the processors:

- **Salaries.** A salary system with two modes, daily and monthly, a lock so the mode cannot change mid-month and
  a pending switch that takes effect at the next month boundary.
- **A minimum wage tied to a basket.** An index that keeps the last three monthly readings of a living basket and
  computes a floor from it, with the basket in the driving seat.
- **A treasury in silver.** All money is integer silver, and the treasury is gold and silver together.
- **The king's coin**, a currency with two funds of its own.
- **A world market.** Other kingdoms, exports and imports settled in silver every month, with a sentence naming
  last month's trade and its cause.
- **A bank, an insolvency path, a labour office, a housing office**, inheritance with the faraid shares, a food
  channel, class readings, gauges and detectors, and a slow institutional stock left by real decisions.

That is one hundred and fifteen files in the game's own folder and a monthly processor of two thousand eight
hundred lines.

## What the model carries

The same words, arrived at independently: a basket, a town wage and a farm wage, a land price, a food price, a
crown's treasury, four class shares, two inequality readings, households, workshops, and a hundred and twenty year
projection.

## What it says

**The two economies share their nouns and nothing else.** The game's basket is a real per-citizen reading that
moves a real minimum wage; the model's basket is an aggregate that moves a modelled wage. The game's treasury
holds silver the player's citizens can be paid from; the model's treasury holds a number that nothing in the game
can spend. The game's classes are citizens' standings; the model's classes are modelled households' standings.

**They do not touch.** The shadow runtime is explicit that the model never reads or writes the game's gold,
citizens' wealth or population, and the measurement in the earlier notes confirms it: the model's money stock
grows to 4,293 and 7,615 in its own books while the game's treasury is untouched.

## What it means for wiring

The open decisions about wiring are usually described as questions about the model, and they are really questions
about which economy is the authority. Two baskets, two wages and two treasuries cannot both be true in one game.
Either the model is a projection that informs a player and changes nothing, or it becomes the game's economy and
the game's own salaries, minimum wage and treasury have to give way to it, in whole or in part.

That is the shape of the decision Ahmed has in front of him, and it is worth naming plainly in the notes because
the model is ready to be measured and not ready to be the authority. The measurement work in this series has all
been on the model's side of that line.

Nothing was tuned.
