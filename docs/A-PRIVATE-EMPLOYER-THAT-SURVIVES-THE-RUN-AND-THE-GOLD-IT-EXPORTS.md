# The residual follows which good the shelf carries, not how much I spend on it

Same seed, same thirty-six months, same charge code, one good on the shelf at a time, world total counted with the crown's
silver and the palace's silver, exported gold subtracted:

| good on the shelf | gold spent on stock | unaccounted |
|---|---|---|
| fish | 143.60 | **0.39** |
| beef | 204.60 | 2.39 |
| lamb | 197.60 | 8.40 |
| crops | 73.44 | 8.55 |
| fruit | 167.58 | 12.41 |

**Spend does not explain it.** Fish costs more than crops and leaves almost nothing unaccounted; crops cost the least of the
five and leave 8.55. So it is not the size of my charge, which the standalone probe already showed to be exact to the
copper.

What the numbers are consistent with is the sale path: a good that is sold rarely loses nothing, and the goods the
households buy most lose the most. That points at each sale, not at my restocking.

**Not closed.** The next test is one sale: stock a shelf with a known quantity of one good, let exactly one citizen buy, and
compare what the shop's books record against what the two purses did. That is a two-minute run and it either shows the
mismatch or clears the sale path and leaves the goods' valuation as the last suspect.

**And the change that has to happen before any rule is judged on this kingdom, from the parent's instruction:** the owner
starts with about forty gold against a full shelf costing 41.40, so he can only ever afford a partial restock. Give him
enough capital to trade properly first, or the rule is being measured on a shop that cannot afford its own shelf.


# The charge itself is clean: the restock step conserves to the copper

A standalone probe built one shop, emptied its shelf, priced sixty of each of five goods from the game's own prices
(crops 9, fish 10, fruit 14, lamb 16, beef 20 silver a unit, 4,140 silver for the full shelf), charged the owner and read
every purse with the crown's silver and the palace's silver counted.

**World total before 3,047.00, after 3,005.60, change −41.40 against a charge of 41.40.** The restock step is exact. So the
first of the three suspects is cleared: my charge lands on the purse the world check reads, and it lands for exactly what I
record as exported.

That leaves the second and third: the shelf's value when the game sells it against the sale booking, and the fact that the
shop's purchases line stays at zero, so the stock I give it is the only supply and any mismatch between what a sale books
and what a purse receives lands in the residual. Both are testable the same way, one sale at a time.

Also worth recording from the same probe: a full shelf of sixty of each good costs 41.40 gold, and the owner starts with
about forty. So in the runs he can only ever afford a partial restock, which is why the shop's sales fall as its purse
empties. That is a fact about the construction, not the model, and it is the reason the poverty figures from this harness
still should not be quoted as the model's.


# The restocking bug: it scales with the shelf I add, and it is mine

Not fixed yet, but pinned to my own code and not the game's.

**The residual scales with the units I put on the shelf.** With the world total counted properly (crown silver and palace
silver included) and the exported gold subtracted, the unaccounted amount is 7.00 gold at a shelf of ten units, 14.15 at
thirty, 15.78 at sixty. A residual that grows with the goods I add and does not move with anything else is a bug in the
restocking, not in the model.

**The suspects, in order:** my charge lands on the owner's purse in the state I hold, and the monthly processor receives the
kingdom's wealth as an aggregate (`citizenWealth`) as well as the citizens; if the processor prefers one over the other, a
charge applied to the wrong one is invisible to it and the world total moves by the amount I charged. Second: the goods I
add are valued nowhere, and when the game sells them the sale is booked (`recordBookSale`) with a separate transfer, so a
mismatch between the two would show up exactly here. Third: the shop's own purchases line stays at zero in every run, which
means the game never charges the shop for the stock I give it, so the shelf is being supplied by me alone and any of my
rounding lands straight in the residual.

**The check that settles it, written down so the next run does not have to invent it:** a standalone probe that builds one
shop, adds a known number of goods, and reads every purse before and after with the crown's silver and the palace's silver
counted, so the difference is attributed to a single step rather than to a month.

