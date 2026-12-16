# A scar is not a memory: the rewritten fourth test, and the third question for Biro and Moos

Two decisions were taken on the politics measurement, both from what the model actually shows rather than from what would
make the test pass.

## 1. The grudge fades; the scar does not

The half-life stays at thirty years. A grievance asked as a weight is gone in about a century - 0.099 by year 300, 0.0001 by
year 600 - and that is right, because nobody carries a grudge for four hundred years.

What does not fade is what a seizure does to how a household behaves afterwards. `EconomyPoliticsFeedback.ts` now carries
both, and they are different objects:

| | what it is | does it decay | what it moves |
|---|---|---|---|
| the memory (`breach`) | what the record still says the crown did to property, halved every thirty years | yes | founding cost, reinvestment, for as long as it lasts |
| the scar (`scar`) | every seizure, summed, capped at two seizures' worth | **no** | founding cost +0.35 a seizure, reinvestment -0.25, what a household keeps -0.15 |

**The rewritten fourth test, and it passes:** a seizure in year 200 leaves the terms different four hundred years later -
founding x1.64 against x1.29 in a world where nothing was seized, and a household keeping x0.67 of its income against x0.82 -
while the grudge itself is worth 0.0001. The scar is capped, so more seizures stop mattering past two.

## 2. Wired into a run

Sixty years, twelve seeds, the pre-industrial band:

| | population at year 60 | poor, mean | firms | treasury |
|---|---|---|---|---|
| politics off | 91 | 19.7% | 2 | 11 gold |
| politics on | 82 | 21.5% | 2 | 13 gold |
| politics on, a seizure in year 20 | 74 | 21.5% | 2 | 10 gold |

A single seizure in year 20 costs the kingdom about a tenth of its people by year 60 (82 to 74 at the median) and two seeds
move; the average poverty is unchanged, and the firms do not move at all, because with two firms in the kingdom the founding
cost is not what stops a third one.

## 3. The throne that is never lost, and the third question

No crown loses the throne in sixty years, on any of twelve seeds. The cause is not elite loyalty, which does fall to 0.32:
it is that the land never concentrates past 45 per cent at the same time, and the challenge needs both for three years
running.

Land is not ours. Speeding up its concentration in our layer to make the test pass would be tuning to the result, so it was
not done. Instead the question goes to Biro and Moos, in the report for them: **does land concentrate in the real game fast
enough that a challenge to the throne is possible inside one king's lifetime?** If not, either the challenge needs a
condition other than land, or the horizon over which a throne is lost is longer than sixty years.

`docs/FOR-BIRO-AND-MOOS-WHAT-THE-MEASUREMENTS-FOUND-2026-12-16.md` now carries it as the third question.

## Files

- `economy/EconomyPoliticsFeedback.ts` - memory and scar, and the four terms.
- `tests/noor-brain-politics-feedback-test.ts` - thirteen checks, the twelve-seed run, and the seizure run.
