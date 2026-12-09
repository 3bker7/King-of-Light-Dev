# Patch for Biro: count only living people when the political memory works out who was alive at an event

Status: proposed. NOT applied to any game file. The game's own files are untouched; this is a patch in my own space.

## File
`src/ai/noor-brain/economy/EconomyPolitics.ts`, two functions: the age histogram and the living-share reading.

## Exact change
Both loops walk the whole age array. They now walk only the first n slots, n being the number of living people (`s.k.w.n`). The full change is in `age-living-only.patch` (checks clean against the working copy with `git apply --check`).

## Reason
The age array keeps the leftover ages of people who have died in the slots beyond n. Measured on seed 5, concession side, year 681: 151,637 living, and 164,505 slots with an age above zero in a continuous run (12,868 leftover ages of the dead). After a save and reload only 153,456 slots hold an age (1,819 leftovers), because the saved state does not carry them. So the count of "people alive when an event happened" depended on how many leftovers survived, and a reload changed the standing by about 0.001, which later years amplified (people count differs from year 773 in that pair). The dead were being counted as people who remember a riot or flight.

## Before and after
- Before: two runs of the same program, one reloaded at year 680 and one continuous from 640, split at year 696 (standing 0.426 against 0.425); people count split from year 773.
- After (the same change applied as a zeroing of the dead slots in my own runner copy, not through the patch file itself): a run from the year-640 snapshot straight to 705, against the same run stopped at 680 and reloaded: identical, byte for byte, in every line.
- Size of the effect on the figures, seed 5 concession side, fixed against unfixed, people / standing / towns' weight: year 650 149,570 / 0.392 / 0.746 for both; year 680 153,456 / 0.421 / 0.666 for both; year 696 138,104 / 0.425 against 0.426 / 0.668 for both. Over 640 to 700 the standing differs in the third decimal in a few years; it grows later (see the re-run report).
- The patch file itself, applied with `patch -p1` to a scratch copy of the source (the working copy untouched), then the same test through it: run from the year-640 snapshot straight to 705 against the same run stopped at 680 and reloaded: identical byte for byte. It is also byte-identical to the runner-level zeroing run over the same years (640 to 705). So the patch as written is executed and proven in this window.

## Caveat
The proof covers one seed and one reload window (years 640 to 705). Re-runs with the fix across seeds are still to come.
