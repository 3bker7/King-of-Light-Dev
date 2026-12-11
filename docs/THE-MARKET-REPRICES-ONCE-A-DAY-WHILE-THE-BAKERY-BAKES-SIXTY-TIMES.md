# The market reprices once a day while the bakery bakes sixty times

Computed 2026-12-12 from the game's price law and its production clock, following from the note that the calendar is the
mint.

## The two clocks

| | production | the market |
|---|---|---|
| how often it acts | every tick, sixty batches a day for a bakery | once per game day, at the daily rollover |
| how far it moves | 120 bread a day from one bakery | one silver per thirty net requests, capped at thirty-five percent a day |
| what one bakery's surplus does | 70 bread a day onto the shelf | 2.5 silver off the price, **12.5 percent**, once |

## What it says

**The market cannot see the production it is pricing.** A bakery changes the shelf sixty times before the bourse opens
its books, and when it does, the whole day's surplus is worth two and a half silver on a twenty silver loaf.

**A glut therefore cannot correct a building's economics.** One bakery's surplus moves bread by 12.5 percent a day and
then stops moving it, because the kingdom eats the rest and the surplus is a fixed daily quantity, not a growing one. The
price settles where the appetite leaves it, not where the production cost would put it.

**And the year is 360 rollovers against 43,200 loaves from a single bakery.** The price book gets one look at a number
that arrives sixty times a day.

## What it means for the wiring

In the model, prices are what make a farm unprofitable: the harvest is sold at what the market will pay and the wage is
paid in coin, so the market is the binding constraint. **In the game the market is not a constraint at all**: it moves in
daily steps of one silver while the buildings move sixty times a day, so the price is a slow rumour about the supply
rather than its price.

Any wiring that carries the model's price mechanism into the game has to answer this first: a market that opens once a
day cannot discipline buildings that produce sixty times a day, whatever the elasticity.

Nothing in the working copy was changed and nothing was tuned.
