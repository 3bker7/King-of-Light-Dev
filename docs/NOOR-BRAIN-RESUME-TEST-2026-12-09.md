# Correction: is a save-and-resume exact? Test, and two sweep runs that do not reproduce

## What was tested (seed 5, old side)
1. A 60-year run done straight and the same run split at year 25: output byte-identical.
2. Two fresh runs of the sweep runner (my own scratch copy, own state files), stopped at different points (A: stopped by the clock; B: stopped at years 300, 450, 523, 617): identical in every year both reached (to year 650).
3. Both against the money-runner log of seed 5 old: people count identical in every year checked (to year 663).
4. Both against the earlier sweep-runner log of seed 5 old (written Dec 7): people count differs from year 615 on. At year 577 the elite figure already differs in the third decimal (0.901 against 0.900) with the people count still equal.

## Reading
- Resume is exact in this test. That is a measured result for the stops tried, not a proof for every stop point.
- The Dec 7 sweep log of seed 5 old is the one that does not reproduce. Cause not found. The economy source has no commits since Dec 6, so a source change is not the explanation. Untested: that run was interrupted and resumed in an odd way, or its runner file was edited mid-run.
- Sweep-set seed 13 concession side departs from its money-runner twin at year 774. Not yet re-run by a third run, so it is not known which of the two is right.

## What this affects (correction, not a new result)
- The money-runner table (four seeds to year 1000) stands for seed 5.
- Sweep-set numbers for seed 5 old and seed 13 concession are unreliable until re-run.
- The seed-by-seed political read (flight falls on 6 of 7 seeds, voice rises on 5 of 7) used those sweep logs. Seeds 5 and 13 in it need re-checking before the 6-of-7 and 5-of-7 counts are relied on. That earlier doc is not edited here.

## To do
Re-run sweep seed 13 concession past year 774 and seed 5 both side in scratch; compare year by year; then re-read the political counts.

## Status of claims (added after the request to record it)
The Dec 7 sweep log of seed 5 old is the one that does not reproduce under two independent fresh runs, so it is treated as the faulty one. That is a reproduction finding; the cause of the fault is not known. Every claim that used the seed 5 old sweep log, or the seed 13 concession sweep log, is on hold until the re-runs finish: the political 6-of-7 flight and 5-of-7 voice counts, and the sweep-set money rows for those two arms.

## Result for seed 13 concession side (added)
A fresh scratch run of the sweep runner reached year 820. Its people count matches the money-runner log in every year to 820 and differs from the Dec 7 sweep log from year 774 on. So the sweep log of seed 13 concession is the one that does not reproduce, same as seed 5 old. Cause still unknown. The seed 5 both-side scratch re-run (at year ~507 of 1000) is unfinished, so the sweep set's seed 5 both-side row is still unchecked.

## Result for seed 5 concession side (added; this replaces an earlier, overstated version of this section)
Correction of my own earlier wording: I first wrote that three runs gave three histories and that resume was therefore broken on the concession side. Part of that was wrong. The money runner and the sweep runner are different programs and their concession sides are not the same (recorded on Dec 8), so a fresh sweep-runner run differing from the money log is expected and shows nothing about resume.

What the same-program tests show (seed 5, concession side, sweep runner, my scratch copies):
- Straight run to year 160 against a run stopped at 60, 105 and 112 (concessions fire at 101 and 109): identical, every line.
- From the year-998 state, 14 years straight against stops at 1003 and 1007: identical.
- Saved economy state loads and re-saves to the identical string.
- Hypothesis "resume restores a rate already carrying last year's concession, so it compounds": not supported in those windows.
- BUT two fresh runs of the same program to year 956 and 998, with different stop points, agree to year 695 and then differ: legitimacy 0.425 against 0.426 at year 696, and the people count differs from year 773. One of them was stopped at year 687, the other had no stop between 650 and 751. So resume (or something not saved) is not exact on the concession side at some stage. Cause not found. Short windows do not show it.
- The Dec 7 sweep logs for seed 5 old (splits from fresh runs at year 615), seed 5 concession (756) and seed 13 concession (774) are unreproduced; their cause is also open.

## What this does to numbers (correction)
No long run done in pieces can be trusted past the first stop until the cause is found, and the old-side tests (exact to year 663 only) do not cover later years. Held, with this reason: every year-1000 figure and every cross-runner comparison in the four-seed money table, the sweep-arms money table, and the political seed-by-seed counts (6 of 7 flight, 5 of 7 voice). Not claimed wrong; unconfirmed.

## Rule from here
A figure is kept only if it comes from an uninterrupted run, or comes with a same-program equality proof over its whole range.

## Next
Find the cause: keep the saved state from the stop at 687 and test whether re-running from it differs from the continuous run over 687 to 700. An uninterrupted 1000-year run does not fit in one 2-minute call here, so the stop-and-resume route must be proven or fixed.
