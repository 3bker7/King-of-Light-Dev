# The model can say who moved, and still cannot say whose child moved

The sixth and last of the ranked candidates from the outside pass, turned into a measured improvement. Every figure
below is measured in the repo: five seeds, forty years each, the live model with the measured relief fix in place.

## Which gate this moves

The candidate's own test, written as gate lines before this ran and copied here unchanged:

> **G1.** At least twenty percent of the households present at both year thirty and year forty must be in a different
> class at forty than at thirty. Below that, the kingdom's classes are a coat of paint over a frozen structure.
> **G2.** Wealth fifth persistence over those ten years must be at most sixty percent: above it, the ordering of wealth
> is handed on rather than made.
> **G3.** The candidate's own question, how many children end up in a different class from their parents, cannot be
> asked of this model at all, because no track carries a parent link. Recorded as a fact, not a gate.

**Result: G1 passes on 5 of 5 seeds and G2 on 5 of 5. G3 is the finding.**

## Before: there is no family line in the model

Nothing links a child to a parent. A child is a member of the household it lives in, and when it leaves, it leaves the
record. The household id is the only thread, and it is short: of the 61 to 75 households tracked over forty years,
**only 13 to 17 were still the same household at year thirty and year forty**. A forty-year reading of household
identity has two pairs in one seed, one in another and none in three.

So the kingdom can be asked "how many households changed class in ten years", and it cannot be asked "how many children
ended up somewhere other than where they were born", because it does not know whose child anyone is.

## The measured mobility that does exist

Households present at both year thirty and year forty:

| seed | pairs | changed class | up | down | stayed in their wealth fifth |
|---|---|---|---|---|---|
| 5 | 13 | 69.2% | 8 | 1 | 15.4% |
| 13 | 15 | 20.0% | 3 | 0 | 33.3% |
| 17 | 17 | 41.2% | 3 | 4 | 41.2% |
| 23 | 13 | 53.8% | 6 | 1 | 38.5% |
| 29 | 15 | 40.0% | 6 | 0 | 26.7% |

Movement is real and it is mostly upward: in four of the five seeds more households rose than fell, and the share
staying in their own wealth fifth runs from 15% to 41%. The class that empties is the poor one: in every seed, of the
one to three households that were poor at year thirty, none was poor at forty. **In this model poverty is a state a
household leaves, by the class reading, within ten years; the earlier reading of the same model says it is mostly a
standing state at the household level.** Both are true of different households: the poor households of year thirty are
not the poor households of year forty.

## After: the reading

`src/ai/noor-brain/economy/EconomyClassMobility.ts`, a new module. It takes tracks (a household followed across years,
with its class and wealth each year, and a parent link when the caller has one) and answers: the transition matrix
between two years, the shares that stayed, rose and fell, the share still in their own wealth fifth, and, where parent
links exist, the share of children in a different class from the parent they came out of. The model supplies no such
links today; the reading is here so the day one exists the question is answerable without new arithmetic.

## What is honest about it

- **It is not wired.** New files only: the module and its test.
- **The pair population is small and selected.** Thirteen to seventeen households out of sixty-one to seventy-five, and
  they are the ones whose id survived ten years, which is not a random sample of the kingdom: a household that splits,
  merges or dies leaves no pair. The mobility shares are shares of survivors, not of the kingdom.
- **"Class" here is a yearly income reading, not a station.** A household can change class twice in two years; the
  matrix counts where it was at each end of a window, which is what the model's own class reading supports.
- **Both gates pass by a wide margin, and that makes them weak gates.** A young kingdom with households forming and
  dissolving produces movement for reasons that have nothing to do with a ladder: a household of one old man and a
  household of six adults are in different classes by arithmetic. The gates say movement exists; they do not say it is
  earned.
- **The candidate's own subject, apprenticeship and schooling opening a trade, is untouched here.** The model has no
  apprenticeship at all, and this pass measures the movement that exists rather than adding a way to move. That is the
  remaining work in this candidate, and it needs a change to the model, not a new reading.

`tests/noor-brain-class-mobility-test.ts`: twenty-four checks, all passing, including that a household not seen at both
ends is not a pair, that a frozen kingdom keeps everybody in their fifth, that a parent link to nobody on the list is
not counted, and that a reading with no parent links is empty rather than guessed.

Nothing in the working copy was changed and nothing was tuned.
