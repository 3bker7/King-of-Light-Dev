# Citizens standing jammed at the houses: what happens today, what I changed, and what it reads before and after

Problem three of the three the owner gave on 2026-12-06: citizens cluster and stand jammed
for hours in the narrow gaps between the houses near the water at the palace, and in crowds
elsewhere in the kingdom; he wants personal space and anti-crowding behaviour that also
works in kingdoms that already exist.

Nothing in the mirror was edited. The change is a patch in `patches/crowd-personal-space/`,
the measuring harness is a new file `sandbox-tests/crowd-jam-measure.ts`, and the raw
before/after output is `docs/CROWDING-MEASURED.txt`.

## 1. What actually happens today, measured

The harness builds a kingdom from a seed with the game's own monthly turn and the player's
own build actions, then runs the walking layer at the live rate (one real second = 24 game
seconds, dt clamped at 0.05 as WorldEngine does, a sync every real second, a sample every
0.25 s). It counts the bodies the player can see. A jam is three or more bodies packed
within 1.2 units of each other, all in a dwell state, none of them having moved a net 1.0
units in the previous 8 game minutes, held at least 8 game minutes. A dwell run is one body
standing at one door without leaving.

Two game days on the unpatched mirror:

| kingdom | jam episodes | citizen-game-hours jammed | longest single stand at a door | share of that standing in runs over one game hour |
| --- | --- | --- | --- | --- |
| K1 genesis 4242, one house beside the palace | 3 (1.5/day) | 32.2 = 13.5% of all visible citizen-time | 15.8 game hours | 69.7% |
| K2 4242 + a sea cell + four houses around it | 34 (17/day) | 52.4 = 22.0% | 15.8 game hours | 67.5% |
| K3 fresh kingdom, seed 13 + four houses | 10 (5/day) | 132.7 = 55.6% | 15.6 game hours | 70.0% |
| K4 4242 grown twelve months + four houses | 1 | 1.3 | 15.4 game hours | 84.1% |

Where: house doors first, the palace courtyard second. In K2 the worst single site is house
door 131: 24 episodes, 1,402 citizen-game-minutes, five bodies at a time. In K3 one episode
at house door 131 lasted 898.3 game minutes — fifteen game hours of a family standing on
one doorstep.

How hard they are pushed while they stand: 0.22 to 5.89 world units of displacement per
game minute, against a man about one unit wide. That is the "shoving" the owner sees, and
it never stops while they stand.

### What in the code lets it happen

Four things, in the walking layer (`src/world3d/peopleAgents.ts`):

1. **`assignNextRoutine` calls `exitIndoorAtDoorstep` before it knows where the man is
   going.** Every routine decision pulled a man out of his house and made him visible on
   `homeSpot.doorstep` — one shared logical point per house — whether or not he had
   anywhere to go.
2. **The evening branches then park him there.** `agent.stateTimer = 25 + ... * 25` is
   re-rolled on every decision until the 22:00 sleep, so a household stands on that one
   point for the whole evening: the 15.4-15.8 game hour runs above.
3. **`dwellPointAround` cannot seat a household.** Its one ring of twelve slots on a 0.95
   radius puts neighbours 0.49 units apart, under the 0.85 the slot-claim check requires,
   so a family of five finds no free slot and every member falls back to the shared anchor.
   A doorstep slot also sits 0.85 apart, inside the separation pass's 1.05 personal radius,
   so two men on their own slots shove each other for as long as they stand.
4. **The separation pass is a visual offset only.** It fans bodies out around the shared
   point they logically occupy (up to 2.3 units for a standing crowd), which is why the
   crowd reads as bodies in a narrow gap rather than one stacked figure — and why the
   shoving never ends.

The Dec 5 door-jam fix already gave children, venue visitors and street strollers their own
dwell points. Going home was the path it did not cover, and it is the one that runs every
evening for everybody.

## 2. What I changed

One patch, one file: `patches/crowd-personal-space/peopleAgents.patch` (against
`src/world3d/peopleAgents.ts`). Five changes, each with its reason in the code:

1. `exitIndoorAtDoorstep` moved from every routine decision into `routeAgentTo`, so a man
   is shown at a door only when he actually sets out.
2. Going home goes to his own standing place at his own door (`doorstepDwellPoint`), never
   the shared doorstep point; the police keep their own palace slot.
3. `restAtHomeOrGoInside`: one short stand at his own door (12-24 real seconds = 5-10 game
   minutes), then inside. A WAITING man keeps his plain timer — he is not at home.
4. The dwell-slot search widens its ring before it gives up (radius, 1.6x, 2.3x, twelve
   angles each, every candidate still proven lawful: no water, no corridor pinch, a clear
   step, unclaimed), and a doorstep slot keeps 1.1 units from its neighbour.
