# Why the model's kingdom does not grow: most of its people live in no household

16 December 2026. This note follows `docs/NOOR-BRAIN-GROWTH-CORRECTION-2026-12-16.md`, which showed that the birth rule
was refusing normal families and that the corrected rule refuses almost nothing. The question left there was: if the gate
is not stopping growth, what is? This is the measurement of that question.

## What was read

`economy/EconomyHouseholdFormation.ts` reads the marriage funnel out of the town the model already simulates: people of
marriage age by sex, who is married, how many households hold a wife of child-bearing age (the only place a birth can
happen), how long those households have stood, and how many people live in no household at all.

## What it found

`runKingdom`, forty people, hardship on, seed 7 and seed 3:

| run | people | households | couples with a wife 16-45 | couples per hundred people | people in no household |
|---|---|---|---|---|---|
| 40 years, seed 7 | 31 | 3 | 1 | 3.2 | 25 |
| 40 years, seed 3 | 60 | 12 | 4 | 6.7 | 20 |
| 100 years, seed 3 | 30 | 4 | 3 | 10.0 | 9 |

The town is not short of people, and it is not short of coin: the income reading put its households well above their own
keep. It is short of households. In the first row, twenty-five of thirty-one people live outside any formed household, and
the whole town holds one couple that could produce a child.

## What that means

A birth rate is not a property of a population; it is a property of the couples inside it. A kingdom with sixty people and
four couples cannot produce the births of a kingdom with sixty people and twelve couples, and no rule written at the level
of the kingdom - not a rate, not a gate, not relief - can change that. The growth question is therefore a household
formation question: why the town keeps its people unattached, and what makes a man and a woman form a household that
lasts through the child-bearing years.

## What the next measurement is

The formation side of the model itself: how many men of marriage age are refused a household, and by what - the bridewealth
owed to her house, the courtship's own conditions, the household rule that a man must be able to keep a wife, or the
household dissolving after it forms. The model already simulates all four; what it has never done is count which one is
turning people away.
