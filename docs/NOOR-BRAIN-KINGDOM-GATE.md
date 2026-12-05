# The staged gate: bad years, the kingdom research in the model, and what broke

New files: `Hardship.ts`, `Kingdom.ts`, `tests/noor-brain-kingdom-gate-test.ts`. One revision of my own file (`Failure.ts` gained a kind, "person"). No existing repo file touched.
Run: `npx tsx tests/noor-brain-kingdom-gate-test.ts` (about 30 seconds). Result of the final run: **0 of 6 band gates pass; 46 checks pass, 12 fail** (the added checks are the scenarios in section 7 and the diagnoses in section 8; the 12 failures are the same 12). That is the result; nothing was tuned to move it.

## 1. Bad years (`Hardship.ts`)
Two causes, both from a man's own life or his village's ground: sickness (likelier for the weak, the old and the hard trades; idles him 1 to 6 months) and the season (a bad year on land and water for the trades that work them: 12% of village-years, 30% to 55% of income; 3% of years hit every village). The season is the one shared cause and it is declared as such; villages draw it independently. Every figure is a CHOICE. Sources: Grossman 1972 (health wears with age), Scott 1976 (subsistence risk).
What it did in the town: skill now falls (207 man-years at 500 men over 20 years, 830 at 2,000, 4,233 at 10,000), because idle months fade it (Craft.ts). The missing source for skill fading is fixed.
What it did NOT do: **failure memory still blocks no move at any size (0 blocked)**, though men are poorer than subsistence for 2,141 man-years at 500 men. The memory is written (a poor year is remembered against his place and trade) and read only when he picks a place to move to. **Correction after the exposure audit (section 7):** my first reading, that nobody ever picks a place he failed in, was wrong. At 500 men, 86 men a run did pick a place they remembered failing in; the memory just never reached the avoid line, because one poor year weighs a third and a man avoids at 0.9. So the mechanism had chances and did not act on them, and that is a property of the authored weights, not an untested case. In the guaranteed-chance scenario it does act.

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
Fail: the raw marriage dispersion at 2,000 and 10,000 (above); failure memory blocks no move (above); the kin-help control is empty: **almost no household was ever below essentials**: 0.10 household-years out of 1,098 per 20-year run at 500 men, so the kin help control is UNTESTED in the whole town (not failed): the aid was given 0.10 times and ruin was 0.00 with it, 0.03 without. I had guessed the child gate keeps houses inside their means; the audit shows the rarity but does not show why. The aid and the ruin it should prevent are shown only in the stripped-down experiments (bands 5 and 2000) and the guaranteed scenario.
Control passes: with memory switched off nothing is blocked by it; with no bad years nobody is ruined.

