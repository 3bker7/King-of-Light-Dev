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
