# Six ways I fooled myself today, and the rule against each

Every one of these produced a number I reported and then had to correct. They are written down here because the same
mistakes will be made again by whoever measures this model next, and a rule with a scar behind it is worth more than a
rule.

| the mistake | what it looked like | the rule |
|---|---|---|
| 1. Recomputing the model's rule instead of reading its settings | I computed tax as eighteen percent above one basket and got 4.03 coin; the model's threshold is two baskets and the real figure was 0.92 | **Read the setting before you recompute the rule.** If you are multiplying by a number, that number came from somewhere: quote where. |
| 2. Mixing a copy of the model with a newer module outside it | A concession measured as having no effect at all, because the module wrote a field the copy never read | **One source tree per experiment.** The model and every module it calls must come from the same place, or the result is about the mismatch, not the model. |
| 3. A counter outside the loop | Forty years of tax reported as one year's tax | **Reset every per-year counter inside the loop**, and if a figure is meant to be a year's, print the year beside it. |
| 4. Indexing past the end of an array | A harvest summed as `NaN` on two seeds, which made a gate look failed | **Read the array length against the roster before indexing.** `NaN` from `undefined` is silent; a length check is not. |
| 5. Counting a flag that was never stored | "The cap bound in 0 of 400 years" because the measurement copy stored `{total, cap}` and the counter read `capped` | **A zero everywhere means check the field exists.** Print one sample of the structure you are reading before counting over it. |
| 6. Trusting a surprising magnitude | "Ten times the tax for the same wealth" in a single year, which was a forty-year total | **When a number surprises you, measure the same fact a second way** before reporting it: here, a spy on the payment and a read of the rule, compared. |

## The shape that catches most of them

For anything that touches money or a household, do it in this order: read the setting; run the model from one tree;
snapshot what you need at the moment of the step, not at the end of the year; compare your reconstruction against what
the model actually did; and if the two disagree, the model is right and your reconstruction is the thing to fix.

## What it cost today

Four reported figures corrected, three of them the same mistake in different clothes (recomputing instead of reading),
and two of those corrections landed in messages to the person who is deciding what to do with this model. The repo keeps
all four visible at the head of their notes. The cost of the rule is one extra read per measurement; the cost of not
having it was a morning of corrections.
