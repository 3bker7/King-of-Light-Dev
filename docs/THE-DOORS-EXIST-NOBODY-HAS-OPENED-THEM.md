# The doors exist and nobody has opened them

Read 2026-12-11 in the working copy: the economy's public surface, the shadow runtime that calls it, and the
earlier wiring note in the docs. Nothing edited.

## What the economy can already do

- **Start from the game's own people.** The constructor takes a list of starting people with the game's ids, and
  the kingdom is primed from them instead of from its own founders.
- **Name the people it makes.** The economy keeps an id book: `untied()` lists the people it has made that the game
  has not named, and `adopt(index, manId)` gives one of them the game's id. `adoptAll` names every one at once.
- **Take a death from the game.** `kill(manId)` removes a man and settles his purse, to an heir if the household
  has an adult left and otherwise to the crown. In parity mode it refuses, because the layer's own mortality runs
  there and a second death model was ruled out.
- **Hand back every coin movement.** `settleMovements` returns each movement with the man, the amount, the cause
  and the party, so the game can apply it through its own transfer and keep one gold door.
- **Take the model's prices.** In live mode the model's food, ground, town wage, farm wage and basket are written
  into the world's price slots each year.

## What the shadow runtime uses

Only the seed. It builds the economy, advances it a year at a time, settles the movements into a sink so they are
counted and thrown away, and stores a snapshot. It never passes the game's people, never calls `kill`, never calls
`adopt`, and never applies a movement.

## What that means

**The wiring is built as an interface and left unopened.** The four joins a real wiring needs, people, ids,
deaths and gold, each have a method on the model's surface today.

**So the cost of wiring is not engineering.** It is the four decisions the earlier wiring note listed and the
newer notes have narrowed: which people the model starts from, whose ids are authoritative, who reports a death,
and whether a model movement may ever reach a player's purse.

**And the last of those four is the one that changes the game.** The first three decide what the model knows. The
fourth decides what it may do.

Nothing was tuned.
