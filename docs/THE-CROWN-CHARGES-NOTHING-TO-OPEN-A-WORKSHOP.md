# The crown charges nothing to open a workshop in the played world

Read from the code and checked against the runs, 2026-12-10. No file edited, no number moved.

## What the code says

The economy has a fee for opening a workshop, and the crown's purse is credited with it when it is
charged. The default value of that fee is zero. It is a switch a ruler can turn on, and nothing in the game's
path turns it on: the game builds the economy with a seed and no ruler, so the fee stays at zero.

## What that means in the runs

Across a hundred and twenty years, at least 553 workshops opened on seed 5 and 1,005 on seed 13 (the note on
the gate counted them), and the crown's purse received nothing for any of them. Every coin in the crown's
purse in those runs came from tax, from the estate of a household that died out, or from the purse of a man
who died with no heir. None came from a workshop opening.

So the gate to opening a workshop is exactly two things in the played world: the coin in the founder's own
purse, and his skill. The crown is not a party to it, takes nothing, and grants nothing.

## Why it is worth writing down

The founding gate is the single mechanism that decides how large the owning layer gets, and the fee is the
one lever that would let a ruler tax entry. It is at zero, and a reader of the balance notes would otherwise
assume the crown takes a cut of every workshop that opens. It does not.

Whether the fee should be zero is a design choice, not a measurement. It is one number, it is already
wired, and turning it on is a ruler's decision rather than a change to the model.

Nothing was tuned. This note is a reading of the code plus the opening counts already measured.
