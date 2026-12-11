# The game's bakery is a mint too, and it repays its seventy gold in five and a half days

Computed 2026-12-12 on the same arithmetic as the farm note: the game's own constants, one production tick of
twenty-four game-seconds, a three thousand six hundred tick game day, thirty-day months, a hundred silver to the gold,
and every good valued at the bourse's base price.

The arithmetic is in `scripts/arithmetic/building-payback.ts`; its transcribed table reproduces the numbers read
straight from the game's constants, to the gold.

## One bakery

| | the game's bakery |
|---|---|
| what it costs to raise | 70 gold, plus two wood and two stone (70.4 gold all told) |
| who works it | one hand at twelve gold a month, a hundred and forty-four a year |
| what one batch does | one flour and one water become two bread, in sixty ticks |
| batches in a game day | sixty |
| bread in a game year | 43,200 |
| what the bread sells for | 8,640 gold |
| what the flour and water cost | 3,888 gold |
| what the hand is paid | 144 gold |
| what the owner keeps | 4,608 gold |
| **years to repay** | **0.015, about five and a half game days** |

The farm, for comparison, at the same basis: 43,200 crops, 3,888 gold of takings, a 240 gold wage bill, 3,072 gold
kept, and a three and a half day payback. The two are the same kind of business, and the bakery is the slower one.

## The output that makes it an ordinary asset

A bakery would have to bake **1,373 bread a year** to pay its hand and repay its seventy gold over ten years: 687
batches a year, one batch every twelve and a half game hours, instead of sixty batches a day. That is a **thirty-one
fold cut**. At that output the hand takes ninety-five percent of the surplus and the owner keeps seven gold a year.

For the farm the same cut was sixteen fold, to 2,700 crops. So the bakery needs a deeper cut than the farm, because a
bakery's margin per batch is thinner (twenty-two silver a batch against the flour and water it eats).

## The caveat that matters: the kingdom has to eat it

These figures assume the bread sells. A staffed bakery's shelf sells to households at the live bourse price, and a
kingdom of fifty people eats fifty units of food a day, while one bakery bakes a hundred and twenty bread a day.

- To cover its flour, its water and its hand, the bakery has to sell **56 bread a day**: it does not break even on the
  kingdom's appetite alone.
- With fifty eaten by the kingdom and the other seventy sold on the bourse at seventy percent of the buy price, it
  takes in 19.80 gold a day against 11.20 out, and still repays its build in **eight game days**.
- If the surplus is dumped unsold instead, it **loses 1.20 gold a day**: an over-built bakery is a cost, not a mint.

So the appetite cap costs the mint its best days but does not turn it into an ordinary asset. Only unsold bread does.

## What the model says

The model's workshop returns **minus twenty-two percent** on its inputs at the prices measured earlier in this series:
it loses money on every batch it makes. The game's bakery makes twenty-two silver on every batch, and pays its hand
three percent of what it keeps.

**So the workshop disagrees between the two systems by the same kind of margin as the farm did**, and the disagreement
is in the game's cycle speed and its prices, not in the model's costs.

## What it means for the wiring

A player's bakery is a printing press, exactly as his farm is: five and a half days to repay a seventy gold build, then
4,608 gold a year for nothing. Any wiring that carries the model's workshop return into the game would make bakeries a
loss, and any wiring that carries the game's bakery into the model would make bread a licence to mint.

Nothing in the working copy was changed and nothing was tuned.
