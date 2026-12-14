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
