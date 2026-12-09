# Cause of the resume discrepancy: the age count reads dead slots

Measured on seed 5, concession side, sweep runner, scratch copies only. No game file touched.

## How it was found
1. Two runs of the same program that agree to year 695 and differ at 696 (legit 0.425 against 0.426). Snapshots every 10 years from year 640 let me reload at 640 (continuous through 680) and at 680 (a reload). Reload at 680 reproduces the difference at 696; reload at 640 does not. So the reload at 680 is the cause, deterministically.
2. First year after the reload (681): the saved economy state, the political state, the household sums, tax rate, favouritism, price and treasury are identical. The standing (legitimacy) already differs in the fourth decimal.
3. The one input that differs: the people's age array. Its first n slots (n = 151,637 living) are identical. Beyond n, the continuous run holds 12,868 leftover ages of people who have died (164,505 slots with an age above zero in all, against 151,637 living). The reloaded run holds 1,819 (153,456 in all). The saved state does not carry the leftovers, so a reload drops most of them.
4. The age count used for "how many of today's people were alive when an event happened" counts every slot with an age above zero, not just the first n living slots. So it counts the dead, and the number it counts depends on how many leftovers happen to survive. A resume changes that number a little; the standing then differs by about 0.001; later years amplify it (people count differs from year 773 in that pair).

## What it means
- This is a real flaw in the measurement of memory of events, separate from resume: even a continuous run counts the dead as if alive. The effect on a continuous run is a slight lean toward more people who "remember" old events than there are living people.
- Resume exactness fails on any run that crosses a reload where leftovers differ. That explains the three Dec 7 sweep logs that do not reproduce (seed 5 old, seed 5 concession, seed 13 concession) as well as the fresh-run pairs.
- Both the continuous and the reloaded figures are therefore affected; neither is "the true one". The fix is to count only the living slots.

## Fix (proposed, not applied)
The count lives in an existing game file, which I may not edit. A patch in my own space will change the age count to read only the first n slots, with before and after numbers. Then I re-run with that fix on both sides and check a reload no longer changes anything.

## Status of held figures
Still held until re-run with the fix: every year-1000 figure and cross-runner comparison that came from a run with reloads (four-seed money table, sweep-arms money table, political 6-of-7 and 5-of-7 counts). The earlier hypothesis (rate compounding on reload) is not supported.
