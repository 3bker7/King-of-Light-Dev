# My honest opinion of the simulation, and what I would take from it

This is my own verdict, written for Ahmed and for his study session with Moos. It has the good and the bad without
smoothing. Every number in it is produced by running the scorecard test beside it, so nothing here has to be taken on my
word: the scorecard it prints is the evidence for every claim below.

## What the simulation is, in one paragraph

A kingdom of people, households, fields, food, prices, wages, workshops, know-how, a crown with a treasury and a line of
rulers. On top of it, fourteen psychological traits per person, formed from the world they were born into, from their
father, and from a fixed temperament; and five hundred firms over a thousand years whose leaders' traits drive five
decisions a year, with succession, closing, and luck that is keyed rather than drawn. The firm layer reads the kingdom
and never writes back into it. The king is the player; the model advises and never decides.

## What is strong, and I would defend in front of anyone

1. **Fidelity where it can be checked exactly.** The economy reproduces its reference to the bit: people, births, deaths
   and hungry households identical for the first 71 years with the reference's own switch off, ground fertility
   identical every year, know-how and food price to within one part in a hundred million until year 62, the two emergent
   stocks identical to zero, culture in year 51 and schooling in year 73 as the reference has them.
2. **The firms reproduce their reference cell for cell.** Given the reference's own thousand-year world, the port
   produces the same five hundred firms, the same index, fifteen columns and no differences: same survival curve, same
   biggest house, same recorded acts, same split of the spread.
3. **The traits are exact where they must be.** The temperament hash is proved against values the reference printed, to
   the last bit, including the inverse normal at both tails.
4. **Determinism.** Every run is reproducible from its seed and its settings. Two men in one seat meet the same history.
   A save and a straight run are identical to the bit, which was not true before this work and is now checked.
5. **It can explain itself.** Of 500 closings on the reference world, 9 are insolvency and 487 to 491 are the
   losing-year tolerance, on every seed tried. Before the diagnostics existed, the model could only say that a firm
   closed. Now it says which rule closed it, what the ceiling took from it, what an average man would have decided in its
   seat, and what the price and the people did.
6. **It is now wired into the model.** A live kingdom records its own world, the firms run over it, the diagnostics read
   it, and the player-king gets an advice sheet with the pressures, the numbers and the options.

## What is weak, and I will not dress up

1. **The survival curve is not realistic.** Five-year survival of 72.6 per cent is too generous against real business
   demography, and the collapse after twenty-five years is too abrupt. The model's firms do not die the way real firms
   die.
2. **The character layer is barely validated behaviourally.** Raising the trait pull from 0.15 to 0.70 moves ten-year
   survival by under three points. What the traits demonstrably do is decide how long a man keeps a losing house open:
   that is the mechanism that closes 491 of 500 firms. That is a real finding and a narrow one. I would not claim more
   for it than that.
3. **The coupling is one-way.** The firms read the kingdom and never write back. A kingdom whose five hundred houses
   produce, hire and fail has no effect on its own wages, prices or hunger. That is a design choice for safety, and it is
   also the largest thing missing.
4. **Two rules are doing work that the economy should be doing.** The capital ceiling binds in 248 to 279 years of a
   thousand and moved 339,166 of capital out of the firms, a quarter of everything they earned. The food price sits on a
   stop of 9.0 for 516 years and, at that price, the share of spending that goes to anything other than food is zero: the
   kingdom buys nothing but food for five centuries. Both are the same kind of mistake: a number where a mechanism should
   be.
