# The kingdom grows two people an hour, and can fill the whole map in one game year

Computed 2026-12-12 from the game's growth rule and its grid, following from the note that a farm feeds a hundred and
twenty people while the kingdom starts with fifty.

## The rule

The population rises by **two at a day rollover**, and only when all three of these hold: the kingdom's satisfaction is
at least sixty, there is housing room, and there is a job seat nobody is sitting in. It falls by two when satisfaction
drops below thirty-five, or by one if a clinic stands.

A game day is one real hour, so the rule reads: **two people an hour of play, when the kingdom is content and has work
and houses for them.**

## What that does to the sizes in the earlier notes

| from | to | game days | real hours of play |
|---|---|---|---|
| 50 (the opening) | 120 (what one farm feeds) | 35 | 35 |
| 120 | 240 (what one farm, mill and bakery feed) | 60 | 60 |
| 50 | 720, the most the twelve by twelve map can house | 335 | 335, about a game year |

The map holds a hundred and forty-four plots and a house holds five people, so seven hundred and twenty is the ceiling if
every plot were a house: the true ceiling is lower, because the palace, the wells and the workshops take plots too.

## What it says

**The kingdom catches up with its buildings inside a day and a half of play.** The farm that is two and a half times
too big on the day it is built is exactly the right size thirty-five real hours later, and the player's problem is not a
surplus but a queue of people waiting for houses and work.

**So the game's population clock runs at the same pace as its building clock**, both in hours of play. That is why the
buildings can be sized in tens of people: the town grows by two an hour until it fills the map.

**And the whole map is fillable in one game year of play.** There is no long-run in the game's demography: the kingdom
reaches its ceiling in about fifteen real days of continuous play, and after that the population is a constant that only
satisfaction and housing can move.

## What it means for the wiring

The model's population moves in generations and its measured deaths run from eight hundred to fifteen thousand people
depending on the mortality layer; the game's moves in a queue of two an hour. **A model that reasons about a kingdom's
future over years has nothing to reason about in a game whose kingdom is full in a fortnight**: the two need a shared
clock before any of the model's long-run behaviour can mean anything in the game.

Nothing in the working copy was changed and nothing was tuned.
