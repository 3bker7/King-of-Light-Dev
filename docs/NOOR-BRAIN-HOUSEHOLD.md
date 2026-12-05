# The household

`src/ai/noor-brain/Household.ts`, with `enterHousehold` added to `Courtship.ts`. New files except for that one addition to my own earlier
file. Nothing in the game touched. Moves no gold.

## Two changes

1. **Entering a household is a move under the Movement Standard, not a path of its own.** `enterHousehold` first asks the standard's
   household rule (docs/NOOR-BRAIN-MOVEMENT-STANDARD.md) whether he moves: a reason in his own life, a recorded cost, a three-year lock. Only
   then does he go to her house with his father and mother, and only then do the papers run. A refusal still costs him the visit, and the
   lock starts either way. This replaces the old "wait three years" that Courtship's own test carried.
2. **A wedding forms a household.** A head, a wife, children, a roof in one of the six villages, a purse, and what is still owed to her house.

## The purse
A ledger of claims. The head's livelihood (a month's times twelve) is credited, each mouth and the roof are debited, and a share of any
surplus (30%, CHOICE) is set against the bridewealth and emitted as a transfer for the game's `transferGold`. The purse is always the sum of
its lines; it is never set. Roof keep is 6 silver a month and a mouth is 8 (both CHOICES). A reserve of six months of the costs with a new
mouth is required before a child (CHOICE; the safety-first habit of agrarian households, Scott 1976).

## The child decision, on the household
Gates in order: a wife in the house; the years (17 to 48); his strength; his trade carried where the roof is; what his trade brings covers
another mouth with a margin (1.3); and a purse that holds the reserve. Past them the chance rises with his room, and the draw is his.

## Measured: 150 men, 150 women, 20 years, seed 11
| | |
| --- | --- |
| men who went through the standard's household rule | 280 times |
| households formed | 57 |
| refused at her house | 223 |
| refused at the papers | 0 |
| households under one roof | 57; purse median 5,476, richest 11,965, poorest 646; none in deficit |
| bridewealth paid out as transfers | 18,783 silver, 30 still owed; the ledger agrees exactly |
| children weighed | 722 times, 191 born |
| houses with a reserve and room took the step | 34.6% of 552 weighings |
| houses without took it | 0.0% of 170 weighings |
| household sizes | 2 to 9 mouths, most 4 to 6 |
| neighbour lift for entering a household | 1.00 over 1,120 moves |
| widowed in the run | 0 (seeds 12 and 13: 1 and 2) |
Three seeds give 57 / 52 / 52 households and 191 / 177 / 162 births.

## What is measured and what is chosen
Measured: everything in the table, the exact purse-equals-ledger check, and that the child step is never taken without a reserve and room.
Chosen: the roof's keep, the mouth's keep, the 30%, the six-month reserve, the 1.3 margin, the scoring in the ask, and that headship passes to
the widow (not yet exercised).

## Honest limits
- **No household ever went into deficit.** That is not a finding about the world. The gates stop a house taking on a mouth it cannot carry, and
  nothing in this layer ever makes a house poorer after it forms: no bad year, no sickness, no failed harvest. A bad year is next.
- **Widowhood barely happens (0 to 2 in twenty years).** The test men are mostly under 55 and the chance rises steeply with age. The
  rule is exercised only in the unit sense, not as a measured rate.
- **Children cost more than they bring.** A child adds a mouth and brings nothing until he leaves the household; sons working in the house
  are not yet credited to the purse. That makes houses with many children look thinner than a real one would.
- **Only the head earns.** The wife's work is not counted.
- The household's roof is one village; a household cannot yet split.
- Test harness: the head's crowd share is held at a constant, so crowding does not move purses in this test.

## Wiring
| hook | status |
| --- | --- |
| `enterHousehold(L, suitor, sm, father, mother, bride, bm, closeness, seed)` | stack-only: no live caller |
| `formHousehold(id, husband, wife, village, year, bridewealth)` | stack-only: no live caller |
| `householdYear(h, head, year)` | stack-only: no live caller |
| `mayHaveChildIn(h, head, hm, year)` | stack-only: no live caller |
| `purseOf`, `mouthsOf`, `monthlyCost` | stack-only: no live caller |
