# One tax cannot tell two kingdoms apart by what a bad harvest does to them

The fifth of the six ranked candidates from the outside pass, turned into a measured improvement. Every figure below is
measured in the repo: five seeds, forty years each, the live model with the measured relief fix in place.

## Which gate this moves

The candidate's own gate, written before this ran and copied here unchanged:

> **G1.** Three structures raising the same revenue at year forty must, after a bad harvest, spread by more than five
> percent of that revenue between the highest and the lowest. If they do not, the structure does not matter and this
> module is adding nothing.
> **G2.** The kingdom as it is, with one instrument, cannot pass G1: its spread is zero by construction. Recorded as a
> fact, not a gate.
> **G3.** After the shock the grain-heavy structure's balance must go below the land structure's, both carrying the same
> bills. If the bills do not bite differently, the module is not reading a real fiscal year.

**Result: G1 passes on 5 of 5 seeds, G3 passes on 5 of 5, and G2 is the before-state: the kingdom as it is has no way to
be tested at all.** What that does and does not prove is in the honest limits below.

## Before: the kingdom's revenue structure has one instrument in it

The tax is a rate on household income above a threshold, capped by the coin the household holds. So the revenue
structure is one number, and two kingdoms raising the same revenue cannot differ in how they raise it. Measured take at
year forty, five seeds: **0.31, 0.60, 1.54, 3.21 and 4.26 coin.** One instrument, one base, one answer to every shock.

## After: the instruments, each on its own base

`src/ai/noor-brain/economy/EconomyPublicFinance.ts`, a new module: a trade duty on the coin that changed hands, a land
tax on the value of the ground, a household tax per household, an urban levy per town household, an obligation in grain
on the harvest valued at this year's food price, and the existing income tax kept so a structure can be compared with
the kingdom as it is. Every rate is the caller's. `calibrate` scales a structure to raise a chosen total, which is how
the comparison below is fair.

The bases are read from a real run at year forty, seed by seed: market turnover from the gold ledger, the ground at the
year's price, the harvest at the year's food price, households, town households, and income above the line. Then each
structure is scaled to raise exactly the tax the kingdom actually raised that year, and three shocks are applied with
the rates left where the base year set them.

## The measured year, medians over five seeds

Revenue change against the base year, and the balance left after the crown's bills (wages 30% of the take, relief 20%,
debt service 5%, administration 10%; the crisis adds relief).

| structure | bad harvest | trade disruption | crisis |
|---|---|---|---|
| income only, the kingdom as it is | **-15%**, balance 0.31 | 0%, balance 0.54 | **-20%**, balance -0.08 |
| land only | **0%**, balance 0.54 | 0%, balance 0.54 | **0%**, balance 0.23 |
| trade only | -15%, balance 0.31 | **-45%**, balance -0.15 | **-45%**, balance -0.46 |
| grain only | **-30%**, balance 0.08 | 0%, balance 0.54 | **-30%**, balance -0.23 |
| land, head and town together | **0%**, balance 0.54 | 0%, balance 0.54 | **0%**, balance 0.23 |

The same revenue in a good year, five different kingdoms in a bad one: one loses nothing, one loses a sixth, one loses
three tenths, and one loses nearly half. The grain kingdom runs a surplus of 0.08 after a bad harvest where the land
kingdom runs 0.54, and goes to -0.23 in a crisis where the land kingdom holds at 0.23. **The structure, not the size of
the tax, decides which of those a kingdom is.**

## A measurement correction, kept

The first run reported the gate failing on two seeds. It was my reading, not the model: the farm arrays are not the same
length as the household list, and I summed the harvest past their end, which gave `NaN` and made the whole structure
table unusable on those seeds. Reading the harvest only where a farm reading exists fixed it, and the table above is the
corrected run. The gate lines were not changed.

## What is honest about it

- **G1 passes largely by construction, and that is the weakest part of this pass.** A grain obligation is a share of the
  harvest, so a harvest thirty percent short is a revenue thirty percent short: the spread is arithmetic, not a finding.
  What the pass does establish is narrower and still real: **the kingdom as it is cannot express the difference at all**,
  and with the instruments in place the difference is measurable, seed by seed, on the model's own numbers.
- **The module is not wired.** New files only: the module and its test. The instruments are computed from measured bases
  and never move a coin in the model.
- **The shocks are the caller's percentages, not measured shocks.** The model has its own bad-harvest mechanism; this
  pass did not drive the instruments through it, because wiring them is the change it is not allowed to make.
- **The bills are the caller's shares of the take.** A real crown's wage bill and administration are not 30% and 10% of
  anything; those numbers exist so the balance column can be compared, and they are choices.
- **Every structure was scaled to the same revenue, so no rate here is a recommendation.** A land tax at 0.06% of the
  ground's value and a duty at 7.7% of turnover are arithmetic, not policy.
- **The land tax is steady and also useless in a crisis**: it raises the same coin in a famine as in a good year, which
  is exactly why a crown that lives on it cannot borrow against a bad one and cannot ease one either.

`tests/noor-brain-public-finance-test.ts`: thirty checks, all passing, including that each instrument falls on its own
base and no other, that a shock to one base leaves the others alone, that three structures calibrated to the same
revenue respond differently to the same shock, that the bills do not fall when revenue does, and that a kingdom with no
base raises nothing rather than `NaN`.

Nothing in the working copy was changed and nothing was tuned.
