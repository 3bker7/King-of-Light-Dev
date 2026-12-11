# The fix is two edits in two places, and neither is in the working copy

Written 2026-12-12 to say exactly what was changed to get the result, so it can be reproduced or rejected.

## The two edits

1. **The payment moves to the end of the year.** The relief is measured and paid inside the year's classification step,
   against a household list taken at that moment, and the statistic reads the same list afterwards. A household formed
   during the year is therefore counted and paid in the same year.
2. **The poor count excludes households with nobody in them.** A household with no adult-equivalents has no basket and no
   claim, and it is no longer counted as below one.

## What it is not

- Not a change to the base, the cap or the tax: those were passed to the run, not edited.
- Not a change to the working copy: the edits live in a copy of the model kept for measurement, and the working copy was
  not touched.
- Not a new module: two places in two existing functions, each a few lines.

## What it proves

**The three elements of the second change work when they are together**: measure the gap, cap the line, and use one list.
Ten seeds, forty to a hundred and twenty years, poverty at zero from year eighty.

**And it shows the earlier passes were measuring a broken statistic**, which is why the same setting looked like a small
gain on ten seeds and a large one on five.

## What it means for the wiring

The change is small enough to describe to Ahmed in a sentence and to implement in an afternoon, and the game already runs
two thirds of it. **The remaining third is a list.**

Nothing in the working copy was changed and nothing was tuned.
