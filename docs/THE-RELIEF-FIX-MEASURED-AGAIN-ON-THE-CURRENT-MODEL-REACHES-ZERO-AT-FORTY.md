# The relief fix measured again on the current model reaches zero at forty

The poverty fix was first measured on a copy of the model taken before the concession was wired into the tax. That copy
had gone stale, and it produced a claim that a concession has no handle on a default kingdom, which was wrong (the
correction is at the head of `A-CONCESSION-LEAVES-NO-MARK-UNTIL-THE-AUTHORITY-SETS-A-RATE.md`). So the fix was measured
again, from a fresh copy of the current source, with the same two edits and nothing else changed.

## The three lines, ten seeds, medians

| year | no relief line | the model's own line | the measured line |
|---|---|---|---|
| 40 | 19.2% | 10.0% | **0.0%** |
| 80 | 15.7% | 5.8% | **0.0%** |
| 120 | 8.3% | 7.4% | **0.0%** |

Per seed with the measured line, at year forty: 0.0, 0.0, 0.0, 0.0, 18.5, 0.0, 0.0, 0.0, 0.0, 0.0. Nine of ten seeds are
at zero, and seed 29 is the one that is not. At year eighty, one seed sits at 1.8%; at year a hundred and twenty, one
sits at 0.4%. The crown's purse at the median: 42.6 coin at year forty, 552.6 at eighty, 2,909.7 at a hundred and twenty,
with a population of 118, 410 and 1,336.

## What this changes, and what it does not

**It changes the earlier number.** The fix was reported as taking poverty from 18.5% to 16.7% at year forty. On the
current model it takes it to zero on nine seeds of ten. The earlier figure came from the stale copy and a different seed
set, so it is superseded rather than compared: the honest statement is that the fix's effect on the current model is
larger than the earlier reading said, and the earlier reading should not be quoted.

**It does not change the fix.** The two edits are the same two edits, made in a throwaway copy; the working copy is
untouched, and the module is still not wired.

## What is honest about it

- **The seed set is named and it is the one measured here**: 5, 13, 17, 23, 29, 31, 37, 41, 43, 47. Ten seeds is a small
  sample; the median hides that one seed in ten keeps a fifth of its households below the line at year forty.
- **The poverty line used here is the model's own**: a household with at least one adult-equivalent whose income is
  below its adult-equivalents times the basket. Empty households are excluded, which is one of the fix's three faults.
- **A zero at the median is not a zero everywhere.** Seed 29 at 18.5% in year forty is a kingdom where the line did not
  reach everybody, and the reason is not diagnosed here: it may be the cap, the purse at the time, or households formed
  after the payment in the same year.
- **The old line's 10.0% at year forty is the model as it stands**, with relief enabled and the original formula. That is
  the number the fix is against, and it is the number a player would see today.

Nothing in the working copy was changed and nothing was tuned.
