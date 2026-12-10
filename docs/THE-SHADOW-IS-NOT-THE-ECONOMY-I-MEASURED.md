# The game's shadow is not the economy my notes measured, and after year 120 it stops advancing

Measured 2026-12-10 by reading the game's single door into the economy and by running the economy
exactly as that door runs it. No file edited, no number moved.

This corrects the note "What the game actually runs" in one place and strengthens it in another. The
horizon finding stands: the shadow stops at a hundred and twenty years. What was wrong is the claim
that the shadow is the economy my other notes run in a second mode. It is not. It is a third thing.

## The settings the game passes

The door builds the economy with one setting: the seed. Nothing else. The world's brakes, the soil
tape and the political layer are all absent, so the shadow runs with the brakes off (their default),
no soil depletion, and no politics. Every measurement in every other note of mine passes the brakes on
and the soil tape, and the political notes add the political layer on top. So the economy I have been
measuring for two weeks is not the one the game runs, even before the horizon is considered.

The difference is not cosmetic. Same seeds, same hundred and twenty years, side by side:

| year 120 | the game's shadow (bare settings) | my notes' shadow-mode runs (brakes on, soil tape) |
|---|---|---|
| seed 5, people | 6,705 | 8,243 |
| seed 5, workshops | 108 | 165 |
| seed 13, people | 15,343 | 12,843 |
| seed 13, workshops | 444 | 110 |

On one kingdom the bare settings give a third fewer workshops; on the other, four times as many. The
population moves the other way on one seed and the same way on the other. This is the same
non-monotone behaviour every other note has reported, now between two settings sets rather than two
parameter values.

The bare shadow also concentrates wealth faster than anything in my notes: the richest class reaches
49 percent of households on seed 5 and 39 percent on seed 13 by year 120, with a wealth inequality
reading of 0.42 and 0.40. My notes' runs do not reach that inside the window.

## After year 120 the shadow does not hand back. It freezes

The note "The shadow stops before the years that matter" said the shadow hands back at year 120. That
was my reading of the code and it is wrong in an important way. There is no handback. When the
player's calendar passes the hundred and twentieth year, the door sees the target beyond its bound and
returns the record it already has, unchanged, for every year after that. The shadow is not handed to
the town; it simply stops moving, permanently, at its year-120 snapshot.

So a player who plays a long game sees an economy that is exactly the same at year 400 as at year 120.
Nothing degrades and nothing grows. It is a still picture, not a background.

Two more facts about the door, both read from the code and neither measured here:

- The shadow keeps no state in the save. On every restore it builds a fresh economy from the seed and
  replays it from year one up to the target, ten years at a time. So the record is deterministic and
  exact, and the price is that the work is redone from scratch rather than carried forward.
- Nothing the shadow computes ever reaches the game's gold, the citizens' wealth or the population.
  That part of the earlier note was right.

## What this means for the decision in front of the owner

The three ways out of the hundred-and-twenty-year limit were put to the owner as a choice about
horizon. This note adds a fourth thing that is not a horizon problem: the game runs the economy with
the brakes off and without the soil, which is a different world from the one every balance finding of
the last two weeks describes. Extending the horizon alone would extend the wrong settings unless the
settings are passed too.

I am not choosing. But the honest summary of where the model stands is now: the measured world and
the played world differ in horizon, in settings, and in whether the political layer exists at all.
Those three are separable and each is the owner's call.

## What I did not do

No file edited, no number moved, no gate loosened. Both columns are the unchanged model; the only
difference is which settings the door passes.
