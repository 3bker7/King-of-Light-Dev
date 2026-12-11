# Nobody in a standalone run has a name

Measured 2026-12-11, seeds 5 and 13, a hundred and twenty years, **with the model's own mortality on**, reading the
identity the model keeps beside every person. Arrays checked against the roster.

## The identity

| year 120 | seed 5 | seed 13 |
|---|---|---|
| people | 803 | 1,458 |
| distinct identities among them | **1** | **1** |
| what that identity is | −1 | −1 |

Every person in the kingdom carries −1 where his name should be. The array is an integer array of the right size and
every slot in it is −1.

## Why a buyer could not be followed

I tried to answer the obvious question, whether the household that bought ground in year 101 was better off ten years
later, and the run could not answer it:

- of 71 people who bought ground in year 101 on seed 5, **0** could be found again in year 111 by their position, because
  the model compacts its people when somebody dies and position 41 becomes a different man;
- of 121 buyers on seed 13, 0 could be found that way;
- matching by identity is impossible, because there is only one identity and everybody has it.

## What it says

**The model has no way to follow a person through time on its own.** It is built to be handed names by the game: the
bridge file says it in its first line, "one man, one id, both sides", and it keeps a list of the people the game owes an
id to. Until the game names them, nobody is anybody.

**That is a limit on this series, not a defect in the model.** Every person-level number in it is a cross-section: the
top tenth by ground at year 120 holds 86.7 and 87.0 percent of it, and that statement is about positions at one moment,
which is what the run can support. Nothing longitudinal has been measured anywhere in this series, and this is why.

## What it means for the wiring

The game must supply the identity, and the bridge already has the shape for it. Any question of the form "did this
household do better because it did X" needs the bridge attached, and it has not been.

Nothing in the working copy was changed and nothing was tuned.
