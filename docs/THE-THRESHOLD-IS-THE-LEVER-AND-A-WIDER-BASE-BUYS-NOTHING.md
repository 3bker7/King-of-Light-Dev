# The threshold is the lever, and a wider base buys nothing

The kingdom's tax is eighteen percent of income above a threshold counted in essentials baskets, capped by the coin the
household holds. This is what each threshold does, measured on the current model from one tree, five seeds, medians.

## Revenue alone, relief off

| threshold | rate | tax over forty years | years with any tax | paying households in a taxing year | the largest payer's share | poverty at year forty |
|---|---|---|---|---|---|---|
| 1 basket | 10% | 52.0 | 40 of 40 | 16.1 | 27% | 11.8% |
| 1 basket | 18% | 87.3 | 40 of 40 | 16.1 | 25% | 17.4% |
| 1 basket | 30% | 151.2 | 40 of 40 | 16.7 | 26% | 24.0% |
| 2 baskets | 10% | 6.9 | 29 of 40 | 18.7 | 82% | 11.8% |
| 2 baskets | 18% | 12.1 | 29 of 40 | 18.7 | 82% | 11.8% |
| 2 baskets | 30% | 19.1 | 29 of 40 | 18.7 | 82% | 13.0% |
| 3 baskets | 10% | 2.8 | 14 of 40 | 17.2 | 87% | 11.8% |
| 3 baskets | 18% | 4.8 | 14 of 40 | 17.2 | 89% | 13.0% |
| 3 baskets | 30% | 7.6 | 14 of 40 | 17.2 | 89% | 11.8% |

**The rate multiplies, the threshold decides.** Going from one basket to two cuts forty years of revenue by eighty-six
percent at the same rate, and it turns a broad tax into a tax on one household: the largest payer's share of a taxing
year goes from a quarter to four fifths. At three baskets the crown collects in fourteen years of forty.

And the poverty column is the same number at every rate when the base is narrow, while a wide base at a high rate is the
only row that raises it: one basket at thirty percent leaves 24.0% of households below the line against 11.8% at ten
percent. **A narrow base is not a gentler tax; it is a tax that mostly does not happen.**

## With the relief line on, a wider base buys nothing

| year | threshold | tax collected | relief paid | poverty |
|---|---|---|---|---|
| 40 | 1 basket | 99.7 | 97.5 | **4.8%** |
| 40 | 2 baskets | 38.0 | 47.7 | **4.2%** |
| 40 | 3 baskets | 22.6 | 39.6 | **7.7%** |
| 80 | 1 basket | 682.1 | 710.8 | 6.8% |
| 80 | 2 baskets | 410.5 | 397.6 | 6.7% |
| 80 | 3 baskets | 171.7 | 235.5 | 6.6% |

The wide base collects nearly three times as much at year forty and pays **twice** the relief, and the poverty it buys is
4.8% against 4.2%: no better, slightly worse. By year eighty all three thresholds land within a tenth of a point of each
other. **The relief line does the work and the tax base only decides how much the crown has to spend on it.** Population
is the number that does move: 77 at one basket, 99 at two, 101 at three.

## What is honest about it

- **Five seeds, one model, no ruler.** No king is making decisions in these runs; the thresholds are set from outside and
  held for the whole period.
- **Every figure is the model's own payment**, read from the payments it made, with the settings read from the config
  first (threshold 2 is the default, which is why the middle row is the model as it stands).
- **Poverty here is the single headline** (income below one basket per adult-equivalent, empty households excluded), not
  the six-category reading. The two would disagree about the composition and not about the level.
- **This is not an argument for a particular threshold.** A wide base at thirty percent raises poverty to 24.0% in the
  revenue-alone table and a narrow base leaves the crown without money to relieve anybody. What the tables show is which
  number does what, which is what a ruler needs in order to choose.
- **Relief off and relief on are different worlds**, which is why both tables are here: the first is the fisc, the second
  is the kingdom.

Nothing in the working copy was changed and nothing was tuned.

## Why the wide base leaves a smaller kingdom

Population at year forty, and where it came from, medians over five seeds, relief on:

| threshold | population | births | deaths | migrated out | settlers in | poverty |
|---|---|---|---|---|---|---|
| 1 basket | 77 | 76 | 48 | 0 | 44 | 4.8% |
| 2 baskets | 99 | 86 | 40 | 0 | 44 | 4.2% |
| 3 baskets | 101 | 91 | 43 | 0 | 43 | 7.7% |

Nobody leaves and the same number of settlers arrive, so the difference is made inside the kingdom: **ten fewer births
and eight more deaths over forty years** at the wide threshold. A tax that takes a fifth of every household's surplus
leaves less for the next generation and less for a bad year, and the loss shows up as people who were never born and
people who died, not as people who left.
