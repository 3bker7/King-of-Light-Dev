# Open decisions, in one place

These are Ahmed's to make. Nothing here is a plan and nothing changes because it is listed. Each line
says what the choice is, what the measurements say the options do, and what would settle it.

Settings note: "the game's settings" means the economy built the way the game builds it, a seed and
nothing else, so the brakes are off, there is no soil depletion and no politics. "The older settings" means
the brakes on and the soil depleting, which is what the first two weeks of notes used.

---

## 1. Should the political layer be wired into the game at all?

Right now it is not. The model's politics is reached only by a test harness; the game never calls it.
So the played game has no politics in it, whatever the model can do.

- Measured: no political current, crisis or answer ever runs in the played game. Nothing.
- To close: Ahmed says yes or no. If yes, the next measurement is what wiring it changes in a played year.

## 2. How long should the economy's shadow run?

It stops at 120 years, and it does not hand over at the end: it returns the same record unchanged for every
year after, so a long game shows an economy identical at year 400 and at year 120.

- Measured: inside 120 years the town is small. On the older settings the kingdom has 8 workshops at year
  120 and 3 on the second kingdom; everything worth measuring happens in years 300 to 900.
- To close: Ahmed picks a horizon. Anything past 120 needs the settings question below answered first.

## 3. Which settings should the shadow run with?

The game passes a seed and nothing else. The notes measured a world with the brakes on and the soil
depleting. They are different worlds.

- Measured at year 120, the game's settings against the older ones: 6,705 people and 108 workshops against
  8,243 and 165 on one kingdom; 15,343 and 444 against 12,843 and 110 on the other.
- With the game's settings and no brakes, the kingdom explodes past the window: 808,122 people by year 233.
  The 120-year cap is currently the only thing stopping that.
- A third option belongs here: the game runs with no emergence layer, which pins the trust of strangers,
  thrift, schooling and the regard for trade at their defaults so none of them can ever move. With the layer
  on, trust starts at 0.45 and climbs to 0.68 and 0.79, schooling runs, and wealth inequality falls on both
  kingdoms (0.423 and 0.402 to 0.385 and 0.326). That is the first lever found that moves concentration the
  same way on both.
- One caution on that third option: turning the culture layer on as it stands deletes the merchant economy.
  Without it, four workshops in five are trading houses (86 of 108 and 273 of 444). With it, there is not a
  single one, because the layer sets the regard for trade below the regard for craft and the founding step
  picks the most-regarded sector instead of following its own rules.
- To close: Ahmed picks which settings the played world should have, and whether the culture layer is one of
  them. The cap question depends on it, and the culture layer needs the regard for trade looked at first.

## 4. Should a household short of coin be able to sell ground back to the crown?

- Measured on the older settings: workshops at year 120 go from 165 to 240 on one kingdom and 110 to 165 on
  the other, and the price of ground does not move. On those settings it is the cheapest fix found for a
  town that cannot grow.
- Measured again on the game's own settings, it is a coin flip: workshops go from 108 to 181 on one kingdom
  and from 444 to 192 on the other, while the number of adults over the cash bar barely moves. So the door
  changes the path of the kingdom rather than turning poor households into founders, and which way it goes
  depends on the seed.
- The other two land doors were read on the game's settings and are worse: a market between families moves
  the workshop count in opposite directions on the two kingdoms (108 to 173, 444 to 278), and closing the
  crown's sale concentrates the ground harder (top tenth's share 0.640 to 0.689 and 0.655 to 0.704).
- None of the three breaks up the wealthiest tenth's holding.
- To close: Ahmed says whether the door opens, and whether the goal is more workshops or less concentration,
  because no door found so far does the second.

## 5. When a household buys ground, should the coin reach the crown, or leave the world?

Today it leaves the world. The coin goes out of the household's purse and the crown's purse is not credited;
only tax, the workshop fee, dead households' estates and heirless purses feed the crown.

- Measured in the final year of the window: 3,734 and 4,764 paid for ground against 18,972 and 21,940 of
  cash held in total, while the crown's purse held 748 and 846.
- This is why the median household holds nothing: every household with spare coin spends half of it on
  ground and that coin does not come back.
- To close: Ahmed says which he wants. If the crown should be paid, it is one line.

## 6. Should the workshop entry fee stay at zero?

It is wired and its default is zero, and the game builds the economy with no ruler to raise it.

- Measured: 553 and 1,005 workshops opened over the window and the crown's purse received nothing for any
  of them. The gate is the founder's own coin and skill, and the crown is not a party to it.
- To close: Ahmed says whether a ruler should be able to tax entry, and at what level. It is one number.

