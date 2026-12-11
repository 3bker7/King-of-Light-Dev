# Why two levers are dead

Measured 2026-12-11 on the economy built the way the game builds it, seed 5, with the ruler's favouritism set to nothing,
to a half and to the whole, and the tax actually collected read out of the ledger for year 120. Nothing in the working copy
was changed.

## What the ledger says

| favouritism | the society the engine was handed | tax collected in year 120 | the crown's purse |
|---|---|---|---|
| 0.0 | 0.0 | 255 | 748 |
| 0.5 | 0.5 | 255 | 748 |
| 1.0 | 1.0 | 255 | 748 |

The setting reaches the engine: the kingdom reports the value it was given. The tax collected does not move by a single
coin.

## What the code says it should do

The tax step reads the setting and, when it is above zero, finds the households above the ninth decile of income and cuts
their rate by that share. At a whole, the richest tenth would pay nothing.

## The likely reason it does not happen

The check runs against a stored household income array, and the tax itself is computed from a different one built a few
lines earlier. If the stored array is still empty or zero at the moment of the check, the ninth decile is zero and no
household is ever above it, so the branch selects nobody and the lever does nothing. That is consistent with everything
measured: the setting arrives, the tax is unchanged to the coin, and the same income read from the other array differs by
the full amount.

I have not confirmed that this is the mechanism; what is confirmed is that the lever is dead and that it is dead because
of where the code reads, not because the ruler's choice is small.

## The other dead lever

Forbidding movement changes nothing because movement only happens when the town wage beats the farm wage by a margin. The
farm wage is pinned at four and the town wage ends at three, so nobody wants to move, and forbidding a thing nobody does
changes nothing.

## What it says

**One dead lever is a bug and the other is a consequence.** Favouritism should change the tax and does not; forbidding
movement changes nothing because the kingdom has already stopped moving for a different reason, the farm wage ceiling.

**Both would look broken to a player.** A ruler who lowers the tax on the rich and sees no change, or forbids movement and
sees no change, learns that his panel lies.

## What it means

If the ruler's levers are ever put in front of a player, favouritism needs fixing before it is shown and movement needs to
be either removed or made meaningful by letting the town wage win somewhere.

Neither is a change I can make: one is a defect in the model's own code and the other depends on the farm wage ceiling
already recorded as decision twelve.

Nothing in the working copy was changed and nothing was tuned.
