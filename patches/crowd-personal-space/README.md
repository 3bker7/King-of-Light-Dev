# Personal space at a door — patch

Not applied to the mirror. This folder is my own space; Biro reviews and wires it.

- `peopleAgents.patch` — the change, against `src/world3d/peopleAgents.ts` only. Nothing else in the game is touched.
- The harness that measured it: `sandbox-tests/crowd-jam-measure.ts` (new file, my own).
- The raw before and after: `docs/CROWDING-MEASURED.txt`. The written account: `docs/CROWDING-REPORT.md`.

## What was wrong (measured, not guessed)

A man who goes home is pulled out of his house and stood on the ONE doorstep point his
whole household shares, and the evening re-rolls a 25-50 second timer until the 22:00
sleep. So a family stands stacked on one point, being shoved around it by the separation
pass, for the whole evening. Measured on the unpatched mirror, two game days:

| kingdom | longest single stand at a door | share of door-standing time inside a run over one game hour | citizen-game-hours jammed |
| --- | --- | --- | --- |
| K1 one house beside the palace | 15.8 game hours | 69.7% | 32.2 (13.5% of all visible citizen-time) |
| K2 houses around a water cell | 15.8 game hours | 67.5% | 52.4 (22.0%) |
| K3 fresh kingdom, seed 13 | 15.6 game hours | 70.0% | 132.7 (55.6%) |
| K4 kingdom grown twelve months | 15.4 game hours | 84.1% | 1.3 |

The bodies are also shoved while they stand: 0.22 to 5.89 world units per game minute,
against a man about one unit wide.

## What the patch changes (five things, all in the walking layer)

1. **A man is shown at a door only when he actually sets out.** `exitIndoorAtDoorstep` was
   called on every routine decision, before it was known whether he was going anywhere, so
   a man with nowhere to go was pulled out of his house and stood at the door. It now runs
   inside `routeAgentTo`, the moment a trip begins.
2. **Going home goes to HIS OWN standing place at his own door** (`doorstepDwellPoint`),
   never the shared doorstep point. The police keep their own palace slot.
3. **He stands at his door for one short stretch (12-24 real seconds = 5-10 game minutes)
   and then goes inside.** `restAtHomeOrGoInside` replaces the 25-50 second timer that
   re-rolled until sleep. A WAITING man (a failed path) keeps his plain timer: he is not at
   home, and hiding him indoors would be a lie.
4. **The dwell-slot search widens its ring before it gives up** (radius, 1.6x, 2.3x, twelve
   angles each, every candidate still proven lawful). One ring of twelve slots on a 0.95
   radius puts neighbours 0.49 apart, under the 0.85 a body needs, so a family of five
   found no free slot and every member fell back onto the shared anchor. A doorstep slot
   also now keeps 1.1 units from its neighbour, just outside the separation pass's 1.05
   personal radius, so two men on their own slots stop shoving each other.
5. **A child whose doorstep bout is spent goes IN**, and a man already at his own door who
   is sent home goes in rather than taking a zero-length trip back to the point he is
   standing on. Without this a child stood at his own door for 16 game hours.

## After, on the same kingdoms

| kingdom | longest single stand | share over one game hour | jammed | shove while standing |
| --- | --- | --- | --- | --- |
| K1 | 0.7 game hours (42 game min) | 0.0% | 2.2 citizen-game-hours (2.0%) | 0.46 units per game minute |
| K2 | 0.7 (41 game min) | 0.0% | 1.2 (0.9%) | 0.45 |
| K3 | 0.7 (41 game min) | 0.0% | 2.5 (2.2%) | 0.46 |
| K4 | 0.7 (42 game min) | 0.0% | 1.5 (5.5% of a much smaller visible time) | 1.34 |

A man still stands at his own door: the median stand is 2-8 game minutes, the longest 42,
and each body has its own place there.

## Where I was wrong on the way (kept, not buried)