## 7. Do the two authored birth elasticities stay as they are?

The two numbers that make births follow income (-0.28) and skill (-0.18) are the largest single lever found.

- Measured: with both set to zero the kingdom is about six times bigger at year 300.
- They are authored values, not measured results, and they are Ahmed's.
- To close: Ahmed says keep or change. Any change should be re-measured on both kingdoms.

## 8. Should the harvest create coin?

Farm sales are the largest single source of new coin in the model: 88,323 and 142,554 over the window, put into
purses without taking anything out of any other purse.

- Who receives it is who holds the ground, and the top tenth of households holds two thirds of the ground.
- To close: Ahmed says whether the harvest should be paid for out of someone's purse rather than created.

## 9. Should a wage bill be created or paid by the owner?

A workshop's wage bill is subtracted from its owner's profit, but the wages themselves are created for the hands
rather than taken from the owner's purse.

- Measured over the window: wages put 34,810 and 36,185 into purses; profit put 795 and 8,080, because profit is
  what is left after an expense the owner never paid.
- To close: Ahmed says whether wages should come out of the owner's purse. It is one line, and it would change
  who ends up with the coin more than any other number found so far.

## 10. Does the shadow kill its own people?

The shadow the game runs builds the economy in live mode, which defaults to the game owning death, and nothing
ever reports a death into it. Measured over a hundred and twenty years on two kingdoms: zero deaths.

- Measured: with the model's own mortality switched on, the same seeds and the same settings give 803 and 1,458
  people at year 120 instead of 6,705 and 15,343, 13 and 24 workshops instead of 108 and 444, a town wage of 1.882
  and 1.520 instead of 3.042 and 2.343, and a crown's treasury of 55 and 100 instead of 748 and 846.
- Every note in the series was measured in the no-death kingdom, because that is the kingdom the game runs.
- To close: Ahmed says whether the shadow should carry the model's own mortality or stay as it is. It is one
  option in the runtime, and it changes the size of the kingdom more than any other number found.

## 11. Does the crown keep giving ground away to households that fall short?

Any household holding less ground than its adults need is granted crown ground up to fifteen percent above that
need, every year, for nothing. Nobody has proposed changing it; it is listed because it turned out to carry the
whole shape of the kingdom.

- Measured with the grant switched off, seeds 5 and 13, year 120: households with no ground 0.051 and 0.072 become
  0.348 and 0.272, households under one basket 0.051 and 0.072 become 0.922 and 0.781, wealth inequality 0.423 and
  0.402 becomes 0.956 and 0.727, population 6,705 and 15,343 becomes 72,321 and 42,532, and the crown's treasury
  748 and 846 becomes nothing at all.
- To close: Ahmed says whether the grant stays as it is. Nothing needs to change for it to stay.
## 12. Should the farm wage still stop at four?

The farm wage is the town wage times seven tenths, scaled by how many hands the farms want against how many there
are, and then held between a floor and four. Both kingdoms reach the ceiling and stay there.

- Measured, seeds 5 and 13, year 120: farm wage 4.000 and 4.000 against a town wage of 3.042 and 2.343, so the
  countryside pays thirty one and seventy one percent more than the town. The ceiling is reached by year 100 on
  both kingdoms and never left.
- To close: Ahmed says whether four stays, or whether the ceiling should move and where.

## 13. Who holds the levers: the player, or whoever sets the model up?

The model carries fourteen settings across three seams: how thrifty people are, how much they value schooling, how far
they trust strangers and how much they respect each trade; the tax rate, the income a household keeps before tax, the
share of the treasury paid out as relief, which classes are protected, how firmly property is enforced and how far the
crown favours the rich; and whether people may move, may own ground, may open a workshop, what a permit costs and which
trades are forbidden.

The game gives a player decrees, a rate that changes the burden of building taxes, where a building may stand, a wage
floor by decree, and what the crown builds. It gives him none of the model's fourteen.

- Measured: three of the fourteen are the settings this series found to be cliffs rather than dials. Trade respect at
  0.999 behaved exactly like 0.75; the homestead rule did nothing between nought and twice the need and everything at
  zero; the wage setting helped two kingdoms and ruined two.
- Measured: the crown's purse is 748 and 846, fifteen times the treasury its own politics advisor requires before it will
  offer any option, so the model's politics is held back by this decision and not by money.
- The question: is the player meant to hold those levers, or is the model's kingdom a world the player walks through with
  its levers set by whoever builds it? In the game the player is the king. As the model stands, the king is a
  configuration file.
- To close: Ahmed says which of the two the game is. Nothing needs to change for the levers to stay where they are.
