# The ruler's rate now reaches the bases that exist

The certification gate failed because a 45% wage tax collected nothing while a 15% one collected 60 coin: the tax reached
private wages, and the private economy that pays those wages is the thing the punitive rate prevents. No ruler's revenue
falls to zero because the rate went up. A higher rate moves to whatever else can be taxed.

## What was wired

`EconomyRulerTaxBases.ts` (new) gives the ruler's rate three more places to land inside the Noor Brain's own tax step, all
beside the income tax that was already there:

- **the ground**: a share of the value of the land a household holds;
- **the heads**: a charge per adult, in fractions of an essentials basket;
- **the harvest**: a share of what the household's harvest is worth this year.

`KingdomEconomy.ts` calls it after the income tax, pays each household's share through the one door, and adds the take to
the treasury. **This is the only existing file touched, and it is a Noor Brain module in my own write space.** No game
tree file was edited, read-only or otherwise.

## The decisions logged for Muse

1. **The ruler's rate is the rate on every base.** A 45% rate is 45% on each; nothing renormalises it to a budget. That is
   what makes a punitive rate collect rather than evaporate.
2. **Each base carries its own weight**: a tenth of the rate on the ground, a twentieth per adult, a twentieth on the
   harvest. A land tax at the full rate would take the ground and a head charge at the full rate would take a family's
   whole basket. **These three weights are design choices, not measurements**, and they are the numbers a ruler would
   argue about.
3. **Nobody pays more than the coin in the purse.** What a household cannot pay is reported as unpaid, never netted
   against its land or its grain.
4. The income tax is untouched; this is added beside it.

## Before and after, five seeds, forty years, medians

| | rate 15% | rate 45% |
|---|---|---|
| before: tax over forty years | 76.6 | 219.4 |
| before: poverty | 11.8% | 13.6% |
| **after: tax over forty years** | **245.7** | **640.3** |
| **after: poverty** | **18.2%** | **85.7%** |
| after: population | 103 | 117 |

Two things to read in that table. **The ruler's rate now reaches the bases that exist**, so a higher rate collects nearly
three times what it collected before, and the light rate collects three times more than it did. And **a punitive rate on
real bases is ruinous**: at 45% poverty reaches 85.7% of households, because a rate that lands on the ground a family
lives off and the harvest it eats is not a tax on a surplus.

## What this does and does not settle

- **It settles the defect that revenue can fall to zero as the rate rises.** In the Noor Brain, a higher rate now collects
  more on every seed.
- **It does not settle the certification gate**, which runs the game tree. The game tree still withholds the wage tax from
  private wages only, and the fix there is a change to the monthly processor and the labour office, which are game files
  and out of bounds. That remains a patch to report, not a change to make.
- **The weights are mine.** A tenth, a twentieth and a twentieth are defensible and they are not measured; the 45% row
  shows what happens when they meet a punitive rate, which is the argument for a lower one, not for different weights.

## What is honest about it

- **Five seeds, forty years, no ruler.** The rate is set from outside and held.
- **Poverty here is the single headline**, income below one basket per adult-equivalent, empty households excluded, and it
  now includes the coin the new bases took.
- **The 15% divergence threshold was not touched**, and nothing here is called a pass: this is a measurement of a wiring,
  not a gate result.
