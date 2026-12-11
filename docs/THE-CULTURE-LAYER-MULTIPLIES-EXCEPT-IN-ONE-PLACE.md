# The culture layer multiplies in three places and replaces the rules in one, and that one is a cliff

Read from the code, 2026-12-10. No file edited, no number moved.

## What the layer writes and how each is read

| what the layer sets | how the economy reads it |
|---|---|
| thrift | multiplied into each person's thrift |
| trust of strangers | multiplied into the founding draw's chance |
| schooling norm | divides the income bar below which a child goes to school, so a higher norm means more schooling |
| regard for trade, craft and service | **replaces** the choice of sector entirely |

The first three are multipliers: they move a number up or down in proportion, and a small change makes a small
difference. The fourth is a switch. If every regard is exactly 1.0 the model has no opinion and follows its
own sector rules; if any regard differs from 1.0 by any amount at all, the most-regarded sector wins and the
rules are discarded.

The one other place in the economy that reads an opinion this way is the crown's relief, which weights relief
by class when the ruler protects one class more than another. That one multiplies, so it is a nudge, not a
switch.

## What the cliff means

A kingdom whose regard for trade is 0.999 and one whose regard is 0.2 produce the same result: every founder
becomes a maker. There is no gradient between "the model has no opinion" and "trade is never chosen". The only
way for a trading house to appear is for the regard to be exactly neutral, which the culture layer never
produces once it is on, because it sets the regard for trade to 0.55 plus 0.45 times its norms and its norms
are never above 1.0.

## What it means for the decisions

This is the mechanism behind the last two notes, and it is worth naming separately because it is a pattern
someone might want to change: a layer that is meant to nudge behaviour has one seam that overrides behaviour
instead. Making that seam a multiplier would be a change to the model, not a settings choice, and it is Ahmed's
to ask for or not.

Nothing was tuned. This note is a reading of the code.