5. A child whose doorstep bout is spent goes in, and a man already at his own door who is
   sent home goes in instead of taking a zero-length trip back to the point he stands on.

## 3. Before and after, same kingdoms, and a fresh one

Same harness, same seeds, same kingdoms, same frame rate, patch applied in a scratch copy
(`docs/CROWDING-MEASURED.txt` holds both sides in full):

| kingdom | longest single stand at a door | share of standing in runs over one game hour | citizen-game-hours jammed | shove while standing |
| --- | --- | --- | --- | --- |
| K1 before | 15.8 game hours | 69.7% | 32.2 (13.5%) | 2.11 units/game-min |
| K1 after | 0.7 game hours (42 game min) | 0.0% | 2.2 (2.0%) | 0.46 |
| K2 before | 15.8 | 67.5% | 52.4 (22.0%) | 0.30 |
| K2 after | 0.7 (41 game min) | 0.0% | 1.2 (0.9%) | 0.45 |
| K3 before | 15.6 | 70.0% | 132.7 (55.6%) | 0.22 |
| K3 after | 0.7 (41 game min) | 0.0% | 2.5 (2.2%) | 0.46 |
| K4 before | 15.4 | 84.1% | 1.3 | 5.89 |
| K4 after | 0.7 (42 game min) | 0.0% | 1.5 | 1.34 |

The fresh kingdom is K3 (seed 13, its own founding households, four houses built the way a
player builds them). The kingdom that already exists is K4: twelve months through the
game's own monthly turn, then the same walk layer. Nothing in the patch reads a save, a
map, or a generation step, so it applies to a kingdom already in play: it changes what a
man does when he goes home, not what the kingdom was built as.

A man still stands at his own door — median 2-8 game minutes, longest 42 — because a
doorstep is a place people stand. What is gone is the household standing on one point for
the evening.

## 4. What is still open, and one gate this patch fails

- **`sandbox-tests/dynamic-quality-test.ts` fails one check with this patch**: 18/19, Q7
  (movement is time-based, not frame-count-based) reads ratio30 = 0.86 where the probe
  wants 0.90 (the mirror reads 1.01). The walk is still dt-based and I did not find the
  cause in this run. Do not wire the patch in until that is understood.
- **The palace courtyard is now the main place people gather** (K4: 11.2% of visible time
  there, 0.7% at house doors), in episodes of at most 16.7 game minutes — a normal outing,
  but it is the owner's "crowds elsewhere" and it is his call whether it should thin.
- **Standing inside a corridor pinch survives**: K2 keeps 9.8 citizen-game-hours of it in
  two days, unchanged from 9.6 before the patch. Fishers and children at the sea cell's
  edge, not a household crowd.
- **Children play at their own doorstep in 8-18 game minute bouts all day** (PLAYING is the
  largest share of visible citizen-time after the patch). Life, not a jam, but worth a look.
- The harness measures rendered bodies, because the logical point is not exposed. A
  read-only getter would let a later run separate logical stacking from visual fanning.

## Wrong turns, kept

1. The first jam definition ("standing still within 1.5 units") found 2 episodes while 64%
   of visible time was one household on one doorstep: bodies at a door are shoved, so they
   are never still. The definition now uses dwell state plus net movement.
2. The first dwell-run counter kept runs open across invisibility and invented 16-23 game
   hour stands on the patched side. Fixed, and both sides re-measured.
3. The first shove measure counted working bodies, which walk between field spots by
   design. Restricted to door-standing bodies, both sides re-measured.
4. The first patch let a child stand at his own door for 16 game hours (a zero-length
   "go home" trip). Caught by the dwell-run counter and fixed.

## Q7, the one gate that does not pass: what it is really measuring

`sandbox-tests/dynamic-quality-test.ts` Q7 compares the town's total walked
distance in a seeded morning at 60fps against 30fps and wants 30fps to cover
at least 90% of it. After the crowd patch it reads ratio30 = 0.88 (1.01 on the
mirror). The test was not tuned and its threshold was not moved. Here is what
actually moved.

**1. The metric sums rendered per-frame displacement.** The probe walks the
same body list every frame and adds up `hypot(dx, dz)`. Anything that nudges a
body between frames counts as walking.

**2. On the mirror that sum is already partly shove.** Same-seed probe
(`sandbox-tests/q7-fragility-probe.ts`, both frame rates fed the same
`Math.random` seed), 12 seeds: the mirror's ratio is 1.018 mean, min 0.916,
max 1.188, spread 0.272. The 1.01 in the live test is one draw from that band,
and one of the twelve draws sits 0.016 above the 0.90 edge. The gate's
threshold is inside the mirror's own seed noise.

