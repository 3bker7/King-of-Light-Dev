# Noor Al-Shaab: every run and everything the model explains, compiled for outside analysis

Compiled 7 December 2026. This is a compilation, not a plan and not a proposal. It says what the
model is, what was built, what each run measured, and what is still open. It carries no game
source code: every mechanism is described in words, and every number is one a run printed.

Nothing here is tuned to look good. Failures are kept, wrong turns are named as wrong turns, and
where a number is a design choice rather than a measurement, it says so in the sentence that
carries it.

---

## 0. How to read this, and where every run lives

A run is identified by the commit it landed in, its seed or seeds, the settings it ran under, and
its horizon. Where a recording is in the repository, the file is named. Two things to know before
the numbers:

* **The kingdom is the model; the crown is the player.** The model never decides for a player's
  ruler. It measures, it reads, it advises. Every automatic decision described here belongs to
  subjects, to households, or to kingdoms nobody is playing.
* **Money is exact.** Every settlement in the model moves value to the silver, and gold is
  conserved across every run unless a run says otherwise. When a run reports gold starting and
  ending at the same figure, that is a conservation check, not a coincidence.

The runs behind this file:

| run | commit | seeds | settings | horizon | recording |
|---|---|---|---|---|---|
| poverty before any change | before the duty patch | 6 | honest counter, fresh kingdom | 36 months | ECONOMY-ROUND-EIGHT-REPORT.md |
| the crown's share of the shop | 47d3869, 78bc58c | 6 | frozen trading kingdom, no wages | 36 months | CROWN-SHOP-SHARE-MEASURED.txt |
| three sides, monthly pay | 30d497a | 6 | none / duty / duty + monthly wages | 36 months | THREE-SIDES-MEASURED.txt |
| who pays | 8428809 | 6 | duty in place | 36 months | WHO-PAYS-MEASURED.txt |
| three sides, daily pay | ebf15c0 | 6 | none / duty / duty + daily wages (the default) | 36 months | DAILY-PAY-MEASURED.txt |
| the duty remainder across a save | ebf15c0 | none | ten seller shares, saved and reloaded | 10 shares | patches/crown-market-duty |
| the advisor before and after | 26f6845, 966ce87 | game's own day path | 1,080 days before, 90 days after | 90 days | patches/daily-advisor |
| the advisor wired into the state | 203dfdb | 4242 | the real day path, one minute at a time | 34 consecutive days | sandbox-tests/daily-advisor-proof.ts |
| crowding before and after | 6066b8c, f925326 | 4242 and others | four kingdoms, live walk rate | 2 game days each | CROWDING-MEASURED.txt |
| politics, fourteen kingdoms | 62e4dce, e3ad83e | 7 seeds, two sides | one difference: how a townsmen crisis is answered | 1,000 years each | NOOR-BRAIN-POLITICS-SWEEP-1000.md |
| the crown's money account | 78350e8, 41eab22, bb72dc5 | 7, 4242 | both sides, every money movement recorded | 600 years each | NOOR-BRAIN-POLITICS-SWEEP-1000.md |

---

## 1. What the model is, in one page

A kingdom of households. Each household holds people, ground, a purse and a trade. Each year the
world moves: the harvest comes in, grain is priced, households eat or go hungry, the poor sell
ground and the landless claim a homestead, the crown taxes what households earn above a
threshold and spends relief on the poor, wages are settled for the crown's own crews, and people
are born, marry, age and die. A thousand such years is a run.

Three layers sit on top of that world.

**The economy layer** prices food, holds or releases the brakes (famine, crowding, tired land, a
technology frontier), and lets firms compete. Its numbers are mostly authored, and each authored
number is marked as authored where someone will read it.

**The politics layer** reads the world and never writes to it. Each year it reads adults, each
household's income against its need, its ground, its schooling and the kingdom's hungry count, and
from those it produces the crown's standing, the great houses' loyalty, and four channels through
which the kingdom's unhappiness shows: riot, flight, voice and quiet. It also runs the townsmen,
who are a different grievance with their own route to a crisis.

**The neighbours** are three kingdoms next door, each with a strength, a distance and a greed. They
read how dear grain is, how thin the granary is and how many people the crown has, and they demand,
raid, trade or fall quiet.

