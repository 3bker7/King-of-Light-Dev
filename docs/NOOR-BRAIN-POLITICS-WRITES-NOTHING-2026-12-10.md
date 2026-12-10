# Third weakness: politics reads the world and writes nothing into it

Question: the political layer reads the kingdom every year and produces a channel (riot, flight, quiet, voice), a standing, an elite loyalty and a challenge flag. Which of those reach the world of households, land, stock, prices or tax? Measured from the code and from the runs.

## What the code does (read, not inferred)
- `EconomyPolitics.ts` `politicsYear` reads household income, need, land, adults, schooling, employment, hunger and the age structure, and returns one year's reading: opinion, standing, elite loyalty, elite power, the four positions, the channel, and whether a challenge is on. It writes nothing to the kingdom.
- The only function in the politics layer that writes to the kingdom is `answerChallenge` (`EconomyPoliticsAnswer.ts`), and it runs only when the player answers a crisis. It moves gold, land, or the base tax rate.
- No economy file reads the channel. The only other reader is the advisor's sentence (`EconomyAdvisorPolitics.ts`), which reports it.

## What the runs show (old side and concession side, seven seeds, years to 1000)
Share of years in each channel:

| Seed | Riot | Flight | Quiet | Voice | No channel |
| --- | --- | --- | --- | --- | --- |
| 7 | 54% | 31% | 0% | 12% | 2% |
| 5 | 23% | 20% | 0% | 56% | 1% |
| 13 | 42% | 34% | 0% | 20% | 3% |
| 17 | 38% | 26% | 0% | 34% | 2% |
| 4242 | 57% | 34% | 0% | 8% | 0% |
| 777 | 22% | 28% | 0% | 48% | 1% |
| 20261205 | 48% | 30% | 0% | 17% | 4% |

The concession side is the same to within a few points (riot 24 to 54 percent). These logs are from the Dec 7 sweep (before the age fix, which touches only the memory of riots); a fixed re-run of seed 7 up to year 728 reads riot 52 percent, flight 36, voice 9, no channel 3, so the fix does not change the picture.

## The one chain that does reach the world
A riot lowers standing through the memory term. Standing feeds the townsmen's crisis route, which needs townsmen above 40 percent of adults, standing below 0.55, three years running, and then the player's answer. So a riot costs the crown something only if the kingdom also happens to run a townsmen crisis and the crown answers it. Nothing else in the kingdom responds to a riot, a flight, or a voice.

## The size of the hole
- Seed 7 spends 545 of 1000 years in riot and 312 in flight, and ends the run with the landless share at 5.8 percent and the land distribution unchanged: the channel says people are leaving the land every year and no one ever leaves.
- So the missing write is not a 1.5 percent error like the tax cap. It is a signal present in 96 to 100 percent of years with no effect at all, which is the opposite of the owner's governing law that every cause has an effect and nothing is absorbed.

## Decision taken (design choice, not a measured result)
The write is built only where the model runs the crown (kingdoms the model controls, and subjects), never for the player's ruler: the model does not decide for the player's king. The first write to build and measure is the riot, because it is the largest channel and the cheapest to wire: a riot destroys part of the stored food, so the next year's hunger and price carry it. The measurement is a paired run with and without the write on seeds 7 and 5, in scratch, and the patch goes to the owner in my own space with before and after.

## Not done
The write itself is not built or measured. Nothing here is a claim about what a riot should cost; the size of the effect is a design choice to be named when it is measured.
