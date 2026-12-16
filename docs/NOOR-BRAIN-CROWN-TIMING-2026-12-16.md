# The crown's timing: harvest in kind, the head tax after the sale, and a surplus that is spent

Three changes were asked for, and they were built and measured. **The timing is not the reason the crown collects nothing.
The rate and the base are.** That is the finding, and it is the opposite of what the timing hypothesis expected.

## What was built

`economy/EconomyCrownTiming.ts`:

1. **The harvest taken in kind**, at the harvest, at the crown's rate and its store share, into a granary; the granary sells
   what it needs at the year's price and keeps the rest.
2. **The head tax asked for after the sale**, when the coin exists, at the same rate and the same head share.
3. **A surplus that is spent.** Above three years of revenue, the rest goes out as wages on the crown's works, paid to the
   households under the line - the men who would dig the canal. Below the reserve, nothing is spent.

Nothing creates coin: the granary is food, the sale moves coin from buyers to the crown, the works move coin from the crown
to households.

## The four numbers, at three rates

Sixty years, twelve seeds, the pre-industrial band. The rate is the ruler's own lever, so it was measured at the model's
six per cent and at two rates a state might actually charge.

| rate | how | revenue a year | the ground | harvest in kind | heads | poor, mean | poor at 60 | population | treasury | works wages |
|---|---|---|---|---|---|---|---|---|---|---|
| 6% | as it is | 2.58 gold | 84% | 0% | 3% | 29.9% | 20.7% | 96 | 103 | 0 |
| 6% | in kind | 2.65 | 83% | 3% | 3% | 29.7% | 24.3% | 82 | 100 | 0 |
| 6% | in kind + surplus spent | 2.74 | 79% | 3% | 3% | **26.1%** | 26.3% | 74 | 41 | 1.35 |
| 20% | as it is | 7.42 | 92% | 0% | 4% | 40.1% | 24.1% | 89 | 321 | 0 |
| 20% | in kind | 7.81 | 87% | 3% | 4% | 42.4% | 24.1% | 89 | 319 | 0 |
| 20% | in kind + surplus spent | 7.57 | 88% | 3% | 4% | **37.5%** | 27.8% | 84 | 250 | 2.38 |
| 35% | as it is | 12.65 | 91% | 0% | 4% | 57.4% | 44.4% | 121 | 611 | 0 |
| 35% | in kind | 12.98 | 88% | 4% | 4% | 58.8% | 44.4% | 115 | 602 | 0 |
| 35% | in kind + surplus spent | 12.68 | 87% | 4% | 4% | **57.6%** | 48.1% | 119 | 401 | 3.54 |

## What this says

1. **Collecting the harvest in kind raises three to four per cent of the revenue, at every rate.** It is not a timing
   problem. The store share is five per cent of the harvest and the rate is applied on top of it, so at the model's six per
   cent the crown asks for three tenths of one per cent of a crop; at thirty-five per cent it asks for one and three
   quarters. **The share is the binding number, not the moment.**
2. **The ground is eighty-four to ninety-two per cent of the crown's revenue at every rate measured**, and that does not
   move when the harvest is taken in kind or the head tax is asked later. The land is simply the largest base in this
   economy by an order of magnitude, and it is the one base that is paid in coin the household already holds.
3. **The rate is the same lever as poverty.** Raising it from six to twenty per cent doubles and a half the revenue (2.58 to
   7.42 gold) and takes the average poverty from 29.9 to 40.1 per cent; at thirty-five per cent the revenue is 12.65 and the
   average poverty is 57.4 per cent. **A crown cannot tax its way to a treasury without taxing its people into the line.**
4. **Spending the surplus helps, and only at the rate where there is something to spend.** At twenty per cent, the works
   wages of 2.38 gold a year take the average poverty from 40.1 to 37.5 per cent and the treasury from 321 to 250 gold. At
   thirty-five per cent the same rule changes nothing (57.4 against 57.6) - the crown is rich, the households are already
   under the line, and paying them wages does not change the income the poverty line is read from.
5. **A crown sitting on its surplus is not the problem the treasury has.** At six per cent the purse reaches 103 gold by year
   60 and the works rule spends 1.35 gold a year of it; the surplus is real and it is small, because the revenue is small.

## What is still open

- **The cut.** With relief at the size these rules pay (a few dozen silver a year) a cut at year 30 shows no measurable
  effect two years later: the sums are too small to see. The trap measured yesterday - poverty giving back four points two
  years after the cut - belongs to the crown's **own** relief rule, the one that spends from the purse rather than from a
  share of revenue, and it is still the only relief in the model that is large enough to matter.
- **The granary is empty at the end of every run**, because the sale rule sells everything the year it is collected. A
  granary that is kept for the bad year is the next thing to measure, and it is the reason a pre-industrial state had one.

## Files

- `economy/EconomyCrownTiming.ts` - in-kind harvest, head tax after the sale, the surplus rule.
- `tests/noor-brain-crown-timing-test.ts` - nine checks and the three-rate table.
