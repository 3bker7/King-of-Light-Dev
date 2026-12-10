# Buying ground takes coin out of every purse and puts it in none

Measured 2026-12-10 with the economy built the way the game builds it (a seed, brakes off, no soil, no
politics), seeds 5 and 13, a hundred and twenty years, reading the crown's purse, the coin paid for ground
and the total cash households hold. Read from the code as well: what a payment does. No file edited, no
number moved.

## What the numbers show

| year 120, game settings | seed 5 | seed 13 |
|---|---|---|
| coin paid for ground that year | 3,733 | 4,764 |
| all household cash, added up | 18,972 | 21,940 |
| the crown's purse | 748 | 846 |

In the last year of the window a fifth of all the coin households hold is paid over for ground, and the
crown's purse is not a twentieth of it.

## What the code says

A payment in this model moves coin from one person's purse and writes a line in the gold ledger naming who
received it. It does not credit anyone's purse. The crown's purse is credited in four places: the yearly
tax, the fee for opening a workshop, the estate of a household that dies out, and the purse of a man who
dies with no heir. Ground is not among them.

So when a household buys ground from the crown, the coin leaves that household's purse, the ledger records
it as going to the crown, and the crown's purse does not grow by it. Inside the economy the coin is gone
from every purse. The game's own door settles every ledger line into a sink and empties it, so it does not
reappear there either.

## What it means

This is the mechanism behind the finding that the median household holds no money. Every household with
spare coin spends half of it on ground each year, and that coin does not come back into circulation. The
money supply of the played world shrinks by a fifth of its own stock every year through this one door, and
the only thing putting coin back is whatever the crown pays out in relief.

It is also why the crown's purse is small while the ground market is large: the crown is not getting rich
on the land, the land is simply absorbing the coin.

This is a design question and not a measured fault. If the intent is that the crown gets paid for its
ground, the coin should land in its purse; if the intent is that buying land takes money out of the world,
then it already does, and it should be a deliberate choice written down rather than a side effect.

## What I did not do

No file edited, no number moved. The claim about the code is from reading the payment function and the four
places the crown's purse is credited, both named above so they can be checked.