1. **My first jam definition measured nothing.** "Bodies standing still inside a 1.5-unit
   radius" found 2 episodes while 64% of all visible citizen-time was one household on one
   doorstep: the bodies at a door are shoved around, so they are never still. The measure
   is now "in a dwell state, net movement under 1.0 units in the last 8 game minutes,
   chained within 1.2 units of each other".
2. **My first dwell-run counter invented 16-23 game-hour stands on the patched side**: it
   kept a run open while a body was indoors and invisible. Fixed to close a run when the
   body goes out of sight, and both sides were re-measured with the corrected harness.
3. **My first shove measure counted working bodies**, which walk between field spots by
   design. It is now restricted to bodies standing at a door, and both sides re-measured.
4. **The first patch let a child stand at his own door for 16 game hours**, because "go
   home" from the doorstep was a zero-length trip that landed him back outside. Caught by
   the dwell-run counter, fixed in item 5 above.

## One gate this patch fails, and it is not hidden

`sandbox-tests/dynamic-quality-test.ts` passes 19/19 on the mirror and 18/19 with this
patch. The failing check is Q7, movement is time-based rather than frame-count-based: the
morning distance at 30fps over the 60fps distance reads 0.86 where the probe wants 0.90 or
more (it reads 1.01 on the mirror). The walk itself is still dt-based and I did not find
the cause inside this run: the patched mornings are nearly identical across seeds
(267-270 units at 60fps) where the mirror's varied (232-251), so the probe's ratio now sits
on a fixed set of walkers rather than on the dice. **Do not wire this in until that is
understood**; the crowd numbers above are unaffected by it (they are measured on the same
walking layer, and both sides were run at the same frame rate).

## Still open, measured, not fixed

- **The palace courtyard is now the main gathering place.** In K4 (the grown kingdom) the
  remaining standing is 11.2% of visible time at the palace door and 0.7% at house doors,
  in episodes of at most 16.7 game minutes — a normal leisure outing, not an evening jam.
  Whether the owner wants the courtyard thinned too is his call, not mine to tune.
- **Standing inside a corridor pinch (a sub-two-abreast gap) survives this patch**: K2
  keeps 9.8 citizen-game-hours of it in two game days, unchanged from 9.6 before. The
  bodies are fishers and children at the sea cell's edge, not a household crowd, and they
  deserve their own look.
- **Children play at their own doorstep in 8-18 game minute bouts, repeatedly through the
  day.** After the patch PLAYING is the largest share of visible citizen-time (55% in K1).
  That is life, not a jam, but it is worth the owner's eye.
- The harness reads the walking layer's RENDERED positions (the logical point plus the
  separation offset), because those are what the player sees and the logical point is not
  exposed. A read-only getter for the logical position would let a later run separate the
  two; it is not in this patch.

## Status: safe to review, not yet safe to wire

19/19 was the condition for wiring. It reads 18/19: Q7 (movement, 30fps vs
60fps) = 0.88 against a 0.90 gate. The test was not tuned and the threshold was
not moved.

Q7 sums per-frame rendered displacement, so the separation pass's shove is
counted as walking. On the unpatched mirror the same ratio is 1.018 mean over
12 same-seed runs, min 0.916, max 1.188: the gate's 0.90 edge sits inside the
mirror's own seed noise. This patch first made it worse by leaving two standing
bodies inside the 1.05 walking radius, where they pushed each other every
frame; the patch now separates standing bodies at 0.9 and walking ones at 1.05,
which cut the 60fps morning distance from 268.9u to 142.2u. The 127u removed
was never travel.

Numbers and the full argument: `docs/CROWDING-REPORT.md`, section "Q7". The
wiring decision is Biro's.

Measured after that note, with an instrumented build (`sandbox-tests/walk-probe.ts`,
same town and same dice at both frame rates): the walking layer moves bodies
within 0.4% between 60 and 30fps, on the mirror and on this patch. Q7's ratio
moves because it sums rendered positions, and rendered position includes the
separation offset. See `docs/CROWDING-REPORT.md`, section "Is the walk itself
frame-dependent? No."
