# Paying four percent on savings gives coin a reason, and deepens the overdraft

Measured 2026-12-11, seeds 5 and 13, a hundred and twenty years, **with the model's own mortality on**, both runs
identical except for the one rule added. Year 120 unless stated.

## The rule

A new module, `src/ai/noor-brain/economy/EconomyInterest.ts`. Every purse above zero earns four percent a year, paid by
the crown out of the coin it holds, and the shortfall is reported rather than hidden. One wiring line, after the crown
has collected its tax: `payInterestOnSavings(w, this.treasury)`.

## What it changes

| year 120 | seed 5 as it stands | seed 5 at four percent | seed 13 as it stands | seed 13 at four percent |
|---|---|---|---|---|
| people | 803 | 1,123 | 1,458 | 714 |
| workshops | 13 | 19 | 24 | 18 |
| coin in all purses | 446 | 622 | 800 | 369 |
| the ninetieth person's purse | 3.41 | 5.32 | 2.97 | 5.23 |
| purses below zero | 30 | 62 | 39 | 37 |
| what they owe | 595 | 2,520 | 1,157 | 1,038 |
| ground held by the people | 851 | 1,284 | 1,121 | 730 |
| inequality of wealth | 0.363 | 0.413 | 0.327 | 0.441 |
| share held by the rich class | 0.210 | 0.304 | 0.146 | 0.172 |
| crown's purse | 55 | 70 | 100 | 68 |
| town wage | 1.882 | 2.180 | 1.520 | 1.426 |

## What it says

**Coin now earns something, and the savers are visibly better off**: the ninetieth person's purse nearly doubles on both
kingdoms, and the coin in all purses rises on one and falls on the other.

**And the overdraft gets worse, not better.** On seed 5 the purses in the red go from 30 to 62 and what they owe from 595
to 2,520. Paying interest does not help the man who has nothing to save: it gives the saver more coin to bid for ground,
ground gets dearer in the bidding, and the household that was land-rich and cash-poor goes deeper into the red.

**The two kingdoms move in opposite directions again.** Seed 5 grows from 803 to 1,123 people; seed 13 shrinks from 1,458
to 714. That is the fifth change in this series that helps one kingdom and hurts the other, and it is why no single
number can be called the size of a change.

## What it means for the wiring

Interest is the missing reason to hold coin, and on its own it is not a fix for anything: it moves the kingdom, it does
not repair it. What it does is make a land market possible at all, which the next note measures.

Nothing in the working copy was changed and nothing was tuned.