The crown, which is the player, is told what is binding and what each answer would cost. It is
never told what to do.

---

## 2. The kingdom's money, and the poverty measurement

**The measurement that matters.** Poverty is read on what this project calls the honest counter:
every income a citizen has counts normally, and the crown's wage counts only at the amount
actually paid, with arrears counting as nothing. The band the owner set for a healthy kingdom is
66 to 72 per cent of adults below the poverty line, run until the figure settles. It is a target
on that counter only.

**Before anything was changed**, on six seeds and thirty-six months on a fresh kingdom, the honest
counter read 86, 67, 100, 50, 78 and 89 per cent: a mean of 78. The kingdoms in those runs held
five to nine people and emptied by year six to nine. That is the baseline every later number is
compared against, and it is a kingdom that is dying, not a kingdom that is poor.

**The crown's recurring revenue.** The model had no recurring crown income from private trade. A
duty was added: ten per cent of the seller's share of a private sale, which is seven per cent of
the ticket. The ten per cent is an authored design choice anchored on the classical tithe on
trade, not a tuned number. It accrues in silver because a tenth of a two-gold sale is a fifth of a
gold, and a duty counted in whole gold rounds to nothing.

**The duty measured, both ways, on the same frozen kingdom.** The harness builds one privately
owned shop and one crown cafe on empty ground, stocks them, seats a worker in each and gives the
adults forty gold each; everything after that is the game's own monthly turn. Six seeds,
thirty-six months, three sides:

| side | poverty settled | crown takings | treasury at the end |
|---|---|---|---|
| no duty, no crown wages | 87.7 % | 224 | 1,098 to 1,474 |
| duty alone | 91.5 % | 298 | 1,079 to 1,323 |
| duty with crown wages | 48.4 % | 881 | 583 to 1,028 |

The duty alone does not lift anyone out of poverty: 91.5 against 87.7 is a difference inside the
noise of a kingdom that is dying anyway. What the duty does is fund the crown well enough that
wages become payable at all. Gold is conserved start to end in every run.

**The correction that matters most in this document.** The 48.4 figure was measured with the
crown paying wages monthly, because that harness only ever ran a month and never a day. The game's
default is daily pay, settled each day. Re-measured with the game's own daily settlement in the
same harness, on the same seeds and the same kingdom:

| side | poverty settled |
|---|---|
| no duty, no wages | 87.7 % (unchanged, so the harness is the same harness) |
| no duty, daily wages | 53.4 % |
| duty alone | 91.5 % (unchanged) |
| duty with monthly wages | 48.4 % (the old number) |
| duty with daily wages, the default path | **59.7 %** |

So the number to use for the live game is 59.7, not 48.4. Wages are the expensive half: paying
them lifts poverty thirty-four points over the no-wage reference, and the duty's job is to fund
them. Both figures sit outside the 66 to 72 band, so the band question is open either way, but
the gap to it is 6.3 points on the default path rather than 17.6.

**What that measurement does not do.** It calls the day's wage settlement and then the month's
books; it does not run the game's whole day, so anything else a day does to a purse is outside it.
The direction of that error is unknown.

---

## 3. Who actually pays

The owner's claim, in his words: the taxes fall on the unemployed, children and pensioners.
Counted on the frozen kingdom with the duty in place, six runs, every charge recorded against the
person who paid it:

| group | people | palace charges | duty paid | per person |
|---|---|---|---|---|
| wage earners | 12 | 139 | 9 | 12.33 |
| unemployed adults | 12 | 126 | 11 | 11.42 |
| pensioners | 14 | 442 | 64 | 36.14 |
| business owners | 3 | 125 | 0 | 41.67 |
| children | 0 | 0 | 0 | 0 |

Read plainly: pensioners carry three times the per-person burden of a wage earner, and business
owners carry the most per person but pay no duty at all. Children pay nothing. The claim is
partly right and partly wrong, and the numbers say which part.

---

## 4. What the shop actually does

The shop's own books were silent for a long time. The cause was found and fixed: the ledger
recorded thirteen gold a month of sales against eight units leaving the shelf, and one branch, the
leisure side, was not wired at all because of a name error inside that function. After the fix the
ledger and the shelf agree, and the leisure branch is named as still unwired rather than quietly
counted as zero.

