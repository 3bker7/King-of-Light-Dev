# The model has a brake, and it is off

Read in the code and measured 2026-12-11, seeds 5 and 13, then the same economy with the population ceiling set to four
hundred and to twelve hundred in scratch copies. Nothing in the working copy was changed.

## What the birth rule checks

A woman between adulthood and forty five, in a household with at least one man, has children at a yearly rate built
from four things: a base rate of 0.45, her household's income per adult raised to minus 0.28, her skill raised to
minus 0.18, her health, and a factor of 0.8 if she lives in town. The rate is capped at 1.2.

It does not check ground, food, houses or work. A household with nowhere to live and nothing to eat has children at the
same rate as one with both.

## The brake that exists

The same file carries a population ceiling, off by default, described as a stand-in for the famine and epidemic the
model does not carry. As the population nears it, births are damped by the sixth power of how close it is.

| | as built | ceiling 400 | ceiling 1,200 |
|---|---|---|---|
| seed 5, population year 120 | 6,705 | 668 | 1,551 |
| seed 13, population year 120 | 15,343 | 736 | 1,716 |
| seed 5, plots year 120 | 1,449 | 148 | 342 |
| seed 13, plots year 120 | 3,512 | 168 | 424 |
| hungry households, year 120 | 0 | 0 | 0 |

## What it says

**A ceiling of four hundred puts the kingdom within a few plots of the game's map.** At a hundred and forty eight and
a hundred and sixty eight plots, against the game's hundred and forty four, the kingdom would very nearly fit the
world it would be wired into.

**The ceiling is soft.** Set at four hundred it delivers six hundred and sixty eight and seven hundred and thirty six,
because the damping only bites as the population closes on it. Set at twelve hundred it delivers about fifteen
hundred. A person setting it should know it overshoots by roughly two thirds.

**Even with a brake, nobody goes hungry.** All three settings report zero hungry households at year 120. The brake
changes the size of the kingdom and nothing else that was measured.

## What it means

The model already has the dial that would make it describe a village, and it is switched off by default. Switching it
on is a settings change in the working copy, so it is not something to do without Ahmed: it is his call, and it is the
first concrete way the scale problem could be closed without touching the birth rule.

Nothing in the working copy was changed and nothing was tuned.
