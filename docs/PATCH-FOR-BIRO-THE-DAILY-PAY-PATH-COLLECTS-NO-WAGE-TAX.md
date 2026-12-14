# For whoever owns the game tree: the daily pay path collects no wage tax

**What is wrong.** On the game's default salary mode, the ruler's wage tax collects nothing and reports nothing. The same
setting on the monthly path collects 199 to 216 gold at fifteen per cent and 480 at forty-five over twelve months; on the
daily path it collects 0.00 at both rates. Every ruler-revenue figure the game produces on the default path is missing that
line, and the certification gate that is supposed to prove two rulers diverge is left comparing a satisfaction offset.

**The measurement.** Seed 4242, same kingdom, same twelve months, the only change being the salary mode:

| salary mode | wage tax withheld, 15% | wage tax withheld, 45% | live divergence |
|---|---|---|---|
| daily (the default) | **0.00** | **0.00** | 22.80% |
| monthly | **216.00** | **480.00** | **35.84%** |

Seed 11, same shape: 0.00 and 0.00 on daily, 199.00 and 480.00 on monthly, live divergence 26.79% against 36.24%.

**Where.** Two places, and both need to be right for the line to appear.

1. `monthlyProcessor.ts`, the private payroll step. When the salary system is in daily mode, the private payroll result is
   replaced with a zeroed record — `privPayRes = { ...privPayRes, citizens, privateAds, privateWagesPaid: 0,
   releasedWorkers: 0, taxWithheld: 0, … }` — on the understanding that the daily path has already settled those wages. The
   month's total is `wageRes.taxWithheldGold + privPayRes.taxWithheld`, so on the daily path the second term is always zero.
2. `wageSettlement.ts`, `settleEntitlements`. The daily settlement does compute the withholding
   (`transformSilver(e.grossSilver, input.taxPolicy)` per citizen) and does accumulate it in `coveredWithheldSilver`, but it
   reports it as `Math.floor(coveredWithheldSilver / SILVER_PER_GOLD)`: **whole gold, floored per settlement.** A day's
   withholding on a small payroll is a fraction of a gold, so the reported figure floors to zero every day even when the tax
   is being withheld.

**What it should do.** Carry the withheld silver across the month and report it in silver or in gold with its fraction, the
way the arrears pool already carries its sub-gold remainder, and let the daily path's figure reach the month's
`taxWithheld` total instead of the zeroed record. The treasury already keeps the withheld money (it pays the net credit), so
this is a reporting and accounting fix, not a money-creation one: the crown is being paid and cannot see it.

**Money that moves while the books say it does not is worse than money that never moves, because only one of those shows up in an audit.** The treasury is being paid on the daily path and the month reports nothing; anyone reading the books to find out what the crown collects will be told zero while the crown's balance rises.

**Why it matters more than a rounding.** The certification gate's whole purpose is to show that a ruler's choice changes the
kingdom. With the wage line invisible, the only channel the gate can see is satisfaction, which is set directly by the
policy rather than earned by the economy. A gate built on that is measuring its own input.