A caution this project learned three times in one night and wrote down: an empty book is not an
empty world. Three separate zeros turned out to be the harness throwing a record away, not the
game being silent. Every zero in this compilation was checked against something being written
before it was read as absence.

---

## 5. Politics over a thousand years

### 5.1 What the layer reads and produces

It reads and never writes: no price, wage or harvest changes because of it. From adults, income
against need, ground, schooling and the hungry count, each year it produces the crown's standing
(the people's opinion of it), the great houses' loyalty, and one of four channels: riot, flight,
voice or quiet. Separately, the townsmen are read for their own grievance, which is the charge
they pay and what they get for it.

### 5.2 The first measurement failed, and the failure is kept

Three hundred years, one seed, old thresholds: no channel fired at all. Standing never fell below
0.53 and the townsmen never passed 0.06, so every threshold sat outside the range the world
produces. Elite loyalty sat pinned at 1.000 because its only term was a gain. That is a mechanism
never having a chance, not a mechanism failing. Two defects were fixed: elite loyalty now moves
toward a target built from what the powerful keep and from the crown's standing, so it falls as
well as rises; and the thresholds were re-derived to sit inside the measured range. The guard
against the obvious danger, a channel firing by construction, is that the years it fires have to be
the years the numbers name, and they are.

### 5.3 The fourteen-kingdom sweep

Seven seeds, each run twice to a thousand years, one difference between the two sides: when the
townsmen raise a crisis, the old side halves the base tax rate (the answer the layer already had),
and the new side gives up a permanent share of the crown's own take, 25 per cent at the first
crisis and 50 per cent at the second, never coming back.

The comparison is sound and was proved rather than asserted: for every seed the two logs are
identical value by value up to the year of the first crisis, and the first difference appears in
that year. The lowest standing each kingdom reaches is identical on both sides in all seven seeds.

Means over the seven seeds, old side then new:

| measure | old | new |
|---|---|---|
| standing at year 1000 | 0.586 | 0.605 |
| highest standing reached | 0.714 | 0.730 |
| years below the 0.45 riot line | 174 | 157 |
| crown treasury at year 1000 | 10,529 | 17,448 |
| riot years | 408 | 413 |
| flight years | 291 | 262 |
| voice years | 280 | 302 |
| war years | 12.0 | 10.0 |
| tribute demanded | 78.4 | 73.4 |
| people at year 1000 | 103,060 | 102,886 |

Three findings.

**The old answer takes effect a year late.** In the crisis year itself the charge the townsmen pay
does not move at all, because the answer writes the kingdom's base rate and the rate actually
charged is that base times the ruler's own take, set at the start of the next year. From the next
year the charge halves and stays halved: seed 7 year 474 charges 0.099 and then 0.049, still 0.049
ten years on, and the same in every other crisis. Because the relief arrives a year after the
townsmen have already been counted as aggrieved, and the ruler's own take keeps climbing, the
charge creeps back up and the old-side crises recur: nine of them, at years 462 to 938, mean 699.
The new side's twelve crises all fall before year 166, mean 113, and after the second concession
none fires again in the remaining eight centuries.

**A cash-capped tax makes rate changes look like nothing.** The kingdom takes the smaller of the
rate's share of taxable income and the cash the household actually holds. While households are
poor the rate is not the number that binds. Measured on seed 4242: at year 200 the two sides
charged 0.099 and 0.049 and collected the same tax to a tenth of a gold, 267.1 both, with the same
people to the man and the same land share; at year 400, 0.084 and 0.042, and again 2,872.7 both.
Halving the rate changed nothing for four centuries, and the histories only part company once the
kingdom is rich enough for the rate to start binding. This is a property of the kingdom's own tax
rule, not of the politics layer, and it explains more than one puzzle in the numbers above.

**The crown holding more money is real but not explained.** Chased on two seeds with a per-year
account of every money movement, the term that carries the difference is tax collected. To year
600 on seed 7: tax old 861,836 against new 1,124,319; relief old 160,299 against new 256,097; net
into the crown 741,157 against 919,329. On seed 4242 the same shape with bigger numbers: tax
869,584 against 1,223,682, relief 306,703 against 510,518, net 605,980 against 756,421. The purse
settles at a level set by the yearly surplus, not by the total, because relief takes a share of the
purse itself every year. Both explanations offered for the gap were ruled out: neither answer costs
gold, and the gap does not appear at the crisis or for a century or two after it. What is
established is the term and the timing, not a mechanism: the concession starts a divergence, and
the divergence is what makes the tax base different eight hundred years later. It stays open.

### 5.4 The neighbours

Three kingdoms next door, each with a strength, a distance and a greed, every number an authored
design choice. They read the home kingdom's grain price, granary and people, and they demand, raid,
trade or fall quiet. In the thousand-year sweep the new side carried two fewer war years and
demanded tribute five years less on the mean, and its flight years fell by ten per cent.

---

## 6. Crowding and personal space

The owner's report: citizens stand jammed for hours in the narrow gaps between the houses near the
water at the palace, and in crowds elsewhere. Measured before any change on four kingdoms built by
the game's own turn: a household stands on one shared doorstep 15.4 to 15.8 game hours at a
stretch, and 69.7 to 84.1 per cent of all door-standing time is in runs over an hour; jammed
citizen-time is 13.5 per cent of visible time in the founding kingdom, 22.0 with houses round a
water cell, and 55.6 in a fresh kingdom; the worst single door holds 1,402 citizen-game-minutes
with five bodies on it at once.

The cause was in the walking layer: every routine decision sent a man to his doorstep before it
knew where he was going; the evening re-rolled a short timer until sleep; the ring of standing
points around a house could not seat a whole household, so its members fell back on the shared
anchor; and the separation pass was only a visual offset around that point. One patch, five
changes, no save and no map touched. After, on the same seeds: longest stand 0.7 game hours, no
run over an hour anywhere, jammed citizen-time 2.2, 1.2 and 2.5 citizen-game-hours against 32.2,
52.4 and 132.7, shove 2.11 down to 0.46, and it holds in a kingdom already in play.

One gate still fails and is not hidden: a test that checks movement is time-based rather than
frame-count-based reads 0.86 against a 0.90 requirement with the patch, and 1.01 without. The cause
was found later: that test sums rendered displacement, and the separation pass's shove counts as
walking, so a fix that reduces shoving is scored as a movement regression. The test was not tuned
and the threshold was not moved; the change is the owner's to make.

---

## 7. The daily advisor

The owner's complaint: he sees the advisor about once a month and it is nearly absent. Measured:
thirty-six briefings across 1,080 days, 3.3 per cent of days, 285 lines, 37 critical, none empty.
That is what the code does, not a bug: the advisor was computed once at a month boundary.

A daily note was built from records the game already keeps: the day-stamped ledger, the treasury,
arrears, the hunger flag, pending arrivals and the month's books. Every line carries the number it
rests on. Measured on the game's own day path: a note on 90 days of 90, 81 of them carrying a real
event line, none empty.

Wiring it into the game's state took three attempts and the two failures are on record. The note was
computed at every day wrap but never reached the returned state, because the function that draws a
day returns from more than one branch and neither insertion point was on the tick's path. The wiring
that works is outside that function, in the single wrapper every action passes through, on the
condition the game itself uses to know a day was drawn. Proven by running the real day path, one
minute at a time, and reading the state the reducer itself hands back: 34 consecutive days, a note
on all 34, none empty.

One piece is unproven and is said plainly: nobody has seen it drawn on screen. The screen patch
exists, type-checks and applies cleanly, but the game does not render in the environment used here,
so the check is written into the patch notes for the person who can open it.

---

## 8. Rules the model obeys, learned the hard way

1. **Nothing is absorbed.** Every cause has an effect, even 0.01. A proportional charge that rounds
   to nothing in whole gold must accrue in silver, which is why the duty and the wages both do.
2. **Gold is conserved.** Every run reports the world's gold at the start and at the end, and they
   match. A run that broke it would be a bug, not a result.
3. **A rate change is not felt while cash binds.** See 5.3. Any claim that a tax change acts
   immediately is wrong for the first several centuries of a kingdom's life.
4. **An empty book is not an empty world.** Three zeros in one night were the harness throwing a
   record away. Check that something was written before reading a zero as absence.
5. **Nothing is tuned to a target.** Where a number was moved, the document says which number and
   why; where a threshold was set, it had to fire in years the numbers name.
6. **Failures stay in.** Every document in this project keeps its first failed measurement.

---

## 9. What is authored and what is measured

Authored, and marked as authored where someone reads it: the ten per cent duty; the 25 and 50 per
cent concession steps and its 75 per cent ceiling; the four channel thresholds; every neighbour's
strength, distance and greed; the emergence floors; the relief share; the poverty band itself.

Measured: poverty on the honest counter under five settings; the duty's collection on two pay
paths; the incidence of every charge by group; the crown's shop books against the shelf; the
concession's effect over fourteen thousand kingdom-years; the crisis timing and recurrence; the
cash-capped tax; the crowding counts before and after; the advisor's firing rate before and after;
the duty remainder across a save.

---

## 10. Open questions worth an outside analysis

1. The crown ends richer under the concession on two seeds, and the difference is in tax collected
   on a different tax base. Is there a mechanism that would make that a rule rather than a
   divergence, and how would one test it without eight hundred years of computing?
2. A cash-capped tax means the first four centuries of any kingdom are insensitive to tax policy.
   Is that a plausible property of a pre-monetary economy, or a modelling artefact that should be
   changed?
3. The old answer halves the charge a year late and the crisis recurs. Should relief that arrives
   after the grievance has been counted be treated as no relief at all, or is a year's lag
   realistic?
4. The concession is permanent and one-way; the model has no route to buy it back. What would a
   realistic route look like, and what would it cost?
5. Poverty on the honest counter is 59.7 per cent on the default path, and the owner's band is 66
   to 72. Is the band right for a kingdom that pays wages, or was it set for one that did not?
6. Pensioners carry three times the per-person tax burden of a wage earner, and business owners pay
   no duty at all. Which of those is a defect and which is a design?
7. The townsmen's crisis only ever fires on a neighbour obligation in the new side. Is that the
   mechanism being narrow, or the mechanism working?
8. Riot years are flat under a change that raises the standing ceiling and cuts flight. Is riot
   reading the right thing?
9. The crowding patch halves how far a man walks in a window: he reaches his own slot and stands
   instead of shuffling at a shared door for hours. Is standing the right behaviour, or should he
   do something else once he is home?
10. The advisor produces a note every day; 81 of 90 carried a real event line and the rest were
    "no money moved today". Is a daily note with no event worth showing, or should silence be
    allowed?
11. The movement test scores summed rendered displacement, so reducing shoving reads as a movement
    regression. What should such a test measure instead?
12. Fourteen kingdoms of a thousand years is the largest comparison this project has run. What
    would a fairer comparison design look like for a change that alters a kingdom's whole path?

---

## 11. Where each recording lives

Simulation outputs: ECONOMY-ROUND-EIGHT-REPORT.md, CROWN-SHOP-SHARE-MEASURED.txt,
WHO-PAYS-MEASURED.txt, THREE-SIDES-MEASURED.txt, DAILY-PAY-MEASURED.txt, CROWDING-MEASURED.txt,
NOOR-BRAIN-POLITICS-MEASURED.txt, NOOR-BRAIN-POLITICS-SWEEP-1000.md,
NOOR-BRAIN-NEIGHBOURS-MEASURED.txt, NOOR-BRAIN-ECONOMY-SUPPLY-MEASURED.txt.

The model's own explanations: NOOR-BRAIN-POLITICS-DESIGN.md, NOOR-BRAIN-POLITICS-PLAIN.md,
NOOR-BRAIN-ECONOMY-BRAKES-EMERGENCE-CONFIRM.md, NOOR-BRAIN-ECONOMY-VERDICT.md,
NOOR-BRAIN-MOVEMENT-STANDARD.md, NOOR-BRAIN-HOUSEHOLD.md, NOOR-BRAIN-MORALS.md,
NOOR-BRAIN-CLEANING-REPORT.md.

Patches, each with the file, the change, the reason and the before and after: patches/crown-market-duty,
patches/daily-advisor, patches/crowd-personal-space.
