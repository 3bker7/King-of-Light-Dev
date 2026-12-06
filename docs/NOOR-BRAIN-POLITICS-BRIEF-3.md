# Politics in a thousand-year kingdom - third analysis brief

This is a compiled analysis file, not source. Every number was printed by a run, and every run is identified by its
seed, its length and the world it ran on. Where a number is an authored design choice rather than a measured result, it
says so. Nothing here is code, and the code is not being sent.

## 1. What changed since the second brief

The second brief described a model that was fed the wrong picture of the king. The politics was given a fixed base tax
rate and zero favouritism, while the kingdom's king sets his own: the multiplier on the base is 1.00 for a just king,
1.20 builder, 1.40 warlike, 1.65 greedy, 0.70 weak, and the king sets favouritism between 0.00 and 0.60. The king also
changes archetype mid-reign - one kingdom changed seven times in its first 250 years.

Every thousand-year table in the earlier briefs was therefore measured on wrong inputs and has been re-run. The old
tables are kept only as a record of the error. This brief contains only corrected numbers.

## 2. The model as it stands

A kingdom simulated year by year from a handful of founders: ground, households, a grain price that answers the harvest,
a treasury, schooling that emerges slowly, and a crown. On top of that:

1. **Politics, read off the kingdom each year and never written back.** Each adult stands in one current (landed,
   townsmen, landless); hunger is counted separately as a state. Each household forms an opinion from its own income
   against its own need. The crown's standing is its own stock, built from its conduct - feeding the people, keeping its
   own law, peace, and a tax they can carry - and moves toward that conduct slowly. The great houses have a loyalty of
   their own, and a power (their share of the kingdom's ground).
2. **Channels.** Voice (the townsmen speak), riot, flight (people leave the land), quiet, or nothing.
3. **A record that outlives the year.** One entry per episode of unrest, weighted by how bad it got, halved every thirty
   years and weighted by how many of the people who lived it are still alive.
4. **Three neighbours.** Each with strength, distance and greed, who trade, demand tribute, raid or do nothing, and who
   remember what was done to them.
5. **Two crisis routes** (new in this brief). The great houses move when the crown raises a favourite above them: a step
   of 0.20 favouritism in one year arms it, and it fires if their loyalty falls 0.10 below where it stood at the step,
   within five years, in a kingdom of 500 people or more. The townsmen refuse the crown when the towns are above 0.40 of
   the kingdom and standing is below 0.55, three years running. A settlement holds until the grievance has been absent
   three years.
6. **Five answers** to a crisis: buy the houses back, break them, divide the land, concede, or lower the tax.

## 3. Measured results

### 3.1 Seven kingdoms, corrected inputs, one thousand years each

  seed        voice years   riot years   flight years   final standing
  20261205    100           538          327            0.485
  7           152           477          348            0.684
  8           196           502          287            0.629
  11          291           389          290            0.394
  13          219           406          344            0.566
  17          253           459          269            0.609
  5           321           463          205            0.445

  quiet years across the seven: 15; years with no channel at all: 149. Population is identical to the old-input runs in
  every kingdom, because the politics reads the kingdom and nothing feeds back yet.

### 3.2 The crisis that never came, and why

With the inputs corrected, the great houses' crisis - loyalty below 0.45 and the largest tenth holding more than 45% of
the ground, three years running - never fired in a thousand years. A full thousand-year run with the crown answering
every crisis produced a history identical to one where nobody answers anything.

Measured causes: the power term sits at 0.422 to 0.482 in every kingdom at year 1000 (a 6-point spread, so it cannot
discriminate), and loyalty cannot fall in a grown kingdom because it is judged by whether a household keeps what it
earns against what it needs, and a grown kingdom earns 5.5 to 8.3 times its need. Every year of magnates' disloyalty in
all seven kingdoms (38 to 266 years per kingdom) happens while the kingdom has fewer than 500 people.

### 3.3 The two routes, live for a thousand years, three kingdoms

  kingdom      crises   magnates/townsmen   years                          outcome against the same kingdom with no crises
  7            6         3 / 3               122, 243, 735 / 463, 654, 889  92,969 vs 92,478 people; standing 0.717 vs 0.684; towns 20.0% vs 12.1%; peak 189,245 vs 164,491
  20261205     6         5 / 1               234, 374, 443, 655, 852 / 615  99,732 vs 106,278; standing 0.523 vs 0.485; towns 19.4% vs 33.7%
  13           4         3 / 1               428, 740, 910 / 873            105,104 vs 111,726; standing 0.554 vs 0.566; towns 30.2% vs 6.1%

The crown's standing ends at or near where it would have been with no crises at all; what changes is the kingdom beneath
it. Buying the houses off lifts their loyalty by 0.30 and costs no standing; breaking them lifts it 0.15 and costs 0.10
of standing and their ground; dividing the land lifts 0.10 and costs 0.05; conceding lifts 0.35 and costs 0.12; halving
the tax does nothing in the year it is promised.

### 3.4 Lever prices at a real king's settings (0.099 taken, 0.45 favoured), one year forward

  tax 0.042: standing +0.0057, elite loyalty +0.0288      favouritism 0.00: +0.0135, +0.1114
  tax 0.084: +0.0015, +0.0150                             favouritism 0.20: +0.0075, +0.0619
  tax 0.150: -0.0051, -0.1434                             favouritism 0.60: -0.0045, -0.0371
  tax 0.200: -0.0101, -0.2021                             favouritism 1.00: -0.0165, -0.1362
  tax 0.350: -0.0201, -0.2021                             war cost 0.50: -0.0113, -0.0010

The prices are identical in two kingdoms to four decimals while their levels differ, so a lever's price is a property of
the rule, not of the kingdom. Tax is paid for by the magnates (twenty times more than the crown's standing) and
saturates above 0.15. Favouritism buys loyalty to about 0.45 and then buys trouble. War is paid for in standing only.

## 4. Ideas that failed, kept as results

1. **The ground gate.** Pinned on its own threshold; it decided nothing.
2. **A falling share of the kingdom's income as the magnates' cause.** The share moves (0.142 to 0.940 over a thousand
   years) and a fall of 0.08 over 25 years happens in about 5% of grown-kingdom years - but the deep falls are the years
   the towns are shrinking (mean -0.063), so a route on it would echo the hardship channels.
3. **Favouritism as a level.** At 0.60 the houses are disloyal in 264 of 297 grown-kingdom years and their loyalty ends
   at 0.443 against a gate of 0.45 - pinned on the line again.
4. **Removing the gate alone.** Produced "magnates' crises" at years 5 and 10 in a kingdom of five people.

## 5. What I want the outside pass to answer

1. Is "the crown raised a favourite above them" a sound cause for the great houses to move, or is it too narrow to carry
   a game where a reign is thirty to fifty years and crises come four to six times a thousand?
2. The townsmen's route fires when the towns are strong and the crown weak - but the townsmen already have a voice
   channel. Is the crisis adding a story, or duplicating one? What would make the two clearly different to a player?
3. Answering a crisis leaves the crown's standing at or near where it would have been anyway. Should a crisis the player
   answers well raise standing above the no-crisis path, and what in the model should carry that - the record, the
   conduct, or the answers themselves?
4. The townsmen's share of the kingdom moves by a factor of two to five depending on how the crises were answered, and
   population by a few thousand either way. Is that the right kind of consequence for a game, or should a crisis reach
   the treasury and the harvest directly?
5. What else could make grown-kingdom great houses disloyal, given that their loyalty is judged against their own need
   and a grown kingdom earns five to eight times it?
