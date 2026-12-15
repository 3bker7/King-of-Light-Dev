# The one gate that stops growth is a vacant paid seat, and the growth rate itself is linear

**What the kingdom is made of, first line as the rule says:** the game's own fresh state, which already carries eight house
units, a mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a well, a farm and a sea. The plain reading
adds a well, a sea, a farm and a house on four of those plots and takes fifteen per cent.

**Units:** one tick is 24 game seconds, one game day is 3,600 ticks, the offline path simulates at most 90 real hours per
call and the game counts one real hour as one game day, so one step is 90 game days and four steps are one game year.

## The rule, read out of the engine

`processDayRolloverPeople` in the game's own people module moves the population by two people a day, and it does so only
when all three of these hold:

1. satisfaction is at least **60**;
2. housing capacity (houses x **5** people) is **greater than** the population;
3. the number of employed adults is **less than** the number of job seats.

Otherwise nothing happens; and if satisfaction falls below **35**, the population falls by two a day instead.

## Which of the three is actually holding, measured

The probe now prints all three, read from the engine's own functions, at every step.

**Plain village, seed 4242:** satisfaction 94, 94, 85; employed adults 10, 10, 12; job seats 10, 10, 12; houses 8,
capacity 40; population 18, 18, 30. **Employed equals seats exactly at every step**, so the third condition fails whenever
the village is full. Satisfaction is far above its gate, and capacity is above the population until the population reaches
forty.

**Raise housing alone.** With twelve extra house units in the second slot of the crown's own plots, capacity goes 40 to 75
and nothing else changes. Population: 22, 22, 22, 22, 22, 22, 22, 29 over the first two game years, against 18 to 30 on the
plain village. **Housing capacity alone does not move the ceiling.**

**Raise housing and seats together.** Converting the crown's six non-labour buildings (mosque, mill, palace, diamond shop,
signal tower, wheat farm) into shops with a house above each: capacity 65, job seats 9 to 15, population 20, 20, 20, 34, 33,
32, 29, 26. Again **employed equals seats at every step**, and the population does not climb toward the new capacity.

**So the binding condition is the vacant paid seat.** The kingdom can only grow while a seat stands empty, and a seat is
filled the day it is built.

## The second half, which matters as much

Even with the gate open, growth is **two people per day**: at most 730 a game year, and that only with an empty seat and
spare housing every single day. From forty people, a hundred thousand is 49,980 days, which is **137 game years**. The
model has no compounding path to a large kingdom; it has a linear one, and the ceiling of the linear one is the number of
paid seats the crown ever builds.

That is why every construction tested settles in the same band. The village is not being held down by money, by food or by
satisfaction; it is held down by the number of buildings that employ somebody, and by a growth rate that adds people instead
of multiplying them.

## What this does not establish yet

**The six-seed test of raising seats alone is not run.** Two single-seed tests are above; the certification set on a
seat-heavy village is the next measurement, and until it is run this note is a finding about the rule and about two seeds,
not a certification result.
