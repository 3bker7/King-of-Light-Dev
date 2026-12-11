> **Correction at the head, before this note is relied on.** The note says the sold ground leaves the kingdom. It does
> not, and that was my error. The sale takes the ground from the man and puts it back in the crown's unsold pool, which
> is how the model already handles a distress sale (`SELLING-GROUND-TO-EAT-CREATES-COIN` says the same). Measured to
> check it: the crown holds 139,149 and 138,879 units of ground against 140,000 arable at year 120 as things stand, and
> 139,525 and 139,195 with the forced sale, so the people of the two kingdoms hold between 0.3 and 0.8 percent of the
> map either way. Nothing is lost; a household that sells is a household that holds less, and the ground goes back to a
> crown that already holds almost all of it. The title overstates: what the rule takes is not the ground out of the
> kingdom, it is the ground out of the household. The coin it mints from the market stands as measured.

# A forced sale pays the overdraft and takes the ground out of the kingdom

Measured 2026-12-11, seeds 5 and 13, a hundred and twenty years, **with the model's own mortality on**, both runs
identical except for the one rule added. Arrays checked against the roster before reading.

## The rule

A new module, `src/ai/noor-brain/economy/EconomySettlement.ts`. When a purse is below zero the man sells ground until
the purse is level, at the market price less a quarter for being forced, and never more ground than he holds. One wiring
line, in the year step immediately after the consumption step: `settlePurses(w)`.

The quarter is a design choice, not a measured result. The rest is arithmetic.

## What it does to the debt

| year 120 | seed 5 as it stands | seed 5 with the forced sale | seed 13 as it stands | seed 13 with the forced sale |
|---|---|---|---|---|
| purses below zero | 30 | 19 | 39 | 29 |
| what they owe between them | 595 | 131 | 1,157 | 248 |
| coin in all purses | 446 | 787 | 800 | 1,366 |

**It pays most of the overdraft down: four fifths of it on both kingdoms.** That is the thing the model could not do
before.

## What it costs

| year 120 | seed 5 as it stands | seed 5 with the forced sale | seed 13 as it stands | seed 13 with the forced sale |
|---|---|---|---|---|
| ground held by the kingdom's people | 851 | 475 | 1,121 | 805 |
| households with no ground | 8.1 percent | 13.4 percent | 11.7 percent | 9.6 percent |
| workshops | 13 | 4 | 24 | 15 |
| people | 803 | 751 | 1,458 | 1,248 |
| town wage | 1.882 | 3.205 | 1.520 | 1.711 |
| inequality of wealth | 0.363 | 0.318 | 0.327 | 0.268 |
| share held by the rich class | 0.210 | 0.176 | 0.146 | 0.048 |
| crown's purse | 55 | 43 | 100 | 44 |

**The ground does not go to another household. It goes back to the crown.** Over the century the rule sold 1,906 and
3,070 units of ground, and the people of the two kingdoms end holding 376 and 316 units fewer than they started with at
year 120. See the correction at the head: the ground is not destroyed, it returns to a pool that already holds more than
ninety nine percent of the map.

**And it makes 13,182 and 20,865 coin over the century.** That is the market paying for the ground, and the market is a
coin source in this model, so every unit sold this way mints coin. The coin created is between seventeen and twenty six
times the whole coin stock at year 120, which is why the purses look fuller and why this is not a free improvement.

**The workshops thin out on both kingdoms** (13 to 4, 24 to 15), and at year 60 on seed 5 they do the opposite (1 to
11). The size of the change cannot be predicted from the rule; the direction on the final year is fewer.

## What it says

The rule does exactly what it claims: an overdraft that nothing in the model could pay is now paid down by selling what
the man actually owns. It is not a fix, because it buys the debt with three things the model does not price: coin minted
by the market, ground removed from the kingdom, and workshops that no longer exist.

**A debt is only payable if the coin the debtor pays with already exists.** That is the sentence the two measurements
together produce: the debt note showed nothing collects an overdraft, and this note shows that the one thing that can,
collects it in coin that was not there before.

## What was not measured

- Where the sold ground should go. The crown, a neighbour, or the market: the model's distress sale already uses the
  market, and this rule follows it rather than deciding the question.
- Whether a household that has sold its ground recovers. The run shows the aggregate, not the path of a household after
  a forced sale.

Nothing in the working copy was changed and nothing was tuned.
