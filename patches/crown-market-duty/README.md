# The crown's share of the shop — patch

Not applied to the mirror. This folder is my own space; Biro reviews and wires it.

- `crownMarketDuty.ts` — new file: the duty's size and its arithmetic. Ten per cent of the seller's share, anchored
  on the classical tithe on trade, named as a design choice, not a measured result.
- `spending.patch` — the change to the spending engine: at each of the four retail payments (food at a shop, leisure
  at a venue, clothing, shoes), when the seller is a private owner, a tenth of his share is paid to the treasury at
  the sale instead of to him. Crown-owned shops already pay the crown and are untouched.

Why there and not on the buyer: the buyer already pays the thirty per cent palace fee; a duty on the buyer raises
the price he feels and shows up as hunger. Why per sale and not a monthly bill: a bill is owed whether or not trade
happened and becomes arrears in a thin month.

Conservation: the buyer's money moves to the treasury instead of the owner. Nothing is minted, nothing is absorbed.
The sale's three parts (palace fee, seller's net, crown duty) still sum to the price paid.

Status of the measurement: the patch is applied in a scratch copy and the game's monthly turn runs with it, but the
kingdom I build for the test still does not trade (no food and no leisure takings in thirty-six months), so the duty
has not yet been seen to collect anything. That is the next piece of work: a kingdom in which citizens actually buy.
