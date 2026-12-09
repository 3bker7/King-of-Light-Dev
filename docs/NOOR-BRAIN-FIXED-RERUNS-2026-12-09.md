# Eight re-runs with the living-only age count, seeds 13, 17, 5, 777, to year 1000

The fix is the one in `patches/age-living-only/` (run here as the same arithmetic, in my own runner copies). Game files untouched. Each run was done in pieces; a reload is exact with this fix in the window tested (seed 5, years 640 to 705), so the pieces are valid. This is a measurement of the sweep-runner arms.

## Fixed run against the Dec 7 sweep logs (people count, every year)
Identical in all 1000 years: seed 13 old, 13 concession, 17 old, 17 concession, 5 concession, 777 old, 777 concession. Different: seed 5 old, from year 913 only.
So the Dec 7 sweep logs are reproduced by the fixed runs for seven of eight arms, including seed 13 concession and seed 5 concession that I had flagged as unreproduced. Reading, not proven: runs that were reloaded often have their dead-slot leftovers cleared often, which acts like the fix; the unfixed fresh runs (and the money-runner log of those two arms) kept leftovers and drift.

## Fixed run against the money-runner log (unfixed, different runner on the concession side)
Identical in all years: 13 old, 17 old, 17 concession, 777 old, 777 concession. Split: 13 concession at year 774, 5 old at 615, 5 concession at 756.

## Fixed, last-50-year means (years 951 to 1000), concession side minus old side
| Seed | People | Treasury | Standing | Towns' weight | Flight years old/conc | Voice years old/conc |
|---|---|---|---|---|---|---|
| 13 | -4,931 | +962 | +0.033 | +0.201 | 25 / 1 | 25 / 47 |
| 17 | -4,956 | +4,983 | +0.016 | +0.209 | 0 / 0 | 50 / 49 |
| 5 | -966 | -2,479 | +0.031 | +0.166 | 18 / 10 | 23 / 39 |
| 777 | +5,368 | +19,203 | -0.063 | +0.140 | 26 / 8 | 16 / 0 |

Fixed year-1000 values (people / treasury / standing / towns' weight / charge), old then concession: 13: 116,133 / 12,894 / 0.553 / 0.513 / 0.084 then 105,937 / 12,801 / 0.597 / 0.718 / 0.042. 17: 97,915 / 3,666 / 0.707 / 0.545 / 0.024 then 96,168 / 8,044 / 0.706 / 0.760 / 0.036. 5: 94,841 / 5,614 / 0.663 / 0.634 / 0.060 then 101,991 / 5,251 / 0.697 / 0.767 / 0.030. 777: 104,284 / 11,157 / 0.537 / 0.691 / 0.021 then 97,400 / 29,580 / 0.569 / 0.665 / 0.049.

## What moves, what stands
- Towns' weight higher with the concession on all four seeds (+0.14 to +0.21 in the last-50 mean): stands, now measured on reproducible runs.
- Population, treasury, standing: mixed across the four seeds, as before. Seed 13 and seed 5 concession-side numbers move from the money-runner table (e.g. seed 13 treasury last 50: 10,957 in the money log against 14,397 fixed; seed 5 people 107,485 against 98,572). The money-runner concession rows for 13 and 5 are superseded by these.
- Seed 5 old moves too: last-50 treasury 14,536 fixed against 11,958 (Dec 7 sweep) and 10,905 (money log).
- Seed 777's treasury jump with the concession (+19,203) is still there and still unexplained.
- Flight is lower with the concession on 13, 5 and 777 and equal (zero years in both) on 17; voice is higher on 13 and 5, equal on 17, lower on 777. These are four of the seven seeds in the earlier political read; seeds 7, 4242 and 20261205 are not re-run, so the 6-of-7 and 5-of-7 counts cannot be restated yet. Of the four re-run, flight falls on three; the fourth has no flight in either arm.

## Not done
Seeds 7, 4242, 20261205 not re-run. The old-side arms of seeds 7 and 4242 in the money runner are likely unaffected only if they match; not checked.