5. **The food system saturates, and taking the stop off does not fix it: the kingdom collapses.** With the stop removed
   the price climbs to 9.5 by year 520 while demand stays 3.5 times supply. Between 520 and 531 it goes to 768.89 and the
   population falls from 205,931 to 180,604; by year 1000 the kingdom is 48,488 people, against a peak of 515,925 in the
   stopped world. I then built the three answers it seemed to need - new ground, buying abroad, better yields - and
   measured each on the same history: all three push the fall back and change who is left at year 600 (new ground 861
   people, know-how 736, no answer 127, buying abroad 98), and none of them prevents it. The cause is not the price and
   not the supply channel: the kingdom crops its ground faster than the ground recovers. Cropped land rises from 55,951 in
   year 480 to 78,497 in 522 against 140,000 of arable; fertility falls from 0.468 to the floor of 0.050 and the soil
   multiplier from 0.684 to 0.224; food grown falls from 66,143 to 30,576 while the hands working the land rise from
   54,488 to 76,567. The kingdom starves with more hands and more fields than it started with, because the fields are
   worn out. I first read this as a labour shortage and said so; a rule that lets unworked ground out to households with
   hands was built and measured, and it changed nothing at all - the farms were staffed all along, 89,274 adults against
   76,567 hands used - which is how I found out my first reading was wrong. This is the single most important thing I
   found, and it is the one I would fix first in the game: a rule that rests the ground when its fertility falls, instead
   of a number that lets it be cropped to dust.
6. **The late population decline is unexplained.** Population peaks at 515,925 in year 585 and ends 34.2 per cent lower,
   with only 3.9 in a hundred hungry while it falls. A kingdom losing a third of its people while nobody is hungry is not
   a famine, and I do not yet know what it is. The corrected world does offer one candidate mechanism - soil worn out by
   cropping - but that is a lead and not a finding: nothing yet shows it is what happens in the stopped world, and it
   would have to be measured there before it is written down as the answer.
7. **Performance.** A year costs about 0.7 seconds at 175,000 people and 6.5 at 500,000. A thousand years is twenty
   sittings. That is why the tape is recorded in pieces.
8. **No empirical validation.** None of this is checked against real history. It is checked against itself, against its
   reference, and against the mechanisms' own arithmetic. That is the honest ceiling of what has been shown.

## What I would take from it, if I were building the game's AI model tomorrow

- **The traits module, whole.** It is exact, deterministic and cheap, and it gives every person in the world a character
  that came from somewhere instead of a random number. This is the part I would build the model on.
- **The firm layer, as the economy of the houses that are not the player.** It already produces five hundred houses with
  leaders, successions, failures and a story for each. That is exactly the texture a kingdom game needs and cannot get
  from an aggregate number.
- **The diagnostics and the advice sheet, as the model's voice to the king.** The model should never decide for the
  player. It should say what is binding, with the number that shows it, and what the options cost. That is built.
- **Keyed luck.** Every event is a hash of who, when and what, so the world is surprising and still reproducible. That is
  worth more than it sounds: it makes bugs findable and stories repeatable.
- **The tape.** Record the world once, then replay any number of firm histories, placebos and experiments on exactly the
  same world. It is the cheapest way to keep a simulation honest.
- **The scorecard.** A model that can print its own weak numbers is one you can trust further.

What I would not take as it stands: the survival curve as a description of real business, the capital ceiling, the price
stop, and the labour rule that turns 10.6 per cent survival at twenty-five years into 84.8. Each of those is a rule that
is doing the economy's job badly, and each has a measurement behind it in this repository.

## The best way to benefit from it

1. **Keep the world and the houses apart, and then join them once.** Finish the food system first (land, yield or
   imports), because every number measured on the current world will be measured again. Do not build on sand.
2. **Then close the loop.** Let the houses hire, pay wages and fail into the kingdom's own labour and prices. That single
   change turns two good simulations into one model of a country.
3. **Then make the model speak.** The advice sheet is the product: a king who can ask why his kingdom is short of food
   and get a number, an option and a cost.
4. **Then widen the sample.** Four seeds, not one, for every claim that reaches Ahmed or a player. The biggest house
   moves from 17,213 to 70,563 across seeds: the model's properties are stable, its individual stories are not.
5. **Then make it faster.** Columnar state, snapshots only when needed, and the world recorded once and replayed.

## The one-sentence verdict

The mechanism is trustworthy and the history is not yet: this simulation can be relied on to behave the same way twice
and to explain why a house died, but not yet to describe a real economy, and the two rules that hide that gap - a stopped
price and a capital ceiling - are now named, measured, and replaceable.
