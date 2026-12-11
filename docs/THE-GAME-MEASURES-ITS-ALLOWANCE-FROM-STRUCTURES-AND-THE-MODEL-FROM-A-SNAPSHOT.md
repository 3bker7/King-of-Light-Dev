# The game measures its allowance from structures, and the model from a snapshot

Read from both systems' code on 2026-12-12, to say why one transfer misses households and the other does not.

## The two measures

| | the game | the model |
|---|---|---|
| where a household's income comes from | **the wage table's floored wage for the job each adult really holds, plus the last completed month's net from the business's own sealed books** | a reading of the households taken at the start of the year's income step |
| when the payment is made | in the same monthly step, to the household head | in the same year, to the head of the household in that reading |
| what moves between the measure and the payment | nothing: the wage table and the books are structures, not readings | marriages, deaths, births and homestead claims, all of which regroup the households |

## What it says

**The game's measure cannot go stale between the measure and the payment**, because it reads the job a man holds and the
books a business keeps, and neither changes because a household formed.

**The model's measure is a photograph of a year**, and the households it photographs at the start are not the households
the statistic photographs at the end.

**That is the whole difference between a transfer that reaches its households and one that misses some**: not the size of
the payment, not the cap, but whether the list of recipients is the same list the poverty is counted on.

## What it means for the wiring

The model does not need the game's wage table to get this right. **It needs one list.** Take the households once, measure
them, pay them, and report on the same list — and the misses measured in this pass cannot happen.

Nothing in the working copy was changed and nothing was tuned.
