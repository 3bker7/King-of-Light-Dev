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
