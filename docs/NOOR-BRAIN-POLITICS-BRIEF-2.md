# Politics in a thousand-year kingdom - second analysis brief

**Note added after this brief was sent:** the model changed in response to the answer. The crown's standing is now
its own stock built from the crown's conduct rather than from the people's opinion, the record fades with the people
who are still alive to remember it, and the powerful have a power separate from their loyalty. The numbers in
sections 3.1 to 3.4 were measured before those changes and no longer describe the current model; they are kept
because they are what the outside pass was answering. The 614-year table is the one most affected and has to be
re-measured.

This is a compiled analysis file, not source. Every number in it was printed by a run and every run is identified by
its seed, its length and the world it ran on. Where a number is an authored design choice rather than a measured
result, it says so.

## 1. What exists now

A kingdom simulated year by year from a handful of founders, with ground, households, a grain price that answers the
harvest, a treasury, schooling that emerges slowly, and a crown. On top of that, four pieces were built and measured:

1. **Politics.** Read off the kingdom each year, never written back: each adult falls into one current (on the land,
   town-dwelling, landless, hungry), each household forms an opinion from its own income against its own need, the
   crown's standing follows the people's opinion, and the powerful have a loyalty of their own.
2. **Channels.** What the people do about it: voice (the townsmen speak), riot, flight (they leave the land), quiet
   (they grumble), or nothing.
3. **A record that outlives the year.** One entry per episode of unrest, with the year it began and how bad it got,
   read back later through a memory that halves every thirty years.
4. **Three neighbours.** Each with a strength, a distance and a greed, who trade, demand tribute, raid or do nothing,
   and who remember what was done to them.

## 2. The worlds these were measured on

- **The collapsing world**: the price answers the harvest and nothing stops the ground being worked out. Population
  climbs, the ground wears out, and the kingdom collapses around year 520. Used to show what pressure looks like.
- **The fixed world**: the same, plus a rule that ground cannot be worked past what it can carry. This world holds a
  thousand years: about 197,000 people at year 600, cycling between roughly 90,000 and 205,000, ending near 106,000.
- All runs use seed 20261205 unless stated.

## 3. Measured results

### 3.1 The political turn (fixed world, 614 years measured so far)
The kingdom is politically quiet for about four centuries. Population peaks at 205,621 in year 593. Across the same
centuries the crown's standing falls from 0.774 (year 450) to 0.736 (500) to 0.523 (550) to 0.508 (600); the share of
adults going hungry rises from 8.4 to 8.7 to 13.3 to 25.2 per cent; the people's opinion falls from 0.739 to 0.554.
Nothing in the politics layer sets any of that: it is the kingdom filling its ground. In the century the kingdom
filled up, 77 years out of a hundred were riot years.

### 3.2 Channels over the same run
Of 614 years: no action 403, riot 153, quiet 27, voice 31. Riots cluster in the hungry first century and again in the
century the ground ran out. Voice appears only when there are town-dwellers and the crown is still believed.

### 3.3 The record's effect
Collapsing world, 200 years, with the record: standing 0.433 at year 50 and 0.648 at year 200. The same world with no
record: 0.53 and 0.73. So the past costs the crown about a tenth of its standing at its worst and still costs it at
the end. On the calm world the record changes almost nothing (0.732 at year 400 either way, seven episodes in four
centuries), which is the intended behaviour: a quiet kingdom has little to remember.

### 3.4 Neighbours
Calm world, 200 years: 13 raid years, 33 tribute years, 29 trade years, 511 of 600 neighbour-years with no action.
Stress test (a crown that taxes hard and loses a war, so its standing reaches zero): 50 raid years of 200, five
tribute years, 18,492 of gold taken out of the treasury over the run.

## 4. What failed, and is kept

- **First thresholds were unreachable.** No channel fired in 300 years because every threshold sat outside the range
  the world produces. Fixed by re-deriving them inside the measured range, and by making the powerful's loyalty able
  to fall as well as rise (it had only ever been able to gain, so it sat pinned at one).
- **Recording every year of an episode fed the memory that caused the episode.** The crown's standing fell to 0.144
  by year 50 and no year in two centuries was free of unrest. Fixed by recording one entry per episode.
- **Reading the yearly totals instead of each household.** It runs in five seconds and it is wrong: 479 riot years out
  of a thousand, standing at zero for centuries. The totals do not carry what the politics reads.
- **Neighbour formulas, twice.** The first multiplied four small factors and nobody ever raided. The second still
  multiplied and never raided a crown with no standing at all, and counted a thin granary as a reason to raid, which
  is backwards. The third raided every year. The one that stands weighs weakness and wealth, subtracts defence, and
  gives a raider eight years before it comes back.

## 5. Known defects, stated plainly

- Years 615-1000 of the fixed world are not measured: reloading a kingdom of 200,000 people costs more than one run
  allows, so the table stops at 614 and says so.
- The landless current is zero in every world measured, so the "people leave the land" channel has never once fired.
  Nothing in the model creates landless people yet.
- A raid takes gold and, in principle, grain; but the grain take is overwritten by the next year's harvest, so in
  practice a raid takes gold only.
- Draining the treasury makes the kingdom larger (60,787 people against 49,515 over 200 years). Measured, unexplained.
- No crown in these runs has lost a war or faced a famine deep enough to test what the neighbours do when a kingdom
  is truly defenceless.

## 6. The questions this brief is asking

1. **Is a thirty-year half-life for the record right**, or should a crown's memory of unrest decay with the people who
   lived through it rather than with calendar time?
2. **What should a raid actually take** in a world where the harvest is rebuilt every year - stores, cattle, land, or
   people - and what would each do to the economy's own numbers?
3. **How should landless people come into being?** Debt, enclosure, war, or inheritance splitting plots? The whole
   flight channel is untestable until something makes them.
4. **Is a crown's standing best read from the people's opinion**, or should it be a stock that also remembers what the
   crown did with its power (tax, favouritism, war) independently of how the people feel this year?
5. **Should the powerful's loyalty be able to remove a crown**, and if so, what has to be true before they try?

## 7. Provenance

Every table above is in the repository's measured documents, with the year-by-year lines they were taken from. The
authored numbers - opinion weights, the standing threshold below which the people act, the raid thresholds, the
record's half-life - are design choices and are named as such wherever they appear. None of them is a finding about
real politics.
