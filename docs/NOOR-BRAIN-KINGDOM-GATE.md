# The staged gate: bad years, the kingdom research in the model, and what broke

New files: `Hardship.ts`, `Kingdom.ts`, `tests/noor-brain-kingdom-gate-test.ts`. One revision of my own file (`Failure.ts` gained a kind, "person"). No existing repo file touched.
Run: `npx tsx tests/noor-brain-kingdom-gate-test.ts` (about 30 seconds). Result of the final run: **0 of 6 band gates pass; 37 checks pass, 12 fail.** That is the result; nothing was tuned to move it.

## 1. Bad years (`Hardship.ts`)
Two causes, both from a man's own life or his village's ground: sickness (likelier for the weak, the old and the hard trades; idles him 1 to 6 months) and the season (a bad year on land and water for the trades that work them: 12% of village-years, 30% to 55% of income; 3% of years hit every village). The season is the one shared cause and it is declared as such; villages draw it independently. Every figure is a CHOICE. Sources: Grossman 1972 (health wears with age), Scott 1976 (subsistence risk).
What it did in the town: skill now falls (207 man-years at 500 men over 20 years, 830 at 2,000, 4,233 at 10,000), because idle months fade it (Craft.ts). The missing source for skill fading is fixed.
What it did NOT do: **failure memory still blocks no move at any size (0 blocked)**, though men are poorer than subsistence for 2,141 man-years at 500 men. The memory is written (a poor year is remembered against his place and trade) and read only when he picks a place to move to. Nobody picks a place he failed in, because the movement rules give a man a reason to leave a place and never a reason to return to one. So the memory has nothing to block. It stays shown only on single men (the earlier test), not in the town.

## 2. The kingdom research in the model (`Kingdom.ts`)
Borrowed ideas and where they are (idea numbers from `docs/research/KINGDOM-GROWTH-IDEAS-TO-BORROW.md`):
1. Growth by what coordination must be replaced: six experiments, one per band, each with the mechanism off and on.
2. Population growth and institutions apart: the whole town (`runKingdom`) grows by births and deaths; the institutions are switches.
3. Pressure is not population: cheating is present at 30 men and its edge is measured by size.
4. Cohesion is several things: kin help, memory, complaints and registry, price, kin elsewhere, open trades are six separate mechanisms.
5. Overlapping membership: a man belongs to a household, a village, a trade and a kin group at once; aid is carried through kin, not through any office.
6. Private against public: a man's memory is his own and holds only what happened to him (a man knows 10% of the cheaters at 500 men).
7. Limited circle: he is offered four dealings a year with men drawn from the town, never everyone.
8. Ways a simulation lies: the anti-fooling checks in section 4.
9. Claims labelled: every authored figure says CHOICE.
Within the three clashes: the king is the player and nowhere here; no council, court, school or inspector is used (the only offices used are the police office and the population registry, which Ahmed named); money is a ledger of claims and every aid is a pair of lines that sum to zero.

## 3. The staged gate
A gate passes when, over 30 seeds: without the mechanism the failure is at least the "fails at" line, with it the failure is at or under the "fixed at" line, the gap is more than twice its standard error, and 90% of seeds go the right way. These lines were written before the first run.
| band | failure | without | with | fails at / fixed at | verdict |
| --- | --- | --- | --- | --- | --- |
| 5 | households ruined by bad years, kin in the village | 0.53 | 0.28 | 0.10 / 0.06 | FAIL: appears, reduced a lot, not fixed; 63% of seeds the right way |
| 30 | cheater payoff over honest payoff, own memory | 2.40 | 1.81 | 1.3 / 1.1 | FAIL: appears, reduced, not fixed |
| 150 | same, memory only vs memory plus complaints at the police office kept at the registry | 2.39 | 1.11 | 1.15 / 1.05 | FAIL, narrowly: 1.11 is far better than 2.39 and over the 1.05 line |
| 500 | a trade fills up, no price signal vs price | 0.15 | 0.13 | 0.5 / 0.4 | FAIL: **the failure does not appear**; without the price signal a village's biggest trade is still only 15% |
| 2000 | households ruined in a bad year across villages, kin in the village vs kin in other villages | 0.39 | 0.30 | 0.10 / 0.05 | FAIL: appears, reduced, not fixed |
| 10,000 | father-to-son livelihood correlation, inheritance alone vs a boy may learn another trade | 0.96 | 0.52 | 0.6 / 0.5 | FAIL, narrowly: 0.52 is over 0.5 (10 seeds, not 30) |