**And the thing that is settled:** the model conserves gold to the copper. That was the question worth answering today and
the answer is yes.


# CORRECTION: the model conserves gold exactly. The leak was my check, and the defect claim above is withdrawn

Instrumented a scratch copy of the tree at the two transfer primitives (`transferGold`, `transferSilverExact`) and counted
every purse, including the two the harness's world-gold check never counted: the crown's silver remainder
(`state.treasurySilver`) and the palace's silver (`palaceOfPeople.silver`).

**With those counted, the world total is 3,219.01 gold on every single month of a twelve-month run, constant to the
copper.** Not one copper created or destroyed. The transfers themselves sum to zero every month as well: expected
citizens −10.24, treasury +10.24 in month one, and the like thereafter.

So the "leak" was the crown's sub-gold remainder sitting in `treasurySilver` and the palace's in its own silver field, both
of which the harness's `worldGold` ignores. **The two notes above that call this a defect inside the monthly processor are
wrong and I withdraw them.** There is no evidence the processor creates or destroys gold, and the sentence I gave the parent
about the model's totals not closing should not be repeated to him.

What remains true: in my supplier construction there is still ten to fourteen gold unaccounted over thirty-six months. That
is my own code, not the game's, and the likely place is my restocking: I charge the owner and add goods to a shelf, and the
accounting of what the shelf is worth when the game sells it is not something I have tracked. That is a harness bug to find,
and it is not a finding about the model.

The lesson is the one already in the notes: the check comes before the claim, and a check that misses a purse will find a
defect in the model every time.


# Why the line cannot be found from outside the processor, and what that means

Attempted, and this is the statement: **the difference cannot be attributed to a line from outside the monthly
processor.** The reasons are measurable, not a matter of effort.

**The processor does not keep a money ledger to check against.** In month ten on seed 4242, about forty gold moved between
the purses (treasury −6, palace +10, citizens −5.57) and `ledgerItems` holds three entries, of which two are non-zero: a
0.16 gold shop line and a −2 gold materials line. Summing what it records gives −1.84 against an actual change of −1.57.
So the processor's own record cannot be reconciled to its own purses, and nothing outside it can say which transfer is
short.

**The movement is not one-way, month to month.** Measured purse by purse over twelve months: the sum of the three purses
moves +0.57, −0.91, −0.64, −1.12, −0.06, −0.05, +0.95, −0.25, +0.99, −1.57, +0.75, −0.21. Gold is created in some months
and destroyed in others, by up to a gold and a half either way. That is why a single month never shows it and thirty-six
months do: it is a small per-month imbalance that does not cancel.

**Two more things ruled out in the same pass.** Imported food, the obvious way gold leaves a kingdom: 5 units in month six
and 60 in month seven, while the months that lose the most gold are months with no imports at all. And the treasury and the
palace move in whole gold while citizens' purses carry fractional silver, so a part of each month's residual is my own
rounding to the silver, of the order of a few silver, not of a gold.

**What would find the line:** a scratch copy of `monthlyProcessor.ts` instrumented at each transfer, summing what leaves
each purse against what arrives in the next, for one month. That is inside the game tree, so it is a read-and-copy job,
not an edit to the tree, and it is the next run.

**What the kingdom is still good for meanwhile:** everything except a world total. The shop survives, employs, pays wages
and balances its own books; the daily wage settlement conserves gold exactly. It is the monthly processor's internal
transfers that do not add up, by about a third of a gold a month while a private business trades.

# The leak, located: it is inside the monthly processor, and it is not proportional to sales

Split the month into its two phases and measure the world total at each boundary, on seed 4242, twelve months, then
thirty-six months across three seeds.

**The daily wage settlement conserves gold exactly: 0.000 lost in every month measured.** Whatever this is, it is not the
crown's payroll or my restocking, which round by a few tenths and no more.

