# Sizing the riot write: a smaller number does not make a smaller effect

Follow-up to `docs/NOOR-BRAIN-RIOT-WRITE-PROBE-2026-12-10.md`. The previous probe showed the riot channel is not inert once it writes. This note tests whether a much smaller write gives a much smaller effect, so a size could be chosen.

## Arms (design choices, named)
- none: no write.
- big: a riot year takes a tenth of the crown's gold and a twentieth of workshop and household capital.
- small: a riot year takes a twentieth of the gold and a hundredth of the capital.

Same runner, age fix on, seeds 7, 5 and 13, years 1 to 400.

## Measured, year 400
| Seed | People none | Small | Big | Hunger none | Small | Big |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 75,273 | 89,846 (+19.4%) | 79,439 (+5.5%) | 1.70 | 2.80 (+64.7%) | 1.50 (-11.8%) |
| 5 | 67,396 | 51,252 (-24.0%) | 56,853 (-15.6%) | 3.60 | 3.40 (-5.6%) | 1.40 (-61.1%) |
| 13 | 43,982 | 36,496 (-17.0%) | 25,454 (-42.1%) | 3.80 | 3.00 (-21.1%) | 1.90 (-50.0%) |

## Reading
- Cutting the write to a fifth of its size does not cut the effect to a fifth. On seed 7 the small write moves the population further than the big one (+19.4 against +5.5 percent), and on the other two seeds it moves it less but still by a sixth to a quarter. The effect of the size is not monotone.
- The reason is the one the decision-chain trace found: a kingdom is a chain of knock-ons, so a small difference early decides which households exist in year 400. A riot write cannot be "small enough to be safe", because what it changes is not an amount but a path.
- So the number cannot be calibrated against an outcome here, and a claim that a riot "costs about X percent" would be a claim the model cannot support. What can be stated is the mechanism (a riot takes gold and burns capital, so the next years are poorer and hungrier) and the direction in the first years, not the size after four centuries.
- This also sets a boundary on the earlier balance work: every rerun in the fixed-rerun document describes the model with no write from the channels. Turning the write on makes those numbers a different world, so the write has to be decided before the next round of balance claims, not after.
- Limits: three seeds, 400 years, one runner, two sizes, all in my own space; nothing here is a patch to the game.

## Decision taken (design choice, not a measured result)
The write stays out of the game until the owner decides what a riot means, because the model cannot be used to pick the number. What I will do next is the part that does not depend on that decision: measure the same probe over the full thousand years on the same three seeds so the size of the divergence is known at the horizon the owner actually reads, and write the patch for the owner in my own space with the number left as a named constant for him to set.
