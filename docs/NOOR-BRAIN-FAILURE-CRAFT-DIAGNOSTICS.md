# A man's failures, a trade learned and forgotten, and better diagnostics

New files: `Failure.ts`, `Craft.ts`, `Diagnostics.ts`, `tests/noor-brain-failure-craft-test.ts` (18 checks, 17 count as pass plus a finding line; see below). No existing file touched.
EVERY NUMBER IN THE THREE FILES IS A STARTING VALUE, a design choice, not a result. The suggestions came from outside research that was not run
against this game; I have tested only what is listed under "Measured".

## 1. Failure memory (`Failure.ts`)
A short rolling record per man (8 items) of what failed for him: a place, a trade, a road. It is only his own record: no neighbour's failure
enters it. A failure is worth a third when it happens and fades with a half-life of 2 years for a man of middle curiosity (cautious 3 years,
curious 1 year). A man steers clear of a thing once the remembered weight reaches 0.9, which three fresh failures reach. Sources: Kahneman &
Tversky 1979 (bad outcomes weigh heavily), Ebbinghaus 1885 and Wixted & Ebbesen 1991 (forgetting). The fading is what stops him avoiding
something that has since got better.

Measured (unit checks): two failures do not make him avoid; three do; another place or kind is unaffected; after two years he no longer
avoids it; a cautious man stays away 168 days after three failures against 57 days for a curious one; the record never exceeds 8.

**Not measured, and the honest result:** in a 200-man town over 20 years, 30 seeds, the memory vetoed 0 moves and 0 men went back to a place
they had failed in, with it on or off. With the Life rules as they are, a man who leaves a place never has a reason to go back, so there is
nothing for the memory to block yet. The check I first wrote (that moves into failed places fall to zero) passed only because both runs were
zero, so I replaced it with a statement of exactly that. It needs a source of failure inside a man's own life (a bad year, sickness, a
loss) before the town can show it work. Wiring: stack-only.

## 2. Skill that goes both ways (`Craft.ts`)
A year teaches the trade's own figure, slower near the top, 1.6 times faster under a master, 0.3 times for a man past forty-five. Months away
from the trade fade him by 0.10 of his skill per idle year, never below 40% of his peak. Sources: Newell & Rosenbloom 1981 (power law of
practice), Lave & Wenger 1991 and Smith 1776 (apprenticeship), Arthur et al. 1998 (skill decay), Ebbinghaus 1885 (relearning is cheaper).

Measured (unit checks): after five years an apprentice stands at 0.63 against 0.46 learning alone; the first year's climb is +0.084 and the
sixteenth's +0.022; three years away takes a man from 0.95 to 0.69; thirty idle years never go below the floor; an old man learns slower.
**Not shown in a town:** in 30 towns, no man's skill fell in any year, because a journey of a third of a year costs less than a year in the
trade teaches. Fading needs a long absence (illness, a long journey, a changed trade), which the town does not yet have. The harness replaces
Life's own skill line with this one; wiring that for real means replacing that one line, so it is stack-only.

## 3. Diagnostics (`Diagnostics.ts`)
Trade entropy and active trades; cascade ratio; reversal share (a man going A, B, A); deadlock share (no change in money, place or activity
over a three-year window); and a spread over seeds with a "is the gap larger than twice its standard error" test.

Measured over 30 seeds, 200 men, 20 years: trade entropy 0.98 (range 0.97 to 0.99), all 15 trades active every time; reversals 0%;
deadlock share 12% (range 9% to 16%), far under the 60% frozen flag; skill mean 0.87. Moves between seeds: first-year moves 119 (sd 6.8).

Honest limits:
- **Entropy and active trades are not a collapse test here.** The harness hands trades out almost evenly, so a high entropy says the harness
  starts varied, not that the town keeps trades varied.
- **The cascade ratio reads 1.00 only because almost every move is in the first year** (119 first-year moves against 0.1 a year after), so
  there is nothing to read. It is not a herding result; the movement test holds that measure.
- **Reversals are 0 for the same reason**: nobody moves twice.
- Three seeds versus thirty: the spread across seeds of first-year moves is 6.8, about 6%. Gaps below that between two runs would be noise.
  The seed test is the part of the outside advice I can confirm as useful, and it is now in the diagnostics.
