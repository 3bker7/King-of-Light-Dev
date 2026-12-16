# The purse as a choice: what the crown collects, what it spends, and what a cut costs

Four measurements, twelve seeds, sixty years, the pre-industrial band. Nothing here is tuned to make poverty look good; the
shares were set before the numbers came back.

## 1. What the crown collects, and from what

**2.56 gold a year**, median of twelve seeds, on a kingdom of about ninety people. By base:

| base | a year | share |
|---|---|---|
| the ground | 2.10 gold | 82% |
| the heads | 0.08 gold | 3% |
| the harvest in store | 0.00 gold | 0% |
| income above the line | 0.36 gold | 14% |

**The crown lives on the land tax and on nothing else.** The head tax and the store tax collect almost nothing at the
model's rate, because the households hold very little coin at the moment the tax is taken: `collectFromBases` never takes
more than the purse holds. The income tax collects a seventh of the total. And the purse still reaches 195 gold by year 60 -
not because the crown is rich, but because it collects three gold a year and spends none of it.

That is the fact that changes everything below: **relief as a share of the crown's revenue is relief in silver pieces, not in
gold.** Five per cent of 2.56 gold is 0.13 gold a year.

## 2. What the crown spends on

`economy/EconomyTreasuryChoice.ts` divides the purse between three claims, in order: **war first, works second, relief
last**, and relief only from what is left in the purse. A year the purse cannot cover the first two is a year relief is cut,
and it is reported as a cut rather than quietly paid at zero.

At this revenue a war claim of ten per cent is 0.26 gold a year, so in this economy the order of claims does not bind - which
is itself the finding: **the model's crown is not choosing between war and relief, because it has almost no revenue to
choose with.**

## 3. Relief as a share of revenue

| relief | poor, mean over sixty years | poor at year 60 | population | treasury at 60 | paid |
|---|---|---|---|---|---|
| none | 30.2% | 23.5% | 81 | 195 gold | 0 |
| 5% | 29.5% | 23.1% | 79 | 198 gold | 7 silver |
| 10% | 29.5% | 19.2% | 82 | 192 gold | 14 silver |
| 20% | 30.2% | 20.0% | 82 | 184 gold | 30 silver |
| 50% | 31.3% | 16.7% | 93 | 135 gold | 61 silver |

**The average year barely moves and the last year moves a lot.** A relief of half the revenue - 61 silver across sixty
years - takes the year-60 reading from 23.5 to 16.7 per cent and leaves the sixty-year mean where it was. A share of the
revenue this small buys a better ending, not a better century, and the honest reading is that **relief at any share the crown
can afford from its revenue is too small to change the average.**

## 4. The cut, and the trap

The crown's own rule (which spends from the purse, not from a share of revenue), stopped at year 30:

| | poor at 30 | poor at 32 | poor at 34 | mean | population | treasury at 60 |
|---|---|---|---|---|---|---|
| no relief at all | 35.3% | 38.1% | 28.6% | 30.2% | 81 | 195 gold |
| relief kept on | 22.2% | 16.7% | 17.6% | 19.7% | 91 | 11 gold |
| **relief cut at year 30** | 22.2% | **26.1%** | 23.5% | 22.5% | 82 | **155 gold** |

**Two years after the cut, poverty has given back four points of the thirteen it had gained** (22.2 to 26.1), against
16.7 per cent if the relief had kept going. And the purse is back to 155 gold by year 60: **the cut was a choice, not a
necessity.** That is the trap the owner named - relief that arrives and is then withdrawn is not relief, it is a loan the
household cannot repay - and it is now measured rather than argued.

The same cut applied to a relief of *half the revenue* costs nothing measurable two years later (31.6 against 31.6), because
at that size the relief was never doing the work. **The trap only bites at the scale where relief actually keeps the purse
empty.**

## What this means for the next step

The crown's problem is not that it spends badly. It is that **it collects 2.56 gold a year and its only working base is the
ground.** Any relief worth the name has to come from a revenue that is larger than that, or from the crown's savings, and
the savings are a one-off: they last thirty years and then the choice becomes real.

## Files

- `economy/EconomyTreasuryChoice.ts` - the revenue reading, the order of claims, and the pro-rata payment.
- `tests/noor-brain-treasury-choice-test.ts` - ten checks, the share table, and the cut.