What the failures say, plainly:
- Where the failure appears and the mechanism cuts it by a large, real amount but misses my line (bands 5, 30, 150, 2000, 10000), the mechanism works partly. The lines were mine.
- **Memory alone stops being enough between 30 and 150 men.** Cheater edge with memory only: 1.81 at 30, 2.39 at 150, 2.42 at 500, 2.43 at 2,000, 2.42 at 10,000; with no memory 2.40 to 2.48. At 150 men memory does almost nothing, and the complaint record is what holds (1.11). This is the one place the research's idea (personal trust stops scaling and something must replace it) shows up as a measurement here, and the research's own band of 150 sits right on it.
- Diagnosis, not a pass: a betrayal currently weighs 1.0 and a man avoids at 0.9, so with the two-year fading he holds a grudge for only about 111 days. At weights 1, 2, 3, 5 the edge at 30 men is 1.81, 1.34, 1.16, 1.00, and at 150 men 2.39, 2.17, 2.06, 1.95. So at 30 men the result is the length of a grudge, which is an authored number; at 150 men it is not. I did not change the weight to pass the gate.
- Band 500's premise failed: in this model the choice of trade already spreads men across a village (want and fit), so there is nothing for the price signal to stop at the moment of choice. The price already guards livelihood and movement, measured earlier, not the choice.

**First-run failures I kept and then corrected (the criteria did not move):**
- Bands 5 and 2000 first ran with every household given four mouths whatever its head earned. That contradicted the household's own child gate and ruined 87% of households at band 5 with or without kin (0.87 vs 0.87) and 83% vs 80% at band 2000. The experiment now gives each household only the children its head's livelihood carries with the 1.3 headroom, at most three, and six months of keep. The numbers in the table are the corrected run.
- The "nobody acts as one" check used the raw index of dispersion of marriage entries per year, which read 0.99, 1.46, 2.74, 7.66, 35.85 as the town grows from 30 to 10,000. That is mostly the start-up wave (the first cohort marries in the first years) and growth, not herding. I added a detrended index from year 6 (1 is chance): 0.67, 1.17, 1.10, 1.28, 1.93. Both are printed; the raw one still fails at 2,000 and 10,000 and I leave it failing.

## 4. The anti-fooling checks on the whole town, 20 years (30 seeds to 500; 15 at 2,000; 5 at 10,000)
Pass at every size from 30 to 10,000: growth arithmetic closes exactly (end = start + births - deaths) on every seed; age structure (under 15: 14% to 24%, 50 and over: 23% to 28%); choice diversity (wants entropy 0.93 to 0.98, the biggest want 20% to 26%); trades stay varied (entropy 0.78 at 30, 0.96 to 0.99 above); wealth gini about 0.31 to 0.36 and 31% to 34% of men change wealth fifth in ten years; growth 0.4% a year at 30 men, about 1.3% to 1.5% above; different seeds give different towns; information is partial (an honest man remembers 10% of the cheaters at 500 men).
Fail: the raw marriage dispersion at 2,000 and 10,000 (above); failure memory blocks no move (above); the kin-help control is empty: **no household was ruined or in deficit at the end of 20 years with kin help on or off** (0.00 and 0.00), because the child gate keeps households inside their means and bad years are partial. So in the whole town the kin aid and the ruin it should prevent are not shown. Only in the stripped-down experiments (bands 5 and 2000) are they.
Control passes: with memory switched off nothing is blocked by it; with no bad years nobody is ruined.

## 5. Everything already built, inside the same run
Movement (every village move goes through `decideMove` and carries its reason and cost), marriage (`enterHousehold`: the household move, the ask, the papers), the household and its purse (`householdYear`, aid pairs, ruin), births (`mayHaveChildIn`), failure memory, skill (`craftYear`, idle months from sickness), exploration (`lookElsewhere`: 285 journeys at 500 men, 5,521 at 10,000), trade (`takeUpTrade` with the village's crowd), want (`wantFor`). The earlier suites still stand on their own.

## 6. Honest limits
- The six experiments are small stylised games. A failure that appears when I remove the mechanism is partly by construction; what is informative is how large the gap is, whether it closes, and where it first opens (the memory table above). The whole-town checks are the stronger evidence.
- Cheater share (15%), four dealings a year, report and query rates (60% and 50%), payoffs, ruin line (six months' keep), kin group of five and "half of what he holds above two years' keep" are all CHOICES.
- The whole town uses a made-up father and mother for each starting man, as the courtship test did. Women do not work. The household bridewealth instalment is figured on the full year's income before the bad-year deduction.
- Band 10,000 experiments run on 10 seeds and the whole town on 5, to keep the run short; band 2000 whole-town on 15. Fewer seeds than the 30 asked for.
- Nothing here is wired into the game: all hooks are stack-only.
