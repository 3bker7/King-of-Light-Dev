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

## Result for seed 5 concession side (added), and a bigger problem
Three runs of the same arm (seed 5, concession side), same code, different stop and resume points:
- Dec 7 sweep log: year-1000 people 101,991.
- Money-runner log: year-1000 people 116,245. It splits from the sweep log at year 756.
- Fresh scratch run (D, stopped by the clock about seven times): at year 998 people 190,872. It splits from the sweep log at 756 and from the money log at 803.

Three different histories. So on the concession side a save and resume is NOT exact, or the run depends on something that is not saved. The old-side tests (seed 5, to year 663) were exact; that stays as measured, but it does not cover the concession side. Candidate, not tested: the concession changes the crown's tax rate inside the year from the rate in force, and a resumed run restores a rate that already carries last year's concession, so the next year's concession compounds. I have not checked this against the code or run it.

## What this does to numbers (correction)
Any concession-side number that came from a run with a resume in it is unreliable past the first resume that mattered. That includes the money-runner concession rows for seeds 5 and 13, 17 and 777 at the stated years, which agreed between runners only because both were resumed in a similar way (they were not tested against a run with no resume). The one result that does not depend on resume is the first stretch of years before the first stop. What stands: the old-side figures that reproduced. What is on hold: every concession-side year-1000 comparison, including the towns' weight line that "repeats in all four", until the concession side is shown exact with one uninterrupted run or a fixed resume.
