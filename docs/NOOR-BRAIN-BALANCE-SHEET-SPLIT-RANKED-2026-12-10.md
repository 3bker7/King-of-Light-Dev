# Balance-sheet split test, re-run with the faults fixed (correction of the 2026-12-08 test)

Three opening distributions of the same positive cash at year 100 (base: as dealt; equal: the same for every holder; conc: the richest tenth, ranked by cash held, gets eight tenths), seeds 7 and 4242, to year 300. Sweep-style runner `sandbox-tests/balance-sheet-split-ranked.ts` (new file). Measurement only.

## Faults found in the 2026-12-08 test (written as corrections)
1. "Richest tenth" was the first tenth of the list slots, not the richest by cash. Now ranked by cash held.
2. The "top share" column read above 1 (1.26 at year 99, seed 7) because it divided by a net purse with debts inside. Now it is the share of positive cash, with total debt printed beside it.
3. The split overwrote every purse, which erased all debts at year 100 (on seed 7: 50.64 owed by 6 people at the split moment; 110.86 owed at the end of year 99). So the old test changed debt as well as distribution. Now the split moves only the positive cash and leaves debts untouched. Design choice, not a measured result.
4. The old runner did not carry the age fix (`patches/age-living-only/`). The new one does. Effect: the base arm is identical in both runners over all 300 years on both seeds.
(An earlier message of mine said 111 of debt was erased; 111 is the end-of-year-99 figure. The amount erased at the split was 50.64.)

## Result, years 251 to 300 mean, arm minus base
| Seed | Arm | People (of ~20,000) | Treasury | Standing |
|---|---|---|---|---|
| 7 | equal | +254 | +315 | -0.048 |
| 7 | conc | +2,147 | +238 | +0.010 |
| 4242 | equal | +1,316 | +167 | +0.010 |
| 4242 | conc | -1,166 | -42 | +0.014 |
Old runner for comparison: 7 equal +710 / +372 / -0.042; 7 conc -1,005 / -129 / -0.024; 4242 equal -383 / -236 / +0.047; 4242 conc +557 / +97 / +0.037.

## Reading
- The distribution is not inert: arms differ by up to about 10 percent in people and 0.05 in standing.
- The sign flips between the two seeds in both runners (seed 7 conc: +2,147 people now, -1,005 before; seed 4242 conc: -1,166 now, +557 before). So the result does not support a direction. The conclusion of the earlier test (not inert, sign inconsistent) stands; its individual numbers are superseded by this table.
- Two seeds, one run per arm, standing is a noisy single reading. Not enough to say more.
