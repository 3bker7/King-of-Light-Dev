# Money numbers read from the sweep runs, four seeds, and a mismatch found

Measurement only. The sweep logs for seeds 13, 17, 5 and 777 (old side and both-changes side) were already at year 1000, so no new compute was needed. I read the same columns as in the year-1000 money table (people, treasury, standing, towns' weight, charge) from the sweep logs and compared them to the money-runner logs year by year.

## Result of the comparison
- Seed 17 (concession side), seed 777 (both sides) and seed 13 (old side): the people count is identical in all 1000 years between the two runners. Same arms, same numbers.
- Seed 5 old side: identical until year 614, different from year 615 on (386 of 1000 years differ). Year 1000: people 92,618 (money runner) against 102,563 (sweep), treasury 6,821 against 6,505.
- Seed 13 concession side: identical until year 773, different from year 774 on (227 years differ). Year 1000: people 131,736 against 105,937.

So the two runners are the same arms on five of the eight comparisons, and on the other two a run departs from its twin partway. This is not yet explained. Two candidates, neither tested: a save and resume at that point does not restore everything exactly, or a run was started under a different state of the working files. Until one is tested, the seed 5 and seed 13 year-1000 numbers carry this caveat, and nothing measured at that scale is changed.

## Sweep-run year-1000 values (people / treasury / standing / towns' weight / charge) and last-50 means
| Seed | Side | y1000 | Last 50 (people / treasury / standing / towns) |
|---|---|---|---|
| 13 | old | 116,133 / 12,894 / 0.553 / 0.513 / 0.084 | 100,161 / 13,434 / 0.622 / 0.525 |
| 13 | both | 105,937 / 12,801 / 0.597 / 0.718 / 0.042 | 95,229 / 14,397 / 0.655 / 0.726 |
| 17 | old | 97,915 / 3,667 / 0.707 / 0.545 / 0.024 | 96,297 / 4,006 / 0.673 / 0.551 |
| 17 | both | 96,168 / 8,044 / 0.706 / 0.760 / 0.036 | 91,341 / 8,989 / 0.689 / 0.760 |
| 5 | old | 102,563 / 6,505 / 0.674 / 0.641 / 0.060 | 100,723 / 11,959 / 0.620 / 0.569 |
| 5 | both | 101,991 / 5,252 / 0.697 / 0.767 / 0.030 | 98,572 / 12,057 / 0.646 / 0.733 |
| 777 | old | 104,284 / 11,157 / 0.537 / 0.691 / 0.021 | 96,618 / 13,143 / 0.608 / 0.524 |
| 777 | both | 97,400 / 29,581 / 0.569 / 0.665 / 0.049 | 101,986 / 32,346 / 0.546 / 0.664 |

## What this changes
- Towns' weight higher with the concession (last 50) still holds on all four seeds in this set too.
- With seed 13 and seed 5 read from this set, the people direction changes: lower with the concession on 13 and 17, higher only on 777, nearly equal on 5. Direction of population was already mixed; it stays mixed.
- Treasury (last 50): seed 13 flips to higher with the concession (13,434 to 14,397; it was lower in the money-runner table). Seed 5 treasury is about equal (11,959 to 12,057). Seeds 17 and 777 are unchanged. Standing (last 50): seed 13 flips to higher (0.622 to 0.655); seed 5 is higher (0.620 to 0.646); 17 and 777 unchanged. Correction: an earlier line in this paragraph said these were unchanged; that was wrong for seed 13.

## Not done yet
Richest-tenth fix, debt against wealth, and the political-decision-mark candidate. The cause of the two mid-run departures is open.
