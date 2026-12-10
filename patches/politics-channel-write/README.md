# Patch: let the political channels write into the kingdom (riot first)

Status: measured, not adopted. Applies cleanly to the current `EconomyPolitics.ts` and was run.

## The hole it closes
`politicsYear` reads the kingdom every year and reports a channel: riot, flight, quiet or voice. Nothing in the kingdom responds to any of them. Measured over seven seeds and both arms, a channel fires in 96 to 100 percent of years; seed 7 spends 545 of 1000 years in riot and ends with the landless share unchanged while the model says people are leaving the land every year. See `docs/NOOR-BRAIN-POLITICS-WRITES-NOTHING-2026-12-10.md`.

## What the patch changes (one file, `src/ai/noor-brain/economy/EconomyPolitics.ts`)
1. Two named constants added to `POLITICS`: `riot_gold_loss: 0.05` and `riot_capital_loss: 0.01`.
2. `politicsYear` takes one more option, `write?: boolean`, default off.
3. When `write` is on and the year's channel is `riot`: the crown's gold is multiplied by `1 - riot_gold_loss`, every firm's capital and every household's capital by `1 - riot_capital_loss`.

Before: a riot year changed nothing outside the political record.
After: a riot year takes a twentieth of the crown's gold and a hundredth of the capital.

## Why the switch, and who sets it
The player's crown is the player's to answer: the only write the politics layer has today is the player's answer to a crisis, and that stays true. So the write is off unless the caller passes `write: true`, and the caller should pass it only where the model runs the crown (kingdoms the model controls, and subjects). Do not switch it on for a kingdom whose ruler is the player.

## The number is yours to set
The model cannot be used to pick the size. Cutting the write to a fifth of its size moved the population further on one seed and less on two others, because a small early difference decides which households exist four hundred years later. See `docs/NOOR-BRAIN-RIOT-WRITE-SIZING-2026-12-10.md`. The constants are therefore named at the top of the file for you to set, and the mechanism, not the number, is what the measurement supports.

## Measured with the probe that produced the patch (my runner, not the game)
Seeds 7, 5 and 13 to year 400: the two paths split from the first riot year and end 5.5 percent up, 15.6 percent down and 42 percent down in people with the larger sizes used in the first probe. With the sizes in this patch, seed 7 ends 19.4 percent up, seed 5 24.0 percent down, seed 13 17.0 percent down.

## How to check it
`git apply patches/politics-channel-write/politics-channel-write.patch` from the repo root. It was applied and run here: with `write` off, 120 years of seed 7 end with 913 people and 33.24 in the crown's gold; with `write` on, 896 people and 51.47 (the channel sequence itself changes, so the comparison is a path difference, not a saving).

## Checked for type errors
The patched file type-checks clean in a project-wide `tsc --noEmit` (no diagnostics mentioning it), and the run above was repeated after the check.

## What it does not do
No write for flight, quiet or voice yet. Flight is the next one worth building, because a channel that says people are leaving the land should move people off the land.
