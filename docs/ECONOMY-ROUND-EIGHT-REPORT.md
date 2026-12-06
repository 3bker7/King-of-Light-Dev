# Round eight: the crown's own revenue, and what the measurement found

Written the evening of 2026-12-06. Everything below was measured on this machine, on the private working copy, with the
game's own monthly turn. Nothing of the mirror was edited; the changes are patches and harness files, named at the end.

## 1. What was broken

**The duty was rounded out of existence.** A share of the shop taken as a tenth of the seller's share, counted in whole
gold, is nothing on a two-gold sale: a fifth of a gold floors to zero. The first measurement showed the crown collecting
21 gold in thirty-six months and nothing at all on half the seeds. It looked like a mechanism that did not work. It was
a mechanism being erased by the size of the coin. The wage system had already learned this and settles in silver.

**A retail sale never reached the shop's own books.** A private shop sold six to eight units of food a month and its
ledger read zero, because a retail sale credits the owner's purse directly and never writes to the shop's books, which
are written in only two other places. A shop that trades every day looked like a shop that never traded.

**The crown's wage never reached the household.** This is the one that held poverty up. The crown did employ and did pay
on time - due fifteen, paid fifteen, one worker, month after month, with the worker's purse rising from 46 to 76 in six
months - but in the harness the payroll record was read and thrown away, so every figure came back empty and the wage
looked absent. In a kingdom where nobody is paid, a purchase tax is paid by whoever holds the coin at the counter, and
that is the unemployed and the pensioner as readily as the earner.

Three wrong turns are kept here because they are the same mistake three times: the shop's ledger reading zero while the
shelf emptied, a probe asking for a crew that had never been seated, and a payroll record discarded after being read.
An empty book is not an empty world. The first question about a zero is whether anything was written down.

## 2. What was done

**The duty, counted in silver.** Ten per cent of the seller's share of every sale at a privately owned shop, taken at
the sale, from the seller and not the buyer - the buyer already pays the thirty per cent palace fee, and a duty on him
would show up as hunger. Ten per cent is a design choice with its anchor named, the classical tithe on trade, the ushr;
it is not tuned to any target and was not changed when the numbers moved. The duty accrues in silver per shop and is
paid into the treasury in gold when the silver fills a coin, so a tenth of a small sale is real money.

**The shop's books write their own sales.** The spending engine reports the gold of retail sales per privately owned
shop and the monthly turn writes it into that shop's books, so the month's snapshot carries it. Measured: the ledger now
records 13 gold of sales a month where it recorded zero, against eight units leaving the shelf - consistent in size and
direction, month after month. The coin-exact per-good check is not done.

**The wage circuit, run as a player may choose it.** The default salary system is daily, and daily wages are paid by the
day-by-day rollover that a monthly harness never runs. Choosing the monthly system settles wages at each month boundary
- a legal player choice - and the payroll then reads due and paid every month.

Which of these is a patch and which is harness: the duty and the shop's books are patches waiting for Biro (in
`patches/crown-market-duty/`, with a note saying how to apply them); the monthly salary choice is only in the harness,
because it is a choice a player makes, not a change to the game.

## 3. What was measured

Same frozen kingdom throughout - my construction, not a player's: a privately owned food shop and a crown cafe on empty
ground, one adult seated in each, shelves stocked, forty gold to each adult at the start, and then only the game's own
monthly turn. Six seeds, thirty-six months.

| side | poverty settled | crown takings | treasury at end |
|---|---|---|---|
| no duty, no crown wages | 87.7 per cent | 224 gold | 1,098 - 1,474 |
| duty alone | 91.5 per cent | 298 gold | 1,079 - 1,323 |
| duty and crown wages | 48.4 per cent | 881 gold | 583 - 1,028 |

Per seed on the third side: 69.4, 40.0, 54.2, 33.3, 61.1, 32.4.

Gold is conserved on every seed on every side, to within a sub-gold rounding in the world-total check that is named in
the working notes rather than hidden.

The before, labelled: the old before on a fresh kingdom nobody plays is 78 per cent (86, 67, 100, 50, 78, 89) on a
kingdom of five to nine people that empties out within six to nine years. It is not the same kingdom as the table above
and is shown beside it, never mixed with it.

## 4. What the numbers say

A crown share of the shop alone makes the kingdom poorer: poverty rises from 87.7 to 91.5. A crown share of the shop
that pays wages makes it much richer: 91.5 to 48.4, and the crown's takings nearly triple because people with wages buy.

So the revenue and the wage are one mechanism, not two. A treasury that collects and does not spend is a drain with
extra steps. The throne must earn and then pay, and the paying is the half that reaches the household.

And the incidence finding stands behind it: counted over six runs, the unemployed paid 11.4 gold a head against the wage
earner's 12.3, pensioners 36.1, children nothing at the counter. A purchase tax falls on whoever holds the coin, and the
palace fee takes ten times what the duty takes. Most of the burden was there before the duty existed.

## 5. What is still open

- The band is undershot, not met. The third side averages 48 per cent, well under his 66 to 72. One seed lands inside
  it. Whether the band is the right target once the crown pays wages is now a real question, and not one I will answer
  by tuning a number.
- The per-household wage figure is not measured; only one worker's purse was followed.
- The leisure venue still does not write its sales to its own books.
- The duty's silver remainder lives in memory, not in the save, so a save mid-accrual would lose the unpaid fraction.
  That is a question for Biro about where the remainder should live.
- The coin-exact check on the shop's books - shelf units against ledger sales, good by good - is not done.
- The kingdom is my construction. A save from the live game would settle all of this on ground I did not build.

## 6. Where everything is

- `docs/CROWN-SHOP-SHARE.md` - the design and its anchor.
- `docs/CROWN-SHOP-SHARE-MEASURED.txt` - every run of the duty, both ways, word for word.
- `docs/WHO-PAYS-MEASURED.txt` - the incidence count and the payroll findings.
- `docs/THREE-SIDES-MEASURED.txt` - the three sides, raw output.
- `patches/crown-market-duty/` - the two patches and the note on applying them.
- `sandbox-tests/chain5-poverty-honest.ts` - the honest counter.
- `sandbox-tests/chain5-trading-kingdom.ts` - the frozen trading kingdom, three sides by one flag.
