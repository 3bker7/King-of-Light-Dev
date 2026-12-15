# For Biro and Moos: what stops the kingdom from growing, and what would let it

**What the kingdom is made of, first line as the rule says:** the game's own fresh state. It already carries eight house
units, a mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a well, a farm and a sea, and six neutral
villages on the same grid. Every reading below adds a well, a sea, a farm and a house on four of those plots and takes
fifteen per cent, except where it says otherwise.

**Units:** one tick is 24 game seconds, one game day is 3,600 ticks, the offline path simulates at most 90 real hours per
call and the game counts one real hour as one game day, so one step of the measurement is 90 game days and four steps are
one game year.

## The rule, quoted from the game's own function

`processDayRolloverPeople` in the people module moves the population by `POPULATION_CHANGE_STEP` (two people) each day
rollover, and only when all three hold:

- `satisfaction >= GROWTH_SATISFACTION_MIN` (60);
- `getHouseCapacity(cubes) > population`, where capacity is house units x `HOUSE_CAPACITY` (5);
- `employedAdults < jobSeats`, where job seats are the sum of `THEMES[theme].workers` over the crown's own cubes.

If satisfaction falls below `SHRINK_SATISFACTION_BELOW` (35), the population falls by two a day instead.

## The evidence, measured from the engine's own functions at every step

The probe prints satisfaction, employed adults, job seats, house units and capacity at every step, computed by calling
`computeNeedsAndSatisfaction` and `computeEmploymentCounts`.

**Plain village, seed 4242:** satisfaction 94, 94, 85; employed 10, 10, 12; job seats 10, 10, 12; capacity 40; population
18, 18, 30. Employed equals seats at every step.

**The cleanest test, villages joined:** six neutral villages are on the grid, and a village joins when it is adjacent to
owned land and reputation is at least `VILLAGE_JOIN_MIN_REPUTATION` (55) for `VILLAGE_JOIN_REQUIRED_DAYS` (2) days. On
joining, the cube becomes the crown's with a house in both slots, so each village adds ten of capacity. Giving the crown a
plot beside each village and reputation 60, two villages joined inside the first step and capacity rose to 50. Then, for
seven steps and one and three quarter game years: **satisfaction 62 to 85, capacity 50 against a population of 22, job
seats 10 to 15 with employed equal to seats every time, and the population did not move at all.** Two of the three
conditions were satisfied throughout; the third, a vacant seat, never was.

## The five tests

| construction | capacity | what changed | ceiling reached |
|---|---|---|---|
| plain village | 40 | nothing | 40 |
| with an employer (private shop + crown cafe) | 40 | two paid posts | 51 |
| richer village (2 wells, 2 seas, 2 farms, 3 houses, shop, cafe, 25% take) | 40 to 65 | more of everything | 41 |
| housing only (twelve extra house units) | 75 | capacity alone | 22, flat |
| housing and seats (six shops with a house above each) | 65 | capacity and seats | 34 |

**Three constructions, eighteen seed-readings, then two more constructions: the population always settles between 14 and 51
and never grows.** Raising capacity alone leaves it flat. Raising capacity and seats together leaves it flat or lower,
because a seat is filled the day it is built.

## The village path, and what it does and does not do

It is real, it works, and it is not a route to a large kingdom by itself. Each joining village adds ten of housing
capacity and no people. The people still have to be added by the daily growth rule, which is gated on a vacant seat. So the
village path raises the ceiling and does not fill it.

## The second wall: the rate

Even with the gate open every day, growth is **two people a day**, which is at most 730 a game year, and it is additive, not
proportional. From forty people:

- to reach a hundred thousand at that rate takes **137 game years** of perfect conditions;
- to reach it in twenty game years needs **48 per cent a year**;
- in a hundred game years, **8 per cent a year**.

A real birth rate is a few per cent a year. So a kingdom can reach a large number only by compounding over a long horizon,
and this model has no compounding at all.

## The recommendation, as a rule and not a number

1. **Growth proportional to the people already there.** Replace the fixed two-a-day step with a birth rate applied to the
   population, so that a larger kingdom grows faster and the curve can compound. The rate itself is Biro's and Moos's to
   choose; the point is the shape, not the constant.
2. **Housing and work follow the people, not the people follow the buildings.** Today the population is pulled to the
   building count, and the buildings are only ever built by the player by hand. A kingdom that is meant to reach a hundred
   thousand needs its housing and its paid work to be created in response to a growing population, or the two will keep
   holding each other still exactly as measured here.
3. **Keep the vacant-seat condition, but let it be satisfiable.** The condition itself is sound: it stops people arriving
   with nothing to do. What is missing is anything that creates seats in response to demand.

**The decision is Biro's and Moos's.** Nothing in the game was changed for this note; every dial used here lives in a
measurement file of mine, and the game's own files were read, not edited.
