# The Movement Standard

For a designer. You do not need the code. Hold any system that moves a man against the eight sections below. If it passes all of them, it
meets the standard. Code: `src/ai/noor-brain/Movement.ts`. Check: `npx tsx tests/noor-brain-movement-test.ts`.

**Where each part comes from.** Every rule marked OWNER is Ahmed's requirement, carried out as he gave it. Every number marked CHOICE is a
design choice, not a measured result. Every number marked MEASURED comes from a run of the test, shown in section 9.

## 1. What counts as movement
A man moving from one state to another in any of these eight ways:
1. **Village**: from one of the six villages to another.
2. **Place**: from one place in the town to another (market, mosque, well, road, palace).
3. **Trade**: from one trade to another.
4. **House**: out of his father's house and into his own.
5. **Wealth**: crossing from one wealth band to another, up or down (five bands).
6. **Standing**: crossing from one standing band to another, up or down (five bands).
7. **Work**: into or out of work.
8. **Household**: into a household (a marriage that cleared its gates) or out of one (widowhood).

A system that moves a man in a way not on this list must either map onto one of these or be added here first.

## 2. What may cause a move (OWNER)
Only a reason in the man's own life. The reasons that exist: his trade has no work where he stands; he has no standing left where he lives;
his people are elsewhere and nothing holds him; what he wants cannot be had where he stands, he is curious, and boredom has built; his
trade stopped keeping him; his body is going; he earns enough for a house of his own; he can carry a household; his wife died; he earns
more or less than he spends; his work has made or lost his name; what he wants has changed. A new reason must be a fact about the man or
about the place he stands in, and it must be written here.

## 3. What must never cause a move (OWNER)
- **Another man's move.** Nobody moves because his neighbour did. No system may hand a man's decision any information about what another
  man chose. Where a place is crowded, that is a fact about the place, the same for everyone in it, and it may be used.
- **A rate.** No move happens "at 3% a year" with no reason.
- **A flag set by a coin.** A reason is read from his life; a draw may only choose between men who already have the reason, never create it.
- **A script or the player's wish**, except the player acting as king through the game's own decrees.

## 4. What a move must cost (OWNER)
Every move costs him something he has built, and the cost is recorded with what it was a cost of. Never zero. Examples: a change of village
costs roots and the name of his work (CHOICE: 40 silver plus 25 for each year rooted, up to ten, plus 60 times his skill); a change of
trade costs most of his skill (CHOICE: 80% of a year's earnings at that skill); leaving work costs a year of what it paid; leaving his
father's house costs a year of keep (96 silver). Costs are claims in silver-equivalents. No gold moves; only the game's own gold transfer
may move gold.

## 5. Most men do not move (OWNER)
In a settled town most men stay. Each kind that changes a man's life has a five-year lock after a move (village, trade; three for household)
(CHOICE: the five years). A man does not move the same way twice in that time.

## 6. The curious few explore (OWNER)
Curiosity is a trait that differs between men, and only the curious (CHOICE: 0.6 and above on a squared scale) explore. Exploring is moving
because boredom has built, and boredom builds only while what he wants cannot be had where he stands. A bored man who is not curious stays.
A curious man with nothing to seek stays. Where he looks is worth less the more men have already gone there, so the curious do not follow
each other.

## 7. What must be measured
For any system that moves men, run at least 300 men for 20 years on at least three seeds, discard the first year (the starting town is
placed by hand, not by life), and report:
1. every move has a reason and a cost, and the count of moves that lack either (must be zero);
2. moves per man-year for each kind;
3. the share of men who never made a village move, and never made a trade move;
4. the share of village moves going to the busiest village;
5. the neighbour lift: how much likelier a man is to make a move in a year in which a man he knows made the same kind of move, divided by
   how likely he was in that year anyway (the baseline is taken inside the same year, so a year of shared hardship is not read as copying);
6. that every explorer was a curious man;
7. that changing a man's own life changes his decision, and changing nobody else's does nothing.

## 8. What number means it is working, and what means herding
These thresholds are CHOICES, set before the run and not moved after it.

| measure | working | herding |
| --- | --- | --- |
| a move without a reason or a cost | 0 | any |
| men who never changed village in 19 settled years | 60% or more | under 60% |
| men who never changed trade | 80% or more | under 80% |
| village or trade moves per man-year | under 15% | 15% or more |
| busiest village's share of village moves | under 40% | 40% or more |
| neighbour lift | under 1.25 | 1.25 or more |
| explorers who are not curious | 0 | any |

## 9. Measured result (300 men, 20 years, seed 11; first year discarded)
| kind | moves per man-year |
| --- | --- |
| village | 1.0% |
| place | 4.8% |
| trade | 0.1% |
| house | 1.1% |
| wealth (band crossings) | 6.9% |
| standing (band crossings) | 3.6% |
| work | 0.8% |
| household | 2.6% |

- Men who never changed village: **92%**. Never changed trade: **99%**.
- Busiest village takes **27%** of village moves (six villages; an even split would be 17%).
- Neighbour lift for village moves **1.01**, house **0.95**, household **0.86**, work **0.55**. Trade has only 4 moves, too few to measure, and
  the check ignores any kind with under 30 moves.
- 28 exploring moves, all by curious men (46 of 300 are curious).
- Zero moves without a reason or a cost.
- Three seeds give different histories: 1,603, 1,562 and 1,475 moves.
- **Not measured, not a result:** the thresholds in section 8, the cost figures in section 4, the band edges, and the five-year lock.

## 10. Failures on the way, kept
1. **The first run said the town herds, and it did not.** Neighbour lift read 3.41 for village moves. The cause was the test: the town
   starts with men placed in villages at random, so in year 1, 197 of 254 village moves happened at once for the shared reason that
   many men were in the wrong place. The measurement now takes its baseline inside the same year and discards year 1; the lift is 1.01.
   The decision itself never could have copied a neighbour: it has no input that carries one.
2. **A wave every five years.** Men who moved for family went to a village that did not carry their trade, were locked for five years, and
   moved again when the lock ended: 65 village moves in year 6. A family move now goes only where his trade is carried (the same rule Life
   already had). Moves in year 6 fell from 65 to 13.
3. **Nobody left his father's house.** The first lock on that move was written so it could never end: zero moves of that kind. Fixed, 1.1%
   a year.

## 11. What the standard does not cover yet
- Life's village and exploration rules agree with the standard. Courtship used to be a path of its own; it no longer is: `enterHousehold`
  first asks the standard's household rule whether he moves (reason, cost, three-year lock), and only then runs the ask and the papers.
  Town (where men meet) was built before the standard and makes no moves, so it is outside it.
- Place moves are driven by a change of want and nothing else; the five town places have no cost beyond a day's work.
- Wealth and standing drift by a simple rule here; the full economy is the game's.

## Addendum: one optional reason added after the Kingdom gate
`OwnLife.failedHereAgain` (optional, absent means false): his own failure memory has crossed the avoid line for the village where he stands. It is read from his record only and can carry nothing about any other man, so law 5 holds. It gives the village move a reason ('he has failed here year after year and remembers it') and the same cost as any village move. Measured effect on a town of 500 men over 20 years: 416 moves a run decided for this reason, only about 33 more moves actually made, because the poor often have no village that carries their trade. See docs/NOOR-BRAIN-KINGDOM-GATE.md section 8.
