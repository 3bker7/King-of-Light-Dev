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

## The shop's books — found, not yet fixed

A private shop's ledger records no sales even though its shelf empties. The cause is located: a retail sale credits the
owner's purse directly, in the four payment branches of the spending engine, and never calls `addToPrivateBooks`. The
books are only written in two other places - the purchase-order settlement in the game reducer and the closure sale in
the monthly processor - so retail trade is invisible to them.

The fix is one call per branch, beside the payment: add the sale to that cube's running books, keyed by the shop's own
cube id, so that `snapshotPrivateBooks` carries it into last month's books. It is not in this patch yet because it must
be verified against the shelf: units leaving the shelf must equal the sales the ledger records, month by month, and
that check has not been run.

## The shop's books — fixed, and checked against the shelf

The fix is in `shop-books.patch`: the spending engine now returns the gold of retail sales per privately owned cube, and
the monthly turn adds that to the shop's running books, so the month's snapshot carries it. Measured on the frozen
trading kingdom, twelve months, seed 4242: the shop's ledger records 13 gold of sales a month where it recorded zero,
and the shelf gives up 8 units a month. Eight units at the retail price is about sixteen gold of takings, of which the
owner's share is seventy per cent - eleven to thirteen gold. The ledger and the shelf now agree in size and in
direction, month after month.

It is not yet an exact per-good check: the shelf count and the ledger would have to be compared good by good, at each
good's price, to prove the last coin. That is the remaining verification.

One branch is not yet wired: the leisure venue records no sale to its books. The attempt tripped on a name inside that
function and I pulled it rather than leave a broken line; it is a small follow-up.


## The silver remainder now travels in the save

The remainder used to live in memory only, so a save taken between two sales dropped the
fraction of a coin the crown was owed. Two patches close it: `duty-saved-type.patch` adds
`marketDutySilver` to the persisted save shape, `duty-save.patch` writes it out on save and
reads it back on load, and `crownMarketDuty.ts.txt` gains `exportDutyRemainders` /
`importDutyRemainders`.

Proof, run as separate processes so the reload is real (`duty-remainder-proof.ts.txt`):
ten 2-gold seller shares, each owing 20 silver, so five shares make one coin.

    uninterrupted, ten shares                 2 gold, remainder 0
    seven shares, save, reload, three shares   2 gold (1 + 1), remainder after load 40 silver
    the same split, save WITHOUT the field     1 gold (1 + 0) - one whole coin lost

So an interrupted run now collects exactly what an uninterrupted one collects, to the
silver, and the old path visibly loses a coin on the same series.
