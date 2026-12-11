# An empty household is counted poor and can never be paid

Read from the model's own arithmetic on 2026-12-12, and confirmed in the runs: the poverty test divides a household's
income by its basket, with a floor of one thousandth of a coin to avoid dividing by zero, so a household with nobody in
it has an income of zero against a basket of a thousandth of a coin and is counted poor.

## The two halves of the fault

- **It is counted.** A household with no adult-equivalents has a basket of zero, and the test's floor turns that zero into
  a thousandth of a coin, which zero income is below. So it joins the poor list.
- **It can never be paid.** The relief's amount is proportional to adult-equivalents, so the same household's want is
  zero and it receives nothing, every year, for ever.

## What it is worth

**At year a hundred and twenty in seed five, nine of the twenty-four households counted poor are these empty ones**, so
the reported poverty rate is about six points higher than the kingdom's real one.

**And they are the reason the model's poverty rate never falls to zero however much the crown holds**: a rate that
includes households which cannot be paid has a floor of its own making.

## What it means for the wiring

The game's allowance measures a household's basket and pays the difference; a household with nobody in it has no basket
and no claim. **The model's test needs the same floor on the other side**: a household with no adult-equivalents should be
outside the poor count, not inside it.

That is one line in the statistic and it changes every poverty number this series has quoted by up to six points.

Nothing in the working copy was changed and nothing was tuned.