**3. Why the patch moved it.** `applySeparation` used one radius, 1.05 units,
for everyone. A walking man needs that. Two men standing on their own door
slots do not: at 1.05 they sit inside each other's radius, so each shoves the
other every frame, the pair never settles, and the body vibrates in place.
`q7-jitter-probe.ts` traced one agent for 24 game seconds at 60fps: 92.3 units
of summed "distance", biggest single-frame jump 0.472u, median 0.032u, and its
logical state never changed. A body shaking, not walking. The same agent at
30fps covers 43.4u with identical state.

**4. The correction.** Standing bodies now separate at 0.9 units, walking ones
keep 1.05 (`R_WALKING` / `R_STANDING` in `applySeparation`). Same probe, same
morning: 60fps total distance fell from 268.9u to 142.2u. That 127u was never
travel, it was the separation pass. Shove at a door fell with it (K1 2.11 ->
0.46 u/game-min before the radius change, 1.34 -> 1.22 on K4) and every
crowding number above held (all four kingdoms re-measured after the change:
longest stand still 0.7 game h, no run over an hour, 1-3 jam episodes per
kingdom).

**5. What is left.** 142.2u at 60fps against 125.2u at 30fps is 0.88. What is
left is real walking, so the remaining 12% is either a genuine frame-rate
dependence in the walk itself or the probe averaging 8 different seeds per
frame rate. It is not the crowd patch, and it is not jitter. I have not
settled it, and it should not be closed by lowering the bar.

**Verdict: the patch is sound on the owner's complaint; Q7 is not sound as a
gate on it.** Q7 scores summed rendered displacement, so a fix that reduces
shoving is scored as a movement regression. Either the probe should sum
progress along waypoints instead of per-frame displacement, or Q7 needs a
seed-controlled band. Both are changes to the test, which is Biro's call.

## Is the walk itself frame-dependent? No. (instrumented, same town, same dice)

Probe: `sandbox-tests/walk-probe.ts`. It adds a two-line read-only hook to the
walking layer so every step a body takes is reported as it is taken (the
logical advance, before the separation offset), then runs the Q7 morning
(08:00 -> 08:06, 24 real seconds, live dt clamp) at 60 and 30fps **with the
same Math.random seed for both rates**, and again Q7's own way (different seeds
per rate). Two builds: the unpatched mirror and the patched tree.

| | logical travel 60 | logical 30 | ratio | waypoints reached | rendered 60 | rendered 30 | ratio |
|---|---|---|---|---|---|---|---|
| mirror, same seed, mean of 8 | 186.6u | 187.4u | **1.002** | 21 / 21 | 239.2u | 240.8u | 1.028 (0.916-1.188) |
| patched, same seed, mean of 8 | 84.0u | 84.3u | **0.996** | 7 / 6 | 142.2u | 125.2u | **0.874** (0.873-0.875) |

1. **The walk is time-based, to 0.4%.** Same seed, same town: the distance the
   walking layer actually moves bodies is within 0.4% between 60 and 30fps, on
   both builds, and the number of waypoints completed matches (mirror 21/21;
   patched 7 against 6, with no distance consequence). Nothing in the walk is
   counting frames.
2. **Every wobble in Q7's rendered number is the separation offset.** On the
   mirror, logical travel is flat at 1.002 while the rendered sum swings
   0.916-1.188: the spread is bodies being pushed around their slots, not men
   walking.
3. **What is left after the patch is also the offset.** Rendered 142.2u at
   60fps against 84.0u of walking leaves 58.2u of offset motion at 60fps, and
   41.0u at 30fps. The offset is eased with `k = min(1, dt * 7)` per frame
   toward a target re-chosen every frame, so at 60fps it follows twice as many
   target changes and covers more ground. That is a real, if small,
   frame-rate dependence, and it lives in the visual offset, not in the walk.
   It is ours to report, not something to hide: the patch halved total rendered
   distance (239.2 -> 142.2) but the offset's share of what remains went up
   (22% -> 41%).
4. **The patch changed how much a man walks in a morning, and that is real.**
   Mirror citizens cover 186.6u of walking in the window; patched citizens
   cover 84.0u, spread over more bodies (6 movers -> 8, 31u each -> 10.5u
   each). The reading that fits the rest of the measurements: on the mirror a
   man reaches the doorstep and keeps shuffling for the whole window, while
   with the patch he reaches his own slot and stands. That is the jam the owner
   asked us to remove, and the walking it used to cost is gone with it.

**The one line for Biro:** Q7 should add up the distance the walking layer
moves a body, not the rendered position. Rendered position includes the
separation offset, which is eased per frame and is what makes the ratio move;
the walk itself is frame-independent to 0.4% on both the mirror and the patch.