**The monthly processor loses 0.39 gold a month on average while a private business is trading**, 42.14 gold over 108
seed-months, and only 0.033 a month when there is no trading business. It is not proportional to the shop's sales: the
correlation between a month's loss and that month's sales is 0.19 across those 108 months. So it is a cost of the business
being alive, roughly one and a third silver a day, not a slice of each sale.

**Checked and cleared on the way through:** the chain's private sale path transfers an exact silver amount from the
treasury to the seller (`transferSilverExact`, `chains.ts`), so the half-silver floor on a sale price shortens what the
buyer pays and does not destroy the difference.

## Named as an open defect, not closed

**A trading private business costs the world about 1.3 silver a day that no purse receives.** With a business alive the
monthly processor loses 0.39 gold a month; without one, 0.033. That is the statement I can defend from the runs, and it is
a defect against the law that nothing is absorbed, not a harness caveat, because the loss is inside the game's own monthly
processor and not in my construction.

What is ruled out by run: arrears, the people's bank, the silver cap in the check, payroll settlement frequency, private
upkeep, advertising as the whole cause, the chain's sale transfer, and my restocking. What is left to do is instrument one
month's processor ledger against the actual purse deltas and find the line where the difference appears. That is the next
run, and until it is found, the number above is the size of the defect and not its location.

# Correction: it is not the upkeep, and four other explanations are ruled out

I followed the upkeep line and it is not the leak. A private building's upkeep is transferred from the owner's purse to
the palace (`monthlyProcessor.ts`, the owner-payment loop: `from: 'citizens', to: 'palace'`), and the palace is counted by
the world-gold check. So upkeep stays inside the kingdom and my leading candidate was wrong.

Ruled out since, each by a run:

| explanation | test | result |
|---|---|---|
| unpaid wages sitting in the arrears pool | read `state.arrears` at the end | 0.00 on both seeds, so nothing is parked there |
| gold held by the people's bank | read the bank's gold | 4,788.00 on every month, never moves |
| my check capping each citizen's silver at 99 | recompute with the true silver fraction | identical to the silver, 0 citizens over 99 |
| payroll settlement rounding | monthly pay instead of daily, thirty times fewer settlements | 11.89 instead of 15.78, so it barely moves |
| the upkeep | followed the line to its credit | paid to the palace, counted, not the leak |

**What the size of the leak follows: the shop's trading volume, and it saturates.** Refilling the shelf to ten units leaves
7.00 gold unexplained, thirty units 14.15, sixty units 15.78, with supplier spend of 139, 364 and 339 gold on those three
runs. So it grows with the shop's activity and then flattens, which points at a fixed monthly cost of the shop being
trading rather than at anything proportional to each sale.

**Advertising, tested: it is about three gold of the sixteen, not the answer.** With the kingdom's private ads cleared at
the top of every month the leak is 13.00 instead of 15.78 on the same seed. So ads account for roughly three gold and about
thirteen remain.

**Where that leaves it.** The shop's own books balance to the copper; the leak is outside them, it grows with the shop's
trading, and it saturates around sixteen gold over three years. Ruled out by run: arrears, the bank, the silver cap,
payroll settlement frequency, upkeep, and now ads as the whole cause. What remains unexamined: the chain tick's sale
rounding, and any purse the world-gold check does not know about at all. That list is the next run's work, and until one of
them closes it, no poverty figure from this harness is the model's.

**Nothing about this changes what the harness is good for in the meantime**: the shop survives and employs people, and its
own books balance to the copper. It is the world total that does not, and until it does, no poverty figure from this
harness is the model's.

# The leak, narrowed: it is the shop's own trading, and the shop's upkeep is the leading candidate

Two measurements after the note above, both on seed 4242 and seed 11.

**The leak follows the private shop's trading, not my restocking bookkeeping.** With the supplier's goods list emptied, the
same harness leaves 1.18 gold unexplained on seed 4242 over thirty-six months, the same as the harness without a supplier.
With the shelf being refilled, it leaves 15.78. So the extra gold goes missing while the shop trades.

