# The wage tax collects nothing on the daily pay path, and the certification is certifying the wrong channel

The ruler's wage tax is the only instrument the certification pattern pulls. On the game's default daily pay path it collects
**nothing at all**. On the monthly path it collects properly. That difference is the whole of the gate's confusion.

Same seed, same kingdom, same six months, same two rulers, the only change being the salary system's mode:

| month | daily pay, 15% | daily pay, 45% | monthly pay, 15% | monthly pay, 45% |
|---|---|---|---|---|
| five | **0.00** | **0.00** | 15.00 | 40.00 |
| six | **0.00** | **0.00** | 17.00 | 40.00 |

And the business tax in the same months: 8.00 and 0.00 on the daily path, 10.00 and 4.00 on the monthly one. So it is the
wage line specifically that goes to zero, not tax collection as a whole.

## Why the certification gate is certifying the wrong channel

With the wage tax collecting nothing, the only thing separating the two kingdoms is satisfaction, a flat 84 against a flat
69, and the births that follow from it: the cheap kingdom gains fourteen people in six months, the expensive one gains none.
The gate then reads the pair as 90.9% similar on its own arithmetic and 12 to 25% apart on the dimensions that moved,
depending on the horizon, and calls that a certification result. **It is measuring a satisfaction offset and the births it
causes, while believing it is measuring a tax.**

## Where the money goes missing, from the code

`monthlyProcessor.ts`, in the private payroll step: when the salary system is in daily mode the private payroll result is
replaced with a zeroed record (`privPayRes = { ...privPayRes, citizens, privateAds, privateWagesPaid: 0, releasedWorkers: 0,
taxWithheld: 0, … }`), on the understanding that the daily path has already settled those wages. The total the month reports
is `wageRes.taxWithheldGold + privPayRes.taxWithheld`, and on the daily path the second term is always zero. The first term
comes from the crown's own daily settlements, and it is zero in these runs as well: the private books record 41.54 gold of
wages paid in month six while the month reports no wage tax at all.

**So on the default path the wage tax is not withheld, not reported, and not collected.** This is a defect, not a design
choice, and it is bigger than the certification: every ruler-revenue figure the game produces on the daily path is missing
the wage line entirely.

## What this does not change

The tax module itself works: on the monthly path the same setting collects 15.00 at fifteen per cent and 40.00 at forty-five,
which is the behaviour the certification assumes. Nothing needs rebuilding; the daily path needs to settle the same
withholding it already knows how to compute.
