# Second weakness: tax is capped at the cash in hand instead of being a claim on what a household owns

Code: `KingdomEconomy.ts` line 738: `tax = min(rate * taxable, max(cash, 0))`. A household that cannot pay in cash pays less and the difference is dropped (the arrears patch in `patches/balance-sheet-arrears/` carries it instead). Question: how much does that rule cost the crown, and when?

## Measured (old side, the money-runner logs, years logged per seed)
Assessed = the log's rate times its taxable income; collected = the log's tax column. The log's rate is the kingdom rate, so the assessment is an approximation where households have their own rate (favouritism). Treat the shares as close, not exact.

| Seed | Years | Assessed | Collected | Shortfall | Households capped (mean share) | Worst single year (year) |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 632 | 953,521 | 937,977 | 1.63% | 0.65% | 12.8% (178) |
| 4242 | 600 | 884,871 | 869,584 | 1.73% | 0.63% | 15.7% (168) |
| 13 | 1000 | 3,009,764 | 2,954,804 | 1.83% | 0.79% | 12.4% (175) |
| 17 | 1000 | 1,480,469 | 1,458,360 | 1.49% | 0.72% | 6.6% (226) |
| 5 | 1000 | 2,877,071 | 2,825,218 | 1.80% | 0.83% | 9.4% (202) |
| 777 | 1000 | 2,137,486 | 2,102,561 | 1.63% | 0.82% | 8.9% (234) |

## Reading
- Over a run the cash cap costs the crown about 1.5 to 1.8 percent of what it assessed, on every seed, with under one household in a hundred capped on average. The cost is concentrated in the thin years of the kingdom, years 168 to 234, where one year loses 6 to 16 percent.
- So the weakness is real but small in total, and it matters in the early thin years the way the arrears note said.
- The arrears patch changed total collection by +4.8 percent on seed 7 and -4.8 percent on seed 4242 (861,836 to 903,096; 869,584 to 827,561). That is three times the whole shortfall, in opposite directions, so recovered shortfall is not what drove the patch's change. The rest is path sensitivity (the early difference compounding), consistent with the decision-chain trace. This changes how the patch's earlier numbers should be read: they are not a measure of "what the cash cap was costing".
- Not measured: a rule that claims against land or stock (rather than carrying arrears) has not been built or run; this note only sizes the loss the present rule causes.
- Limits: approximate assessment as stated; old side only; pre-fix logs for the money runner where the age fix does not touch the tax arithmetic.