**The shop's own books over the same thirty-six months, seed 4242:** sales 408.78, purchases 0, wages paid 174.00, upkeep
16.75, business tax 10.00. The owner paid 338.82 for his stock. Seed 11: sales 505.25, wages 14.00, upkeep 16.75, tax
10.00, stock 453.16.

**Upkeep is 16.75 on both seeds and the unexplained gold is 14.42 to 15.78.** That is the closest match in the books by a
wide margin, and the difference between them is about the size of the leak the harness has anyway. So the leading candidate
is that a private building's upkeep is charged to its owner and arrives in no purse the world-gold check counts.

**It is not established.** I have not followed the upkeep line to its credit, and until someone does, the honest statement
is that the leak is proportional to the private shop's trading and its upkeep is the leading candidate, not the answer. What
would settle it: read where `privateBooks.upkeep` is credited, and count that purse in the world check. If it lands in the
treasury, the check is wrong, not the model. If it lands nowhere, it is money absorbed, which is the one thing his law says
cannot happen, and it becomes a defect report rather than a harness caveat.

# A private employer that survives the run, and the gold it exports

First run of the new harness, `sandbox-tests/chain5-trading-kingdom-private.ts`, daily pay path, thirty-six months, six
certification seeds. This is a construction of mine, and every number below is the construction's behaviour, not the
model's.

## What changed, and nothing else

The shop now has a supplier: each month its owner buys his shelf back up to sixty of each food good at the game's own buy
price (`state.prices`), paid out of his own purse. No free goods, no magic restock, and a shop that cannot sell cannot
refill. The shop is also placed on empty land that touches the kingdom, so the placement sanitiser keeps it.

## What it gives

| seed | poverty settled | private shop built at the end | still employing | shop sales, 36 months | crown takings |
|---|---|---|---|---|---|
| 11 | 42.9% | yes | 2 | 505.25 | 2.40 |
| 42 | 21.4% | yes | 2 | 467.43 | 2.40 |
| 101 | 13.3% | yes | 2 | 498.07 | 158.55 |
| 4242 | 33.3% | yes | 2 | 408.78 | 2.40 |
| 7777 | 12.5% | yes | 1 | 530.50 | 40.20 |
| 20261209 | 60.0% | **no** | 0 | 368.15 | 365.14 |

**The shop survives the whole run on five seeds of six and still employs people on four.** Mean poverty is 30.6 per cent,
against 40.8 on the same seeds without a supplier, and the shop is a real business: four to five hundred gold of sales
over three years instead of a shelf that empties in two months.

The one seed that loses it, 20261209, is also the one whose crown still trades strongly (365 gold of takings against 2.40 on
the seeds where the private shop takes the trade). That is worth watching: where the private shop survives, the crown's
cafe sells almost nothing. Whether that is competition or the cafe failing for its own reason is not measured.

## The thing that stops this being quotable yet: gold leaves the kingdom

The supplier is outside the kingdom, so the owner's payments leave it. That is recorded, not absorbed: the harness reports
gold exported, and the check reads start = end + exported. It is about 610 gold over thirty-six months on the seed I
traced, which is large next to the kingdom's own treasury.

**And ten to eighteen gold per seed is still unexplained.** The same harness without a supplier leaves 0.57 to 1.63 gold
unaccounted over the same thirty-six months, so my supplier adds ten to seventeen gold of loss that nothing yet explains.
It could be copper rounding across many more transactions, or the shelf goods entering the world with no counterpart, or
something in how I charge the owner. **Until that is understood, no figure from this harness should be quoted as the
model's**, and I am not quoting one.

## What it unlocks, when the gold is clean

This is the first kingdom I have with a private employer that lasts the run, which is the thing every economy question
today was waiting on: the asset test and the record test are both parked until one exists, and the poverty share stops
being adults minus three over adults once somebody other than the crown hires. The next run is the gold leak, then the two
parked rules on this kingdom.