## 5. Everything already built, inside the same run
Movement (every village move goes through `decideMove` and carries its reason and cost), marriage (`enterHousehold`: the household move, the ask, the papers), the household and its purse (`householdYear`, aid pairs, ruin), births (`mayHaveChildIn`), failure memory, skill (`craftYear`, idle months from sickness), exploration (`lookElsewhere`: 285 journeys at 500 men, 5,521 at 10,000), trade (`takeUpTrade` with the village's crowd), want (`wantFor`). The earlier suites still stand on their own.

## 6. Honest limits
- The six experiments are small stylised games. A failure that appears when I remove the mechanism is partly by construction; what is informative is how large the gap is, whether it closes, and where it first opens (the memory table above). The whole-town checks are the stronger evidence.
- Cheater share (15%), four dealings a year, report and query rates (60% and 50%), payoffs, ruin line (six months' keep), kin group of five and "half of what he holds above two years' keep" are all CHOICES.
- The whole town uses a made-up father and mother for each starting man, as the courtship test did. Women do not work. The household bridewealth instalment is figured on the full year's income before the bad-year deduction.
- Band 10,000 experiments run on 10 seeds and the whole town on 5, to keep the run short; band 2000 whole-town on 15. Fewer seeds than the 30 asked for.
- Nothing here is wired into the game: all hooks are stack-only.

## 7. The exposure audit: did the mechanism have a chance to act, or did it fail?
Added on main's instruction, before any behaviour was changed. In the same seeds and shocks, with each mechanism on and off, the run counts in order: the eligible chances, the actions taken, then the outcomes. A zero in chances means untested, not failed. The staged gate stays marked failed either way.
Whole town, 500 men, 20 years, 30 seeds (mean per run):
| | chances | actions | outcome |
| --- | --- | --- | --- |
| a man whose rule said move: 1,254 | 86 had a remembered failed place among the options; **0** with that memory still above the avoid line | blocked 0; went anyway 86 | the memory-off run has no remembered places counted, so it cannot block (0 by construction) |
| household-years: 1,098 | **0.10** below essentials, all 0.10 with kin who could help | aid given 0.10 (kin help on), 0 (off) | ruined 0.00 with aid, 0.03 without |
Reading: failure memory is TESTED but did not act, because a single poor year weighs 1/3 and the avoid line is 0.9 (my authored weights; I did not move them). Kin help is effectively UNTESTED in the whole town: it had 0.10 chances per run.
Guaranteed-chance scenarios (the chance is built in, 30 seeds):
- Revisit: 200 men a seed have just failed three times in the one village their own rule sends them to. Memory off: all 200 go at once. Memory on: 200 of 200 are blocked on the day, 0 after one year, 0 after three years. A man who failed in a different village is never wrongly blocked (0). So the mechanism works when it has a chance, and it forgives within a year (a betrayal-sized failure of three fresh ones is held for only about 4 months by the same arithmetic as the cheating diagnosis; the half-life only matters past that).
- Aid: 50 kin groups a seed, one household struck to minus eight months of keep, four sound kin holding three years of keep. Without aid all 50 are ruined; with aid all 50 are saved (93.7 transfers on average); every pair of lines sums to zero.
What this does not show: that either mechanism matters at the frequency the town would meet it. The scenarios prove the mechanism works; the whole-town audit says how seldom it is called on.

## 8. Steering from a man's own bad years, and why no household goes under
Two questions main asked me to answer before changing any rule. Both answers are measurements; no number was moved and no gate counted as passed.

**A reason to leave from his own repeated failure.** `Movement.ts` (my own file, revised, 14 of 14 movement checks still pass) gained one OPTIONAL field on a man's own life, `failedHereAgain`, true when his own memory has crossed the avoid line for the place he stands in. It carries nothing about any other man. With it, a man who has failed where he stands year after year has a reason to move (and it costs him what any village move costs). Memory is written once a year, a poor year weighs a third, and a man crosses 0.9 only after about five poor years in a row, so this is the chronic poor, not the unlucky.
Whole town, 500 men, 10 seeds: 416 moves a run are decided for this reason, and 441 moves are actually made with it against 408 without. **Most poor men who want to leave cannot**: only about 33 more moves happen, because there is often no other village that carries their trade (and the same five-year lock applies). That is a real finding about the world as authored: poverty without an exit.
**Why the memory still cannot block a village move in the town (found, not fixed):** a man cannot move again for 5 years (the standard's lock, 1,825 days), but a memory of repeated failure is above the avoid line for at most about 111 days after the last failure. The lock outlasts the memory 16 times. By the time he may move again it has faded. So the memory can shape a man's coming back (86.6 men a run went back to a place they remembered failing in, after it had faded, which is the "try again" the research asked for) but cannot make him steer clear of a place for a village move. Steering clear would need the lock shortened or the memory lengthened. Either is a number I did not move.

**Why no household goes under.** Surviving households, 30 towns of 500 men: keep takes 53% of the head's income (income is 1.87 times the keep); sickness and bad seasons take 1.7% of it; 367 of 31,764 household-years ran at a loss (1.2%); the median household's lowest year-end purse is 7.9 months of keep and ruin needs minus 6. My earlier guess (the child rule keeps houses inside their means) was only half of it: the child rule demands 1.3 times, but heads actually earn about 1.9 times the keep, because a man must earn 24 a month to marry and what a trade pays is authored. And the bad years are mild for a head: only 5 of the 15 trades work land or water, a bad season hits 12% of village-years, and sickness is rare in a strong man in his prime. In the experiments (sections 3 and 7) the same bad years ruin households because those households are set thinner. Survivors only: a household ended by the head's death is not in these figures. So "no household goes under" is a property of the authored incomes against the authored hardship. Whether a real village is that safe is a design judgment, not something this run measured. I did not thicken the bad years to make kin help matter.

Marked as before: the 5-year lock is Sjaastad-style cost (a CHOICE in the Movement Standard); the 1/3 weight, 0.9 line and 2-year half-life are CHOICES in `Failure.ts`.
