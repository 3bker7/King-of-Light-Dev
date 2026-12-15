# The Noor Brain: one file for an outside review

Written 15 December 2026. This file exists to be handed to an outside reader with no access to the codebase, so that the
reader can propose a stronger version of the model. Everything in it is either a description of the model or a measured
result; nothing in it is a claim about the game's own source files.

## How to use this file

1. Read part one, which is the model as it stands: what it is, what it contains, how each piece decides.
2. Read part two, which is every measurement made of it in the last days, with the numbers and the units.
3. The list of what the reader is asked to produce is just below, and part three at the end collects the open questions and
   the deliberate deviations so nothing in the model is mistaken for a mistake.

## The one rule that governs every number in this file

Every figure is either a run, a source, or an explicit design choice. Where a reading was later found wrong, the correction
is kept beside it rather than removed, because the trail of corrections is itself part of the evidence. A figure that has
moved twice has not settled.

## Units, once, so they are never guessed

The game counts one tick as 24 game seconds and one game day as 3,600 ticks. The model's own economy steps in years. The
kingdom simulations step in game days, and the offline path simulates at most 90 game days per call. Where a note says
"game year" it means 360 or 365 game days, and where it says "step" the note says how many game days that step covers.

## What the reader is asked to produce

A stronger version of the Noor Brain: the same design commitments, better mechanisms. The direction of growth is
already decided, from the world the game's own design describes, and the reader is asked to make it work rather than to
choose it:

**The decision.** Kingdoms in this world are separate and connected, like real states. There is no conquest and no annexation
of a neighbouring kingdom anywhere in the design; what exists is people moving. When satisfaction falls below trust, people
leave in reasonable numbers, and poverty and discontent drive migration too. So the road to a large kingdom is two channels
and only two:

1. **Births per person, not a fixed number per day.** The rate applies to each individual, and it is shaped by the
   household's own wealth and capacity, so that a growing kingdom grows faster and the curve compounds instead of adding two
   people a day. What that rule should be, and how it should be bounded so nothing is created that the kingdom cannot feed,
   house or employ, is the first thing asked of the reader.
2. **Migration as the second growth channel**, tied to satisfaction, trust and poverty. The rule exists in the design and is
   not wired to growth. It also runs between kingdoms when the game is online, so it must not be modelled as if the kingdom
   were alone.
3. **Housing and work that follow people**, rather than people following buildings. Without this, either channel runs into
   the same wall a few years later.
4. **A hundred thousand is a long horizon, not a generation.** At a real birth rate it is a century or more. The requirement
   is that growth is right, not that it is fast, and the number stays a long-run ceiling rather than a target to be reached
   by tuning.
3. **The class and mobility machinery**: the parent link now exists, the first mobility reading is in part two. What would
   make class a thing that is inherited, escaped and measured properly rather than a label assigned by wealth?
4. **The relief rule**: relief is measured as a floor, not a ladder. What mechanism makes it a ladder without printing money?
5. **The political layer**: it is designed and partly built. What is missing to make a kingdom's politics change its economy
   rather than sit beside it?

---

# PART ONE: THE MODEL



# ===== NOOR-BRAIN-ECONOMY-PORT.md =====

> **STATUS, later in the same day: three of the six owner decisions recorded below have since been built.** The port
> now has two declared modes. *Parity* is what this document measures - the layer's prices, the layer's direct purse
> writes, the layer's own killing - and every number here still stands. *Live* is what the game runs: the model's
> prices, one door for every coin with a ledger, the game's own id on every man, and the game's deaths (live mode never
> kills; the layer's mortality stays here, in parity, where the comparison needs it). So decisions 3
> (one price system), 4 (one man, one id) and 5 (all money through the game's one transfer) are no longer open: see
> `NOOR-BRAIN-ECONOMY-MODES.md`. The port's agreement window with the layer (about ninety years, then last-bit drift in
> `exp` and `pow`) is unchanged.
>
> **And later again: the world's brakes, emergence, the long-run driver and the claim check are now ported too** (reference
> release v5). The brakes are behind a switch that is off by default and the run with it off is byte for byte the run this
> document measured. See `NOOR-BRAIN-ECONOMY-BRAKES-EMERGENCE-CONFIRM.md`.

# The economy, ported into the model

The kingdom economy used to be a Python folder beside the model. It is now TypeScript inside the model, and this
document says what that port reproduces, what it does not, and what it cost.

Everything below is a measurement from this repository's own runs, or a source, or a line marked as a design choice.
Nothing was tuned to make a number look better. The failures are here next to the successes.

## What was built

New files, nothing existing touched:

| file | what it is |
|---|---|
| `src/ai/noor-brain/economy/NumpyRandom.ts` | numpy 2.2.6's random generator, draw for draw |
| `src/ai/noor-brain/economy/NumpyZiggurat.ts` | the 256-layer normal tables, transcribed from numpy's release source by script |
| `src/ai/noor-brain/economy/EconomyConfig.ts` | every hand-chosen number, marked declared or authored |
| `src/ai/noor-brain/economy/EconomySociety.ts` | the culture, authority and freedom seams |
| `src/ai/noor-brain/economy/EconomyMath.ts` | class bands, shares, Gini, quantiles, and numpy's own summation order |
| `src/ai/noor-brain/economy/EconomyWorld.ts` | people, households and workshops as arrays, in the reference's number widths |
| `src/ai/noor-brain/economy/KingdomEconomy.ts` | the yearly engine, step for step |
| `src/ai/noor-brain/economy/Economy.ts` | the door the game uses: advance, snapshot, citizens, class of a man, save and load |
| `tests/noor-brain-economy-rng-test.ts` | 99 checks that the random numbers are numpy's |
| `tests/noor-brain-economy-parity-test.ts` | 23 checks against the reference's own output |

The Python folder (`economy/kingdom_economy/`) stays as the reference implementation. The port was checked against its
own output, not against a description of it.

## 1. The random numbers are the reference's, to the bit

The reference draws every choice from `numpy.random.default_rng(seed)`. A port that draws different numbers cannot
reproduce the reference's run, so the generator was transcribed rather than replaced: PCG64 with numpy's seeding, the
ziggurat normal, Hoermann's Poisson, Lemire's bounded integers, numpy's shuffle and numpy's sample-without-replacement.

Checked against numpy 2.2.6 itself, six seeds, every method, exact equality, no tolerance:

    RESULT: 99 passed, 0 failed

One detail worth writing down because it is a trap: numpy's public `shuffle` and the internal shuffle used by
`choice(replace=False)` draw differently from the same state (`random_interval` in one, `random_bounded_uint64` in the
other). A port that uses one for both gets a different order of the same sample and quietly diverges.

## 2. The engine reproduces the reference, exactly, for about ninety years

The engine was ported step for step: the same order of operations, the same guards on the seams, the same number widths
(a man's age, skill and thrift are 32-bit floats in the reference and are 32-bit floats here, because that rounding is
part of the arithmetic).

One year, every field, against the reference's own state after one step (seed 20261205):

- people: 5 in both; every person field identical to the last bit.
- prices, the crown purse, the food price: identical to the last bit.
- the year's own working numbers: one sum differs in its last bit (relative gap 1.7e-16).

Forty years on two seeds (7 and 20261205): the population is the same in every one of the forty years, and births,
deaths, marriages, workshops, schooling, illness, hunger and class moves all match in every year. The food price agrees
to about one part in a thousand million.

Then it stops agreeing. The population, year by year, on six seeds:

| seed | years the two run in step, identical population | population at year 120, reference / port |
|---|---|---|
| 1 | 86 | 825 / 927 |
| 7 | 95 | 832 / 843 |
| 42 | 96 | 1052 / 1085 |
| 12345 | 106 | 1439 / 1473 |
| 999983 | 85 | 2546 / 2452 |
| 20261205 | 86 | 1533 / 1383 |

**Why.** JavaScript's `exp` and `pow` are not numpy's. Measured on this machine, over values in the ranges the engine
uses:

| | differ in the last bit |
|---|---|
| numpy's `exp` vs the C library's `exp` | 38 of 800 |
| `Math.exp` vs numpy's `exp` | 79 of 800 |
| `Math.pow` vs numpy's `pow` | 43 of 420 |
| `Math.log` vs numpy's `log` | 5 of 400 |

So roughly one transcendental call in ten lands one bit away from the reference. In a model where a birth, a death or a
class band can turn on a comparison, a one-bit difference eventually flips a discrete event, and after that the two
kingdoms are different kingdoms. There is no fix short of reproducing numpy's own vectorised `exp` and `pow` to the bit,
which means emulating fused multiply-add in JavaScript; that was not done. **This is the cost of the port, and it is
real:** the same seed does not give the same three-hundred-year history.

What it does give is the same model. Six seeds at year 100, reference and port:

| seed | people | rich | middle | median living standard | income Gini |
|---|---|---|---|---|---|
| 7 | 479 / 484 | 12.0% / 13.4% | 68.7% / 67.1% | 2.99 / 2.92 | 0.360 / 0.318 |
| 20261205 | 818 / 781 | 10.4% / 18.8% | 66.4% / 61.5% | 2.56 / 2.67 | 0.364 / 0.334 |
| 1 | 462 / 492 | 18.4% / 15.6% | 47.4% / 66.2% | 2.32 / 2.55 | 0.486 / 0.409 |
| 42 | 567 / 564 | 12.2% / 12.5% | 56.1% / 61.4% | 2.43 / 2.50 | 0.403 / 0.435 |
| 12345 | 824 / 824 | 17.9% / 17.9% | 67.5% / 67.5% | 3.089 / 3.089 | 0.390 / 0.390 |
| 999983 | 1347 / 1380 | 2.3% / 4.7% | 67.2% / 68.8% | 2.21 / 2.30 | 0.344 / 0.376 |

Seed 12345 is the one that happens to survive to year 100 with the population and the class split identical; its median
living standard is 2e-5 away. The others are the same kind of kingdom, not the same kingdom.

## 3. The headline run does not come out the same

To a hundred thousand people, seed 20261205:

| | reference | port |
|---|---|---|
| years to 100,000 | 294 | 307 |
| people at the end | 100,015 | 101,243 |
| poor / ordinary / middle / rich | 12.3% / 0.3% / 25.0% / 62.4% | 12.1% / 0.4% / 13.1% / 74.4% |
| median living standard | 5.12 | 5.82 |
| income Gini | 0.42 | 0.48 |

The port reaches the same kind of endpoint two decades later, with a much larger rich class and a much smaller middle.
Both miss the owner's target of 30/35/20/15, and no number was moved to close the gap. **The port cannot be used as
evidence that the reference's exact long-run numbers will appear in the game.** What it can be used for is the
mechanism: the same rules, the same people, the same random generator, the same behaviour, running inside the model.

Speed: 150 years with about 2,000 people takes 0.4 s; 307 years to 101,243 people takes 8.7 s in Node. The reference
takes 4.2 s for the same run in Python.

## 4. The owner's decisions, one by one

1. **Port it; TypeScript inside the model; the Python stays the reference; check the port against its own output.** Done,
   with the reservation in section 2: the numbers match exactly for about ninety years, then they part company.
2. **Start from the kingdom's existing people and villages, not from three founders.** Done. A kingdom is handed in as
   households with adults, children, land, cash, capital and whether they live in the town; the whole holding sits with
   the head and the other adults bring their labour; holdings that ask for more ground than the kingdom has are refused
   with the two numbers named. Tested.
3. **One unit of money, the model's silver; the economy reads the model's prices, not a second price system.** Not done.
   The port carries the reference's own prices (food, land, the town wage, the farm wage, the essentials basket) and
   nothing in it reads a price from the model. The join is a decision, not a line of code: which model price is the
   food price, which is the wage, and what happens when the model's price moves for a reason the economy does not know.
   Until that is decided and built, a man has two price systems, which is exactly what the owner ruled out. This is
   written down here rather than hidden.
4. **Every economy citizen tied to a model man by his id.** Not done. The port carries positions in arrays. The game
   must hand in its own ids with the starting households, and must adopt the people the economy creates by birth and by
   settlement, or the two lists drift apart. The port's `citizens()` returns a position and a household; turning that
   into an id is the next piece of wiring.
5. **Any money that moves goes through the game's one gold transfer.** Not done, and it cannot be done inside a faithful
   port. The engine moves a man's purse directly in about twenty places: a farm's cash income, a wage, a workshop's
   profit, the tax, the relief paid back, spending, a food purchase, an illness, a fire, a lost venture, a distress
   sale, a homestead, a land purchase, an inheritance, an estate taken by the crown. Each is a number computed for one
   household. Sending each through a transfer would change the arithmetic (and the ordering), so the port's numbers
   would no longer be the reference's. The honest choices are: keep the direct writes and treat the game's gold transfer
   as the only door the *player* uses, or rewrite the engine's money handling and lose the parity. That decision is the
   owner's, not the porter's.
6. **A snapshot valid at year zero.** Done and tested: before any advance there is no income to read, so class is read
   from what each household's holdings could produce at that year's prices. That reading is an authored estimate, as the
   reference's own interface document says.

## 5. The defects, carried as written

These are the reference's, and the port has them because it is the reference:

1. **The ordinary band stays near empty in every variant** (1.0 to 2.0 times essentials). It holds 65% of people at a
   population of 100 and empties as the kingdom grows: 3.4% at 1,000 people, 1.4% at 5,000, 0.3% at 100,000. The
   income distribution is two-humped: families with enough ground to live well, and families with none.
2. **The shares swing violently for the first two hundred years** before settling.
3. **Inheritance nets to zero** in the ledger, by design: estates are split at marriage and a share is taken at
   extinction.
4. **Class is read from income, not wealth.** A man with a large holding and a bad year drops a class.
5. **No population cap after the target.** `advance` keeps growing the world; the game decides when to stop.

## 6. Where the port cannot follow the reference, and what it does instead

Written down where it happens, in the code:

- **Summation order.** numpy adds a float array in eight lanes over blocks of 128 and then halves it. The port does the
  same, because a plain loop gives a different last bit. Design choice: copied to keep the arithmetic the same.
- **Sorting.** numpy's `argsort` is an unstable quicksort; ties among equal values come out in an order that is an
  implementation detail. The port sorts stably. Where the engine sorts men of exactly equal age (choosing a father), the
  port can pick a different one of the tied men. This is a real seam, not a rounding.
- **32-bit floats.** The reference stores a man's age, skill, health, thrift, risk, industry, ability and origin ratio
  as 32-bit floats. The port stores them the same way, so the same rounding happens. Arithmetic that numpy does in
  32-bit and the port does in 64-bit and then rounds on store can differ in the last bit.
- **`exp`, `pow`, `log`.** Section 2. Not fixable without numpy's own routines.
- **THE ONE DELIBERATE DEVIATION: the wage in a year with no firms.** The reference updates the town wage from its own
  last value, `wage * (demand / supply) ^ adjust`, so a year with no firms multiplies the wage by zero and it never
  recovers. Measured at a wage floor of zero: 0.900 to 0.000 in year two, then zero for seventy-eight years, with
  twenty-four people matched to firms and paid nothing. The model now leaves the wage where it is in a year with no
  demand (`EconomyWageRule.ts`, setting `wage_zero_demand_guard`, **on by default**). This is the only place the port
  knowingly differs from the reference on purpose. With the setting false the port is the reference again, and every
  parity fixture in `tests/noor-brain-economy-brakes-test.ts` is compared with it false, so the port is still proved
  faithful on everything else. The deviation has its own test, `tests/noor-brain-wage-deviation-test.ts`, which shows the
  two runs are identical until the year the reference zeroes the wage and that what differs afterwards is the wage and
  what follows from it. Any future deviation belongs in this list, with the same three things: what it is, why, and the
  test that proves it is only that.

## 7. What this port does not claim

- It does not claim to reproduce the reference's three-hundred-year history from the same seed. It does not.
- It does not claim the reference's class split is right. It is not: the ordinary class is empty and the middle is
  thin, in both implementations.
- It does not claim the culture, authority and freedom seams are filled. They are live and guarded, and every one of
  them takes exactly the plain path when neutral, but the rules that fill them are research that has not arrived.
- It does not claim to be wired into the game. Nothing in the game calls it yet; the wiring is section 4, items 3 to 5.

## 8. How to check any of this yourself

    npx tsx tests/noor-brain-economy-rng-test.ts       # 99 checks: the random numbers are numpy's
    npx tsx tests/noor-brain-economy-parity-test.ts    # 23 checks: the engine against the reference's output

The fixtures the parity test reads were written by the reference itself (release 93b32bad, numpy 2.2.6):
`tests/fixtures/numpy-rng-vectors.json`, `kingdom-economy-parity.json`, `kingdom-economy-parity-long.json`,
`kingdom-economy-step1-seed20261205.json`, `kingdom-economy-100y.json`, `kingdom-economy-pop120.json`.


# ===== NOOR-BRAIN-POLITICS-DESIGN.md =====

# The politics simulation: one design, after merging our ideas with the outside analysis

This is the third step Ahmed asked for: our ideas, then the outside analysis's, then the merge. It says what we keep from
ours, what we take from theirs, what we reject and why, and it ends with the mechanism list that will be built and the
measurement that settles each one.

## What the merge changes, in one paragraph

Our five ideas were mechanisms: currents, opinion, channels, neighbours, and the arithmetic of trust. The outside analysis
was right that they add up to five mechanisms and not yet to a political system, because none of them remembers anything.
A grievance that is forgotten by next year cannot produce a thousand-year history; it produces a thousand separate years.
So the merge is not more mechanisms, it is **memory with a place to live**: legitimacy, elite loyalty, institutional
resistance, succession credibility, and a durable record of what was done to whom. Those five carry the consequences of a
reign past the reign, which is the whole difference between a history and a repeating year.

## What we keep from our own ideas, unchanged

1. **Currents form from material position.** Kept as written, because it needs no new number: land, class, hunger and
   schooling already exist and already differ between households.
2. **Opinion is measured, never dialled.** Kept, with one addition from the merge: opinion feeds legitimacy rather than
   acting on anything directly.
3. **Four channels with thresholds.** Kept, and now ordered by what each costs the crown: voice, riot, flight, quiet exit.
4. **Neighbours as characters with a memory.** Kept, with the memory made explicit rather than implied.
5. **Trust as arithmetic rather than sentiment.** Kept: decay to the middle, a betrayal costs more than gifts buy, frequency
   beats size.

## What we take from the outside analysis, and how it becomes a mechanism

1. **Legitimacy as its own quantity.** One number for the crown, moved by whether the year went well for the people
   (opinion), by whether the crown kept its own law (property rights, favouritism), and by the outcome of a war. Legitimacy
   is what makes a ruler's position a fact rather than a label: below a threshold, the succession weights shift toward a
   usurper, and the channels available to the people widen.
2. **Elite loyalty.** A small set of the powerful - the great houses, the big landholders, the court - whose loyalty is its
   own number, moved by how the crown treats property, by favouritism, and by whether their own fortunes rose. A crown with
   the people but not the elite falls differently from one with the elite but not the people; the model should be able to
   tell those apart.
3. **Institutional resistance.** Institutions the crown cannot simply overrule: the law, the tax custom, the guild, the
   school. Each makes a ruler's decision costlier the more it breaks precedent, which is how a reign constrains its
   successors without a script.
4. **Succession credibility.** Whether the heir is believed. A credible succession makes a bad year survivable; an
   incredible one makes a good year dangerous.
5. **A durable record of political events.** Not a chronicle for the reader, a table the model reads: what was done, to
   whom, in what year, and how it was answered. Every grievance and every kindness is a row, and the neighbours, the elite
   and the people each remember their own.

## What we reject, and why

- **A political system that acts on prices, wages or the harvest.** The outside analysis suggested no such thing, but it is
  the easy road and we are not taking it. Every effect goes through a seam that already exists, or it does not go.
- **A chronicle that describes history without constraining it.** If a record never changes a decision, it is decoration.
  Every row we keep must be read by at least one mechanism.
- **Numbers chosen to make a curve look like a real history.** Each authored number below is named, and the measurement that
  would settle it is written next to it.

## The mechanism list to build, with the number each one authors

| mechanism | authored number, named | what settles it |
|---|---|---|
| currents | how strongly schooling and hunger weight a household's leaning | do the currents' shares move when the economy moves, and return when it returns? |
| opinion | the weights of income-against-need, hunger, tax, favouritism, war losses | does opinion fall with hunger and a lost war, and recover within a reign? |
| legitimacy | the threshold below which succession turns dangerous | does a materially successful but illegitimate ruler actually lose the throne? |
| elite loyalty | how much favouritism buys, and how much a broken property right costs | does a crown with the people and not the elite fall differently from the reverse? |
| institutional resistance | the cost of breaking precedent, per institution | does a reformer's work outlive him, or die with him? |
| succession credibility | what makes an heir believed | does an incredible succession turn a good year into a crisis? |
| channels | the hunger and schooling thresholds for voice, riot, flight, quiet exit | which fires first as a kingdom worsens, and does the crown's answer change the next one? |
| neighbours | three to five characters with strength and temperament | does a war leave a scar that outlives the reign that started it? |
| trust | decay, betrayal cost, kindness frequency | does one betrayal outweigh ten gifts, and does a friend last centuries while another is lost forever? |
| the record | what counts as a grievance, and for how long | does a betrayal in year 200 still move a decision in year 600? |

## How it will be built, in Ahmed's order

1. The simulation first, as a standalone module that runs a thousand years on the kingdom the model already produces, so
   the politics can be measured before it is wired into anything.
2. The code after the simulation has shown what it does, not before.
3. The code run against the measurements above, with the failures kept in the document.
4. Only then wired into the model, so the king is advised by a politics that has been measured, and pushed.


# ===== NOOR-BRAIN-KINGDOM-GATE.md =====

# The staged gate: bad years, the kingdom research in the model, and what broke

New files: `Hardship.ts`, `Kingdom.ts`, `tests/noor-brain-kingdom-gate-test.ts`. One revision of my own file (`Failure.ts` gained a kind, "person"). No existing repo file touched.
Run: `npx tsx tests/noor-brain-kingdom-gate-test.ts` (about 30 seconds). Result of the final run: **0 of 6 band gates pass; 46 checks pass, 12 fail** (the added checks are the scenarios in section 7 and the diagnoses in section 8; the 12 failures are the same 12). That is the result; nothing was tuned to move it.

## 1. Bad years (`Hardship.ts`)
Two causes, both from a man's own life or his village's ground: sickness (likelier for the weak, the old and the hard trades; idles him 1 to 6 months) and the season (a bad year on land and water for the trades that work them: 12% of village-years, 30% to 55% of income; 3% of years hit every village). The season is the one shared cause and it is declared as such; villages draw it independently. Every figure is a CHOICE. Sources: Grossman 1972 (health wears with age), Scott 1976 (subsistence risk).
What it did in the town: skill now falls (207 man-years at 500 men over 20 years, 830 at 2,000, 4,233 at 10,000), because idle months fade it (Craft.ts). The missing source for skill fading is fixed.
What it did NOT do: **failure memory still blocks no move at any size (0 blocked)**, though men are poorer than subsistence for 2,141 man-years at 500 men. The memory is written (a poor year is remembered against his place and trade) and read only when he picks a place to move to. **Correction after the exposure audit (section 7):** my first reading, that nobody ever picks a place he failed in, was wrong. At 500 men, 86 men a run did pick a place they remembered failing in; the memory just never reached the avoid line, because one poor year weighs a third and a man avoids at 0.9. So the mechanism had chances and did not act on them, and that is a property of the authored weights, not an untested case. In the guaranteed-chance scenario it does act.

## 2. The kingdom research in the model (`Kingdom.ts`)
Borrowed ideas and where they are (idea numbers from `docs/research/KINGDOM-GROWTH-IDEAS-TO-BORROW.md`):
1. Growth by what coordination must be replaced: six experiments, one per band, each with the mechanism off and on.
2. Population growth and institutions apart: the whole town (`runKingdom`) grows by births and deaths; the institutions are switches.
3. Pressure is not population: cheating is present at 30 men and its edge is measured by size.
4. Cohesion is several things: kin help, memory, complaints and registry, price, kin elsewhere, open trades are six separate mechanisms.
5. Overlapping membership: a man belongs to a household, a village, a trade and a kin group at once; aid is carried through kin, not through any office.
6. Private against public: a man's memory is his own and holds only what happened to him (a man knows 10% of the cheaters at 500 men).
7. Limited circle: he is offered four dealings a year with men drawn from the town, never everyone.
8. Ways a simulation lies: the anti-fooling checks in section 4.
9. Claims labelled: every authored figure says CHOICE.
Within the three clashes: the king is the player and nowhere here; no council, court, school or inspector is used (the only offices used are the police office and the population registry, which Ahmed named); money is a ledger of claims and every aid is a pair of lines that sum to zero.

## 3. The staged gate
A gate passes when, over 30 seeds: without the mechanism the failure is at least the "fails at" line, with it the failure is at or under the "fixed at" line, the gap is more than twice its standard error, and 90% of seeds go the right way. These lines were written before the first run.
| band | failure | without | with | fails at / fixed at | verdict |
| --- | --- | --- | --- | --- | --- |
| 5 | households ruined by bad years, kin in the village | 0.53 | 0.28 | 0.10 / 0.06 | FAIL: appears, reduced a lot, not fixed; 63% of seeds the right way |
| 30 | cheater payoff over honest payoff, own memory | 2.40 | 1.81 | 1.3 / 1.1 | FAIL: appears, reduced, not fixed |
| 150 | same, memory only vs memory plus complaints at the police office kept at the registry | 2.39 | 1.11 | 1.15 / 1.05 | FAIL, narrowly: 1.11 is far better than 2.39 and over the 1.05 line |
| 500 | a trade fills up, no price signal vs price | 0.15 | 0.13 | 0.5 / 0.4 | FAIL: **the failure does not appear**; without the price signal a village's biggest trade is still only 15% |
| 2000 | households ruined in a bad year across villages, kin in the village vs kin in other villages | 0.39 | 0.30 | 0.10 / 0.05 | FAIL: appears, reduced, not fixed |
| 10,000 | father-to-son livelihood correlation, inheritance alone vs a boy may learn another trade | 0.96 | 0.52 | 0.6 / 0.5 | FAIL, narrowly: 0.52 is over 0.5 (10 seeds, not 30) |

What the failures say, plainly:
- Where the failure appears and the mechanism cuts it by a large, real amount but misses my line (bands 5, 30, 150, 2000, 10000), the mechanism works partly. The lines were mine.
- **Memory alone stops being enough between 30 and 150 men.** Cheater edge with memory only: 1.81 at 30, 2.39 at 150, 2.42 at 500, 2.43 at 2,000, 2.42 at 10,000; with no memory 2.40 to 2.48. At 150 men memory does almost nothing, and the complaint record is what holds (1.11). This is the one place the research's idea (personal trust stops scaling and something must replace it) shows up as a measurement here, and the research's own band of 150 sits right on it.
- Diagnosis, not a pass: a betrayal currently weighs 1.0 and a man avoids at 0.9, so with the two-year fading he holds a grudge for only about 111 days. At weights 1, 2, 3, 5 the edge at 30 men is 1.81, 1.34, 1.16, 1.00, and at 150 men 2.39, 2.17, 2.06, 1.95. So at 30 men the result is the length of a grudge, which is an authored number; at 150 men it is not. I did not change the weight to pass the gate.
- Band 500's premise failed: in this model the choice of trade already spreads men across a village (want and fit), so there is nothing for the price signal to stop at the moment of choice. The price already guards livelihood and movement, measured earlier, not the choice.

**First-run failures I kept and then corrected (the criteria did not move):**
- Bands 5 and 2000 first ran with every household given four mouths whatever its head earned. That contradicted the household's own child gate and ruined 87% of households at band 5 with or without kin (0.87 vs 0.87) and 83% vs 80% at band 2000. The experiment now gives each household only the children its head's livelihood carries with the 1.3 headroom, at most three, and six months of keep. The numbers in the table are the corrected run.
- The "nobody acts as one" check used the raw index of dispersion of marriage entries per year, which read 0.99, 1.46, 2.74, 7.66, 35.85 as the town grows from 30 to 10,000. That is mostly the start-up wave (the first cohort marries in the first years) and growth, not herding. I added a detrended index from year 6 (1 is chance): 0.67, 1.17, 1.10, 1.28, 1.93. Both are printed; the raw one still fails at 2,000 and 10,000 and I leave it failing.

## 4. The anti-fooling checks on the whole town, 20 years (30 seeds to 500; 15 at 2,000; 5 at 10,000)
Pass at every size from 30 to 10,000: growth arithmetic closes exactly (end = start + births - deaths) on every seed; age structure (under 15: 14% to 24%, 50 and over: 23% to 28%); choice diversity (wants entropy 0.93 to 0.98, the biggest want 20% to 26%); trades stay varied (entropy 0.78 at 30, 0.96 to 0.99 above); wealth gini about 0.31 to 0.36 and 31% to 34% of men change wealth fifth in ten years; growth 0.4% a year at 30 men, about 1.3% to 1.5% above; different seeds give different towns; information is partial (an honest man remembers 10% of the cheaters at 500 men).
Fail: the raw marriage dispersion at 2,000 and 10,000 (above); failure memory blocks no move (above); the kin-help control is empty: **almost no household was ever below essentials**: 0.10 household-years out of 1,098 per 20-year run at 500 men, so the kin help control is UNTESTED in the whole town (not failed): the aid was given 0.10 times and ruin was 0.00 with it, 0.03 without. I had guessed the child gate keeps houses inside their means; the audit shows the rarity but does not show why. The aid and the ruin it should prevent are shown only in the stripped-down experiments (bands 5 and 2000) and the guaranteed scenario.
Control passes: with memory switched off nothing is blocked by it; with no bad years nobody is ruined.

## 5. Everything already built, inside the same run
Movement (every village move goes through `decideMove` and carries its reason and cost), marriage (`enterHousehold`: the household move, the ask, the papers), the household and its purse (`householdYear`, aid pairs, ruin), births (`mayHaveChildIn`), failure memory, skill (`craftYear`, idle months from sickness), exploration (`lookElsewhere`: 285 journeys at 500 men, 5,521 at 10,000), trade (`takeUpTrade` with the village's crowd), want (`wantFor`). The earlier suites still stand on their own.

## 6. Honest limits
- The six experiments are small stylised games. A failure that appears when I remove the mechanism is partly by construction; what is informative is how large the gap is, whether it closes, and where it first opens (the memory table above). The whole-town checks are the stronger evidence.
- Cheater share (15%), four dealings a year, report and query rates (60% and 50%), payoffs, ruin line (six months' keep), kin group of five and "half of what he holds above two years' keep" are all CHOICES.
- The whole town uses a made-up father and mother for each starting man, as the courtship test did. Women do not work. The household bridewealth instalment is figured on the full year's income before the bad-year deduction.
- Band 10,000 experiments run on 10 seeds and the whole town on 5, to keep the run short; band 2000 whole-town on 15. Fewer seeds than the 30 asked for.
- Nothing here is wired into the game: all hooks are stack-only.

## 7. The exposure audit: did the mechanism have a chance to act, or did it fail?
Added on main's instruction, before any behaviour was changed. In the same seeds and shocks, with each mechanism on and off, the run counts in order: the eligible chances, the actions taken, then the outcomes. A zero in chances means untested, not failed. The staged gate stays marked failed either way.
Whole town, 500 men, 20 years, 30 seeds (mean per run):
| | chances | actions | outcome |
| --- | --- | --- | --- |
| a man whose rule said move: 1,254 | 86 had a remembered failed place among the options; **0** with that memory still above the avoid line | blocked 0; went anyway 86 | the memory-off run has no remembered places counted, so it cannot block (0 by construction) |
| household-years: 1,098 | **0.10** below essentials, all 0.10 with kin who could help | aid given 0.10 (kin help on), 0 (off) | ruined 0.00 with aid, 0.03 without |
Reading: failure memory is TESTED but did not act, because a single poor year weighs 1/3 and the avoid line is 0.9 (my authored weights; I did not move them). Kin help is effectively UNTESTED in the whole town: it had 0.10 chances per run.
Guaranteed-chance scenarios (the chance is built in, 30 seeds):
- Revisit: 200 men a seed have just failed three times in the one village their own rule sends them to. Memory off: all 200 go at once. Memory on: 200 of 200 are blocked on the day, 0 after one year, 0 after three years. A man who failed in a different village is never wrongly blocked (0). So the mechanism works when it has a chance, and it forgives within a year (a betrayal-sized failure of three fresh ones is held for only about 4 months by the same arithmetic as the cheating diagnosis; the half-life only matters past that).
- Aid: 50 kin groups a seed, one household struck to minus eight months of keep, four sound kin holding three years of keep. Without aid all 50 are ruined; with aid all 50 are saved (93.7 transfers on average); every pair of lines sums to zero.
What this does not show: that either mechanism matters at the frequency the town would meet it. The scenarios prove the mechanism works; the whole-town audit says how seldom it is called on.

## 8. Steering from a man's own bad years, and why no household goes under
Two questions main asked me to answer before changing any rule. Both answers are measurements; no number was moved and no gate counted as passed.

**A reason to leave from his own repeated failure.** `Movement.ts` (my own file, revised, 14 of 14 movement checks still pass) gained one OPTIONAL field on a man's own life, `failedHereAgain`, true when his own memory has crossed the avoid line for the place he stands in. It carries nothing about any other man. With it, a man who has failed where he stands year after year has a reason to move (and it costs him what any village move costs). Memory is written once a year, a poor year weighs a third, and a man crosses 0.9 only after about five poor years in a row, so this is the chronic poor, not the unlucky.
Whole town, 500 men, 10 seeds: 416 moves a run are decided for this reason, and 441 moves are actually made with it against 408 without. **Most poor men who want to leave cannot**: only about 33 more moves happen, because there is often no other village that carries their trade (and the same five-year lock applies). That is a real finding about the world as authored: poverty without an exit.
**Why the memory still cannot block a village move in the town (found, not fixed):** a man cannot move again for 5 years (the standard's lock, 1,825 days), but a memory of repeated failure is above the avoid line for at most about 111 days after the last failure. The lock outlasts the memory 16 times. By the time he may move again it has faded. So the memory can shape a man's coming back (86.6 men a run went back to a place they remembered failing in, after it had faded, which is the "try again" the research asked for) but cannot make him steer clear of a place for a village move. Steering clear would need the lock shortened or the memory lengthened. Either is a number I did not move.

**Why no household goes under.** Surviving households, 30 towns of 500 men: keep takes 53% of the head's income (income is 1.87 times the keep); sickness and bad seasons take 1.7% of it; 367 of 31,764 household-years ran at a loss (1.2%); the median household's lowest year-end purse is 7.9 months of keep and ruin needs minus 6. My earlier guess (the child rule keeps houses inside their means) was only half of it: the child rule demands 1.3 times, but heads actually earn about 1.9 times the keep, because a man must earn 24 a month to marry and what a trade pays is authored. And the bad years are mild for a head: only 5 of the 15 trades work land or water, a bad season hits 12% of village-years, and sickness is rare in a strong man in his prime. In the experiments (sections 3 and 7) the same bad years ruin households because those households are set thinner. Survivors only: a household ended by the head's death is not in these figures. So "no household goes under" is a property of the authored incomes against the authored hardship. Whether a real village is that safe is a design judgment, not something this run measured. I did not thicken the bad years to make kin help matter.

Marked as before: the 5-year lock is Sjaastad-style cost (a CHOICE in the Movement Standard); the 1/3 weight, 0.9 line and 2-year half-life are CHOICES in `Failure.ts`.


# ===== NOOR-BRAIN-ECONOMY-TRAITS-AND-FIRMS.md =====

# The traits and the five hundred firms

New files only: nothing in the kingdom layer was edited. The firm layer is an overlay. It reads the kingdom's world each
year and never writes back into it.

| what | where |
|---|---|
| the fourteen traits | `src/ai/noor-brain/economy/EconomyTraits.ts` |
| every number the firm layer adds, with its source | `src/ai/noor-brain/economy/EconomyFirmParams.ts` |
| the firm layer: founding, books, decisions, succession, closing | `src/ai/noor-brain/economy/EconomyFirms.ts` |
| the dossiers, the index and the summary | `src/ai/noor-brain/economy/EconomyFirmReport.ts` |
| recording a thousand years of the kingdom for the firms to read | `src/ai/noor-brain/economy/EconomyWorldTape.ts` |
| the traits checks | `tests/noor-brain-economy-traits-test.ts` |
| the firm checks | `tests/noor-brain-economy-firms-test.ts` |
| recording a long tape in chunks | `tests/noor-brain-economy-firms-tape.ts` |

## 1. The traits

A man's traits are made from three things and nothing else: what the world made of him (the engine's own thrift, risk,
industry and ability, the class and town he was born into, his schooling, how hungry his boyhood was, the trade his
father followed), whose son he is (the engine's own `inherit_trait`, 0.55), and his temperament, a fixed number per
person that is the same every time the model runs.

Nothing in a decision is random. Two men in the same seat differ only because their traits differ, and the checks show
it by changing one trait and nothing else.

**The hash had to be built, not translated.** The reference fixes a person's temperament with
`hashlib.blake2b(data, digest_size=8)`. Node's own hash cannot produce it: a truncated blake2b-512 is a different
function from blake2b-64, because the digest length sits inside the hash's parameter block. So blake2b-64 is implemented
here, and it is checked against values the reference itself printed - five keys of `unit()`, the temperament of one man
on all fourteen traits, and the inverse normal at seven probabilities, including both tails. They come back identical
to the last bit, not close.

**The formation table** is 22 lines, each tagged with its source. Four are the engine's own values (thrift to patience,
risk to risk, industry to conscientiousness, ability to ability). Eighteen are authored, and every one of them names
the simulation that would settle it; the reference left fourteen of them without a test, and those fourteen have one
here. The figures the research does fix are used as the research gives them and named as such: earnings per standard
deviation of the Big Five (Vella 2024), patience and saving (Falk et al. 2018), perceived against actual intelligence in
emerging as a leader (0.60 against 0.27), power not rewiring a man (Many Labs 3), and the trust game's 60% sent and 34%
returned.

**What the checks say** (17 of them, all green):

- the hash, the temperament, the inverse normal and three formed people, one of them a son, are the reference's own
  numbers to the bit;
- the same key forms the same man; two people of one origin differ;
- origin moves traits: over two hundred people each, the schooled town-born average 0.84 of openness against 0.09 for
  the unschooled of the land;
- a son carries about half his father's greed: father -0.19, mean son -0.09, expected about -0.10;
- temperament is standard normal: mean 0.02, spread 1.02 over four thousand people;
- power does not rewire a man: no code path changes a trait because of a seat, and `at(age)` depends on age only;
- maturation moves exactly the three traits the research names (conscientiousness, neuroticism, power) between 20 and
  40, and nothing else;
- the three research transfers the firm layer leans on hold: a more conscientious man runs a firm slightly better, a
  board sees forcefulness as well as ability, and patience raises the odds of having saved (0.307 against the 0.267
  baseline).

## 2. The firm layer

Five hundred firms over a thousand years. Founders are townsmen the kingdom itself produced; leaders are made by the
traits module out of the same world.

- **Founding.** Each year the tape offers the townsmen who could have opened a workshop. Each is scored: trait pulls
  (risk, need for achievement, openness, locus, extraversion, patience), his own stake against the entry cost, the market
  he sees, and a windfall term when his inheritance is at least twice an entry cost. Above the threshold he opens, and
  the log keeps the terms that decided it.
- **The kind of venture.** The reference computes situation terms for each kind and then filters them out, leaving the
  trait sum plus the engine's own rule (a townsman with skill and cash opens a trading house, one with little skill a
  service house, everyone else a workshop). That is reproduced as it stands, and said here rather than tidied away.
- **Every year.** A leader may take up a better method, buy a patron, sell abroad, hide half his tax or pay it, and the
  crown takes its levy, extorts where property is not held, and the man gives to the poor by his piety. Each decision
  is a score whose three largest terms are written into the log with the decision. Production is the engine's own form,
  with the man at the head shifting output by the earnings-per-standard-deviation figures.
- **Luck is keyed, never drawn at decision time.** Fire, a lost cargo, a leader's death, a caught tax cheat, a grown son
  existing: each is a hash of (seed, firm key, year, kind). Two firms given the same key meet the same luck, which is
  how two men can be put in one seat.
- **Succession.** On death or retirement the firm goes to a grown son or to the best of three outside candidates, chosen
  by the old leader's piety, agreeableness and hunger for power, with the son's selection score against the best
  outsider's. A death passes the firm to the son with no choice in it, as the reference has it.
- **Closing.** Insolvency under 0.3 of capital, or as many losing years as the leader's patience, locus and neuroticism
  allow (one to five).
- **The ceiling.** The tracked firms may hold at most half the capital of all the kingdom's firms in a year; what the
  market cannot absorb stays as cash in the firm and equity is unchanged.

## 3. The same numbers, on the reference's own world

The reference's own thousand-year tape is in the repository as a fixture (the B3 soil world: soil depletion 0.03,
recovery 0.005), together with its own index of the five hundred firms. Running this port on that tape reproduces the
reference's index **cell for cell: all 500 firms, all fifteen columns, no differences**. Everything the brief asked to
match matches:

| | reference | this port |
|---|---|---|
| firms founded, and the last founding year | 500, year 591 | 500, year 591 |
| survival at 1, 5, 10, 25, 50, 100 years | 96.4, 72.6, 53.0, 10.6, 1.8, 0.0% | the same |
| successions, and how many to a son | 229, 77 | 229, 77 |
| years the capital ceiling bound | 248 | 248 |
| workshops, trading houses, service houses | 100, 385, 15 | 100, 385, 15 |
| founders from nothing, from family money | 215, 285 | 215, 285 |
| outcomes: lost, grew, surpassed itself | 260, 165, 75 | 260, 165, 75 |
| biggest house | F352, peak capital 17,213 | F352, 17,213.11 |
| its best leader | Intef 1fb, 4.97 points a year above his trade | the same |
| recorded acts | 10,105 | 10,105 |
| firm-years measured | 6,604 | 6,604 |
| the man's share of the spread | 37.8% firm, 9.8% leader beyond it | the same |

**What "the share of the spread" means**, since the number is quoted in several places and was not defined before now.
For every leader-year, take the return on equity, clip it to plus or minus one, and subtract the benchmark for that
firm's sector and that year: what is left is the leader's excess return. The spread is the variance of that excess. It is
then split two ways - between firms, and between leaders - and each share is corrected for the number of groups it is
estimated from, because a group with few members explains more variance by accident than it deserves. "Firm" is the
corrected share of the spread that firm identity explains. "Leader beyond it" is the corrected leader share minus the firm
share: the extra a particular man explains over his own firm's average. Both are shares of one variance, so they need not
sum to one, and a negative number would mean the grouping explains less than chance.

The checks behind that table, 23 of them, all green: the same man in the same seat meets the same history, trait for
trait; two opposite men in that seat part (sixteen recorded decisions against fifteen); eleven of the thirteen traits
the check varies move something in that seat over a hundred and twenty years, and the two that do not - trust and locus -
are named rather than left out. The fourteenth trait, ability, is not varied there because it is the seat's own skill
rather than a character trait: the check that varies character holds ability fixed on purpose. no firm's know-how ever passes the kingdom's tech, on all 6,604 firm-years; every firm's books
close to a part in ten billion; every firm's file runs from its founding to its closing or the end; every recorded act
names who, why and what; the run is deterministic; the placebo, with every leader the average man, is checked beside
the real one; and the index matches the reference's own file cell for cell.

One difference in the rendering, stated rather than smoothed: the dossiers print a decision's numbers as compact JSON
where the reference prints them with spaces, and a whole-number float prints as 0 where the reference prints 0.0. The
numbers themselves are the same; only the spacing differs. The index, which is the machine-readable record, matches
exactly.

## 4. Our own kingdom's tape

The recorder runs this repository's own kingdom - brakes on, culture and schooling emerging, the line of rulers on, the
B3 soil settings - and records, year by year, the world a firm meets plus a trait-blind sample of forty townsmen who
could have opened a workshop. It is resumable: a snapshot every five years means a recording cut short by the machine's
time limit costs five years, and years already in the file are never recorded twice. **The thousand years are recorded
in full**, and the numbers below are the firms' run on that whole world.

That world is not the reference's. The two kingdoms part company at about year 45 (see the brakes document), so the
firms founded on our tape are not the reference's five hundred. On our thousand years:

| | our tape, 1,000 years |
|---|---|
| firms founded, last founding year | 500, year 615 |
| survival at 1, 5, 10, 25, 50, 100 years | 98.0, 75.4, 50.4, 11.4, 2.4, 0.0% |
| successions, of which to a son | 242, 70 |
| years the capital ceiling bound | 275 |
| alive at the end | 0 |
| founders from nothing | 195 |
| firm-years measured | 6,822 |
| the man's share of the spread | 31.1% firm, 9.6% leader beyond it |

The shape is the reference's: firms die young, the few that live grow large, most of the spread is the firm rather than
the man, and the men still add about a tenth beyond it. The levels differ because the world differs. One difference
worth naming: this kingdom's people rise to 458,291 by year 575 and fall back to 337,773 by year 1,000, so the last
firms found their markets in a shrinking country, and the firms that survived the end of the run are none.

## 5. Sweeping the authored numbers

Eight runs on the reference's tape, moving one authored choice at a time. The point is not to find a setting that looks
good; it is to show how much of the result rests on each choice and in which direction.

| variant | firms | last founded | alive at the end | survival at 10 y | at 25 y | years at the capital ceiling | from nothing | successions | firm share of the spread | leader beyond it |
|---|---|---|---|---|---|---|---|---|---|---|
| base, every number as registered | 500 | 591 | 0 | 53.0% | 10.6% | 248 | 215 | 229 | 37.8% | 9.8% |
| trait pull 0.15 (weak character) | 500 | 590 | 0 | 50.4% | 10.0% | 228 | 225 | 224 | | |
| trait pull 0.70 (strong character) | 500 | 595 | 0 | 53.2% | 9.6% | 217 | 217 | 222 | | |
| founders endowed at a quarter | 500 | 589 | 0 | 50.8% | 7.2% | 170 | 172 | 200 | | |
| no world market | 500 | 591 | 0 | 48.2% | 7.0% | 172 | 215 | 193 | | |
| labour choice on | 500 | 591 | 39 | 92.6% | 84.8% | 970 | 215 | 5,017 | | |
| placebo: every leader the average man | 500 | 582 | 0 | 40.4% | 0.6% | 59 | 443 | 161 | 10.3% | 3.6% |
| cohort capped at 250 firms | 250 | 341 | 0 | 55.6% | 13.6% | 220 | 84 | 114 | | |

What the sweeps say, plainly:

- **The character numbers are not doing the work.** Taking the trait pull from 0.15 to 0.70 moves survival at ten years
  by less than three points and the ceiling years by a tenth. Anyone claiming the traits explain this world would be
  overclaiming; they tilt decisions, and the world decides.
- **The placebo is the honest baseline, and it is much weaker.** With every leader the average man, survival at ten
  years falls from 53.0% to 40.4% and at twenty-five from 10.6% to 0.6%; the firm's share of the spread falls from
  37.8% to 10.3% and the leader's beyond it from 9.8% to 3.6%. So the men do matter - about a quarter of the spread is
  the man rather than the house - but a real leader is worth more than an average one mostly by keeping the firm alive.
- **Founders' endowments and the world market are load-bearing.** Cutting the endowment to a quarter, or switching the
  foreign market off, costs about a third of the firms that would have reached twenty-five years. These are the two
  authored numbers with the most leverage, and they are named as authored.
- **Labour choice is not a knob, it is a different world.** With it on, firms stop closing (92.6% alive at ten years),
  the ceiling binds almost every year, and there are 5,017 successions against 229. That is not a better result; it says
  the closing rule and the hiring rule interact so strongly that they cannot be swept independently. The reference has
  the same option and does not use it; it is off by default here for that reason, and this is the measurement that says
  why.

## 6. What is authored, and what is not

Fifty-three numbers in the firm layer are registered with their source: research (a figure from the distilled research,
not source-checked by us), derived (arithmetic on one), engine (read from the kingdom layer at run time) or authored
(chosen by hand, with the test that would settle it). The registry prints in full at the end of every summary the layer
writes, so a reader never has to take a number on trust.

The largest authored choices, named: the trait pull (0.35 score units per standard deviation), the founding threshold,
the cap of 500 firms with at most one founding a year, the world-market index abroad (persistence 0.90, spread 0.10,
export premium 1.15), the cost and horizon of taking up a better method, the patron's price and gain, the chances of
being caught hiding tax under each kind of king, and the thresholds that sort a firm's story into lost, stayed, grew and
surpassed itself. Every one of them says which sweep would overturn it, and the sweeps above are those measurements.

The research figures are checks, not inputs: survival against the BLS establishment figures (the model's firms outlive
the research's at one, five and ten years and die faster from twenty-five), the 62% family-transfer figure (an outcome
here, not an input), and the CEO variance range (8.7% to 17.7%, one contested 38.5%). Nothing was moved toward any of
them.

## 7. What this does not say

- It does not say a real firm would do this. The world it reads is a model's world, and the mechanisms it uses are
  mechanisms, not measured history.
- It cannot give the founders a father's trade: the kingdom keeps no parentage for the men it makes, so a founder's
  family trade is recorded as unknown. Sons of firm leaders do carry their father's traits and trade.
- It has no named towns, one urban flag; firms sit "in town".
- It has no world market of its own: the demand index abroad is authored here.
- Its leaders are made from the world they were born into and the temperament they were given, and the checks can show
  that the traits move decisions, not that this is how a man's character really forms.
- The thousand-year recording of our own kingdom stands at 575 years. It resumes from its own snapshot and will be
  finished; until then the numbers in section 4 are a 575-year run and are labelled as one.

## 8. Making the run answerable

An outside analysis of this work asked for one thing above all: not more behaviour, but observability. For any firm the
model should be able to say why it survived, why it grew, why it failed, how much came from the leader, how much from the
starting position, and which constraint changed the answer. The diagnostics module does that on a finished run, and its
eleven checks are green. On the reference's thousand-year world:

- **Why firms die.** Of 500 closings, 9 ran out of capital and **491 ran out of patience**. The insolvency rule is
  almost never the thing that closes a firm; the losing-year tolerance, which the leader's own patience, locus and
  neuroticism set between one and five years, is what closes nearly all of them. That was not visible before, and it
  changes what the traits are doing: they are not mainly deciding how well a firm trades, they are deciding how long a
  man keeps a losing house open.
- **What the capital ceiling costs.** It bound in 248 of the thousand years, cut 2,582 firm-years, and moved **339,166
  of capital out of the tracked firms: 25.9% of all the firm capital the run ever recorded.** The worst single year was
  503, with 5,797.6 moved out of the firms in one year. A quarter of the tracked capital never reached the firm that
  earned it.
- **What the food price did.** It has not moved since year 485: 516 years at exactly 9.000, after a single jump of
  +3.413 in year 484. A market that clears does not sit on one number for five centuries to three decimals. This is a
  price being stopped at a maximum, and it is the first thing to fix in the kingdom layer.
- **What the people did.** The population peaked at 515,925 in year 585 and ended 34.2% lower, with 149 falling years,
  the worst a loss of 289,796 in a single year. While it was falling the food price sat at its maximum and only 3.9% were
  hungry. A kingdom losing a third of its people while nobody is hungry is not a famine; something else is going on, and
  the accounting now names it instead of guessing.
- **What a leader was worth, in the seat itself.** The same firm, the same world, an average man in the chair: the
  biggest house (Bintanath, firm 352) ended with 9,603 against 22.5, and 23 of its 24 recorded decisions were ones an
  average man would not have taken. A middle house ended with 3.3 against 27.4 for the average man - in that seat the
  average man did better. The smallest ended 1.7 against 1.8. So the leader is not worth a fixed amount: in one house he
  is the whole story, in another he is nothing, and in a third he is worse than nobody in particular. That is the honest
  answer to "how much came from the leader", and it is why the population-wide sweep looked flat while the placebo did
  not: the effect is in the tail, not in the average.

What this section changes in the document above: nothing is withdrawn, but two readings are corrected. The sweep's
flatness is not evidence that character does not matter; it is evidence that raising one coefficient across a whole
population moves the average little while moving the extremes enormously. And the capital ceiling is not a safety rail:
it is one of the most active economic rules in the model, and it is the first candidate for replacement by competition
that arises from prices and demand rather than from a share restriction.

## 9. Competition in place of the capital ceiling, and the price that stopped

An outside analysis of this work said the capital ceiling was too active to be a safety rail and that, if it stood for
competition, competition should come from the market. Both parts are now measured.

**Three rules, one world, the same founders.** The ceiling (the default) holds the tracked firms to half the kingdom's
firm capital. Competition by efficiency shares the tracked market out by each firm's know-how against the best firm's,
and a firm holding more custom than its efficiency earns has the excess turned into cash it cannot reinvest; nothing caps
the firms as a group, so a better firm may grow without limit. Neither rule does neither.

| | biggest house | top five share of peak capital | survival at 25 y | leader's return at the top tenth | years the rule bound | capital moved |
|---|---|---|---|---|---|---|
| the ceiling | 17,213 | 40.3% | 10.6% | 30.30% | 248 | 339,166 |
| competition by efficiency | 30,166 | 46.2% | 11.0% | 36.33% | 537 | 1,049,606 |
| neither rule | 15,691,523 | 98.6% | 9.8% | 39.46% | 0 | 0 |

Competition lets the good firm grow and pays the good leader more, and still stops the runaway that happens when no rule
is there at all. It is a more active rule than the one it replaces - it binds in 537 years against 248 - and that is
reported rather than smoothed: it intervenes more often, but on a reason that comes from the firms' own efficiency rather
than from a fixed share of the kingdom's capital. Its one authored number is the elasticity of a firm's share to its
relative know-how, and its note says so.

**The traits with the ceiling out of the way.** The ten-year survival spread between weak and strong character is 2.80
points with the ceiling and 3.20 points without it. The ceiling does flatten the traits, but it is not the whole
explanation; the effect stays small even with no ceiling at all, and the per-firm counterfactual in section 8 says why:
the average is the wrong place to look for character.

**The food price, and its exact cause.** The price is updated as the current price times (demand over supply) raised to a
price adjustment, and then clipped between 0.3 and 9.0. Demand stays above supply, so the price rides up and sits on the
9.0 clip from year 485 to the end of the run. There is a second consequence in the same place: the share of a household's
spending that goes to anything other than food is computed as 1.2 times (1 minus price over 1.05), clipped to between
zero and 0.85, which is negative at a price of 9 and therefore zero - so the kingdom stops buying anything but food for
five hundred years. Two effects, one cap. Fixing it means letting supply respond instead of stopping the price, and every
number measured on that world would then need re-measuring, which is why it is recorded here and not changed.

## 10. The corrected world: what happens when the price is allowed to speak

Everything above was measured on the world as it stands, with the price of food stopped at 9.0. This section re-measures
the same things on the world the stop removed, so that the food fix is not a change nobody checked.

**The corrected thousand-year recording.** The kingdom is seed 20261205 with the brakes on, culture and schooling
emerging, the line of rulers on, and the B3 soil settings - the same world as section 4, with the price rule of section 9
in place of the stop. It agrees with the earlier 520-year run exactly, year for year, up to year 520: price 9.515, people
205,931. Then it does not settle at a dearer price, it collapses.

| year | price of food | people |
|---|---|---|
| 500 | 0.820 | 151,853 |
| 510 | 1.007 | 162,950 |
| 520 | 9.515 | 205,931 |
| 531 | 768.89 | 180,604 |
| 600 | 0.603 | 127 |
| 1000 | 0.482 | 48,488 |

The stopped world reached 515,925 people at its peak in year 585. The corrected world never gets there, falls to a few
hundred by 600, and ends at 48,488 - a tenth of the peak, with food cheap because almost nobody is left to want it.

**Why it falls, year by year.** The food account and the ground say it plainly, and it is not a price effect and not a
labour shortage:

| year | people | cropped land | soil | soil multiplier | hands working the land | food grown | sold |
|---|---|---|---|---|---|---|---|
| 480 | 121,970 | 55,951 | 0.468 | 0.684 | 54,488 | 66,143 | 37,289 |
| 492 | 135,387 | 58,756 | 0.356 | 0.597 | 58,595 | 62,101 | 40,025 |
| 504 | 155,777 | 65,515 | 0.225 | 0.474 | 65,980 | 56,311 | 44,238 |
| 516 | 182,938 | 75,753 | 0.070 | 0.265 | 72,102 | 37,214 | 13,204 |
| 522 | 216,137 | 78,497 | 0.050 | 0.224 | 76,567 | 30,576 | 6,512 |

The ground has 140,000 of arable and the kingdom crops 56 per cent of it by year 522. Fertility falls 0.03 for every
share of ground cropped and recovers only 0.005 for every share left alone, so it slides from 0.468 to its floor of 0.050
and the multiplier on every harvest goes from 0.684 to 0.224. Food grown falls by more than half while cropped land rises
by 40 per cent and the hands working it rise by 40 per cent. The kingdom starves with more people, more fields and more
hands than it had when it was fed, because the fields are worn out.

**A reading I got wrong, and the measurement that corrected it.** I first read this as farms starved of labour - the
farms' stated need for hands ran at about twice the landless hands available - and I reported it that way. A rule that
lets ground a household cannot work out to households with hands was then built (EconomyLandTenancy) and measured on the
same history: the kingdom ended at exactly the same place, 127 people at year 600 with the same prices, year for year.
The reason is in the same table: 89,274 adults were available against 76,567 hands actually used, so the farms were
staffed and the landless-hands figure was measuring the wrong pool. The negative result stays here because it is the only
thing that settled the question.

**The three answers, measured.** Three rules were built and measured on that same history, each an authored strength and
each marked so (EconomyFoodSupply): new ground cleared while food is dear, imports bought at half again the price out of
the treasury, and know-how raising what the same ground grows.

| rule | peak people | people at year 600 | treasure at 600 |
|---|---|---|---|
| new ground | 250,030 | 861 | 11,481 |
| know-how | 248,983 | 736 | 17,975 |
| no answer | 218,375 | 127 | -51,413 |
| buying abroad | 234,264 | 98 | 473 |

Every one of them ends in the same place: a quarter of a million people turned into a few hundred. What they change is
when the fall starts and who is left at the end. At year 520 the order was know-how first by a wide margin (price 1.35
against 9.52); at year 600 it is new ground first, because fields keep paying after the crash and know-how does not. Both
readings are in the file, because the ranking flips and a reader should see it flip rather than be told one number.

**The firm layer on the corrected world.** Five hundred firms founded on the corrected recording:

| | corrected world | the four seeds, world as it stands |
|---|---|---|
| survival at 10 years | 45.0% | 51.8 - 53.0% |
| survival at 25 years | 9.0% | 8.6 - 10.6% |
| firm share of the spread | 30.5% (24.6 adjusted) | 27.2 - 37.8% |
| leader beyond the firm | 8.7% (7.6 adjusted) | 7.2 - 10.4% |
| firms still trading at the end | 0 | not measured |

The shares land inside the old ranges. The one figure outside them is ten-year survival, down to 45.0 from a floor of
51.8. In plain words: fixing the food price changes how many people there are and when they die, and it does not change
what a house is worth or how much of a man's fate his own house explains. That is a good sign for the firm layer - it is
not leaning on the broken world.

**The sweeps, on the corrected world.** The same eight variants as section 5, on the corrected recording:

| variant | firms | alive at the end | survival at 10 y | survival at 25 y | years at the ceiling | from nothing | successions | firm share | leader beyond |
|---|---|---|---|---|---|---|---|---|---|
| base, every authored number as registered | 500 | 0 | 45.0% | 9.0% | 303 | 161 | 192 | 24.6% | 7.6% |
| trait pull 0.15 (weak character) | 500 | 0 | 42.8% | 5.6% | 291 | 160 | 183 | 27.2% | 5.7% |
| trait pull 0.70 (strong character) | 500 | 0 | 43.8% | 9.0% | 326 | 152 | 191 | 26.0% | 7.7% |
| founders endowed at a quarter | 500 | 0 | 43.8% | 8.0% | 315 | 129 | 183 | 19.3% | 4.2% |
| no world market | 500 | 0 | 40.6% | 4.6% | 238 | 161 | 168 | 42.7% | 5.4% |
| labour choice on | 500 | 3 | 78.4% | 66.0% | 900 | 161 | 1,729 | 2.1% | 5.7% |
| placebo: every leader the average man | 500 | 0 | 37.0% | 4.0% | 171 | 427 | 160 | 11.1% | 3.0% |
| cohort capped at 250 firms | 250 | 0 | 56.4% | 12.0% | 246 | 79 | 128 | 23.3% | 6.3% |

The directions are the same as on the world as it stands, which is the useful part: weak character still shortens a
house's life (25-year survival 5.6 against 9.0), the placebo still fails hardest (4.0), taking the world market away still
concentrates the spread on the firm itself (42.7 against 24.6), and letting a man choose his labour still changes
everything (66.0 against 9.0, with 1,729 successions against 192). Nothing here was tuned; the corrected world simply
gives the same answers about the layer as the old one did.

**The four seeds, on the corrected world.** The layer's own keyed luck run on four seeds over the corrected recording
(the same four seeds as section 4b):

| seed | survival at 10 y | survival at 25 y | survival at 50 y | firm share | leader beyond | alive at the end | from nothing |
|---|---|---|---|---|---|---|---|
| 20261205 | 45.0% | 9.0% | 1.6% | 24.6% | 7.6% | 0 | 161 |
| 1 | 45.0% | 8.6% | 1.6% | 25.5% | 7.9% | 0 | 161 |
| 2 | 45.4% | 9.2% | 2.0% | 22.6% | 4.6% | 0 | 161 |
| 3 | 44.4% | 8.6% | 2.4% | 19.0% | 7.0% | 0 | 161 |

Against the world as it stands (10-year survival 51.8 to 53.0, 25-year 8.6 to 10.6, firm share 27.2 to 37.8, leader 7.2 to
10.4), the corrected world is tight on survival (44.4 to 45.4 at ten years, 8.6 to 9.2 at twenty-five) and lower on both
shares: the firm explains 19.0 to 25.5 per cent of the spread instead of 27.2 to 37.8, and the leader 4.6 to 7.9 instead of
7.2 to 10.4. The honest reading is that in a kingdom that falls to a few hundred people, there is less of an economy for a
house to explain - so the shares fall with it. That is a real movement and it is reported as one, not smoothed: the firm
layer's arithmetic is the same, the world it is measured in is smaller.

**The firm diagnostics on the corrected world, and where they stop being readable.** The diagnostics were run on the
corrected recording, and the first result is real: of the five hundred houses, 87 close insolvent and 413 out of patience,
against 9 and 491 on the world as it stands. In a kingdom whose food price runs, a house dies of money nine times more
often.

Past the fall, the same diagnostics stop meaning anything, and that is reported rather than printed as a finding:
- the price of food reaches 931,914 and its largest single move is a drop of 394,915, because the price is unbounded and
  the kingdom is down to a few hundred people;
- the ceiling binds in 303 years and moves 957,567 of capital against a gross of -13,726,107,945, so the share moved
  comes out as 0.0 per cent - an artefact of money that has lost its meaning, not a result;
- the biggest house ends at 43,555 against 28,864 for the same house with an average man, which is not the same comparison
  as section 8 and must not be read as one.

The honest conclusion is a limit on the re-measure itself: the corrected world is a usable measurement world only until
the fall, around year 520. Beyond it the numbers are arithmetically valid and economically meaningless. So the firm layer
cannot be re-measured over a thousand years on this world until the ground is fixed; the figures above hold up to the fall,
and the documents say where they stop.

**The firm layer on the fixed world.** The world with the worked fallow and the ground limit - the first corrected world
that holds its thousand years (section 10 above, and the supply file) - recorded as a tape and run with the layer's own
keyed luck on four seeds:

| seed | survival at 10 y | survival at 25 y | survival at 50 y | firm share | leader beyond | from nothing |
|---|---|---|---|---|---|---|
| 20261205 | 56.2% | 15.6% | 6.6% | 19.5% | 9.1% | 126 |
| 1 | 56.4% | 15.8% | 6.0% | 19.4% | 8.4% | 126 |
| 2 | 57.0% | 17.0% | 7.0% | 19.1% | 9.5% | 126 |
| 3 | 55.2% | 16.4% | 6.0% | 21.4% | 6.0% | 126 |

Against the world as it stands (10-year 51.8 to 53.0, 25-year 8.6 to 10.6, 50-year 1.0 to 1.8, firm share 27.2 to 37.8,
leader 7.2 to 10.4), firms on the fixed world live markedly longer - 15.6 to 17.0 per cent reach twenty-five years against
8.6 to 10.6 - while the firm's share of the spread falls to 19.1 to 21.4. Both movements are real and both are reported:
a kingdom that grows steadily and swings rather than collapses keeps its houses alive longer, and a smaller economy leaves
less for a house to explain. The traits' direction is unchanged on every seed.

This is the world the firm layer should be measured in from now on: it is the only one of the three that neither lies in
the price nor eats its ground.


---

# PART TWO: THE MEASUREMENTS


# ===== THE-DECISION-AID-ON-THE-REBUILT-HARNESS-ONE-LEVER-REACHES-THE-BAND.md =====

# The decision aid on the rebuilt harness: one lever reaches the band, and it removes every employer

**What the village is made of, first line as the rule says:** ten player plots on a twelve-by-twelve grid, five empty at the
start. Built: a well, a sea, a farm and a house (the four the certification gate's own construction uses), a crown cafe on
the last empty plot, and a private shop on the plot the crown's own shop building stands on. Six to nine adults, forty gold
each, the crown's staffed posts paid daily, thirty-six months, the six certification seeds, the daily pay path. Where a line
below says "no posts", every crown post is unstaffed and its building cleared, and the worker is unseated with it.

## The ladder, measured on the same six seeds

| kingdom | per seed, poverty settled | mean |
|---|---|---|
| crown's cafe only, three paid posts, no private shop | 20.0, 0, 11.6, 0, 12.5, 12.5 | **9.4%** |
| the same with a private shop across the street | 40.5, 25.0, 4.2, 14.3, 23.8, 33.3 | **23.5%** |
| crown's cafe only, **no paid posts at all** | 40.0, 62.5, 62.5, 30.0, **72.4, 72.6** | **56.7%** |
| the four living buildings removed, with the employer | 39.7, 50.0, 0, 42.9, 28.6, 62.5 | 37.3% |

## The answer

**One lever reaches his band: the crown stops paying any wage, and there is no private employer either.** On that kingdom two
seeds of six land inside the band at 72.4 and 72.6 per cent, and the mean is 56.7, so even the lever that reaches it does not
land there on every seed.

**Every kingdom with an employer in it is far below the band**: 9.4 per cent with the crown as the only employer, 23.5 with a
private shop as well. Taking away the four living buildings does less than taking away the wages: 37.3 against 56.7.

So the sentence for him, in the same shape as before but now measured on a kingdom that lives: **his band is a kingdom with no
employer in it.** The model reaches 66 to 72 by paying nobody. That is not a dial a player would turn, and it is the honest
answer to "what would make the band reachable" - the answer is that only one thing does, and it is not an economy.

## What is not established

Whether the no-wage kingdom **keeps** that level or empties, which is the question the daily-birth path answers and this
harness does not run. A kingdom with no wages may hold its poor at 72 per cent or lose them, and the difference decides whether
the band is a state or a moment. That is the next measurement, and it is the last one standing between this and a sentence he
can act on.


# ===== THE-TRAIL-39-THEN-8-THEN-23-AND-A-HALF.md =====

# The trail: 39, then 8, then 23.5, and the relief rules on the village that feeds itself

**The number moved twice tonight and each move is kept here with what was wrong about the one before it.** The trail is the
evidence that the number being looked at was checked.

## The trail

| reading | kingdom it was measured in | what was wrong |
|---|---|---|
| **39.0%** | a shop and a cafe on empty ground, nothing else | the village had no well, no sea, no farm and no house: no births, no subsistence. It emptied itself by year nine. |
| **8.0%** | the same plus a well, a sea, a farm and a house | the private shop had not been placed, so this was a kingdom with one employer and full employment; the readings were also not reproducible once the shop was placed. |
| **23.5%** | the same, with the private shop on the plot the crown's own shop building stands on | nothing found. **Run twice end to end, identical to the decimal: 40.5, 25.0, 4.2, 14.3, 23.8, 33.3 on both runs.** |

The village, described first as it must be: ten plots, five empty; a well, a sea, a farm and a house built; a crown cafe on the
last empty plot; a private shop on the plot the crown's own shop building stands on; six to nine adults, forty gold each;
three paid crown posts; thirty-six months; the six certification seeds; the daily pay path.

**His band of 66 to 72 per cent is 43 to 49 points above this kingdom.**

## The relief rules on it, sixty seeds, direction counted, cost beside gain

| rule | median poverty | better | worse | same | gold paid, 36 months | per seed |
|---|---|---|---|---|---|---|
| none | 13.8% | — | — | — | 0 | 0 |
| asset-tested | 11.3% | 10 | 1 | 49 | 3,472 | 57.9 |
| record-tested | **4.2%** | **25** | 1 | 34 | 9,369 | 156.2 |

**Both rules help and neither ever hurts on more than one seed.** The record rule cuts the median by two thirds, on 25 seeds of
60, at 156 gold a seed; the asset rule cuts it by a sixth, on 10 seeds, at 58 gold a seed. So the record rule buys four times
the improvement for under three times the money, and it is the one that reaches the households the asset line misses.

**This is his own Dec 6 question, measured on a kingdom that feeds itself and has a private employer**: the relief line, the
shop share, wages paid, and what poverty does. The answer is that a relief line of this kind does work here, which is the
first time tonight that a rule has been measured on a kingdom anyone would play.

## What is still not established

**Whether this village holds its population to thirty-six months on the game's own path.** The harness runs the monthly
processor, which does not run the daily birth step; the game's own path on this construction grew from ten adults to
thirty-one in four months. The population here is a starting population plus whatever the monthly path does, and that is not
the same thing.


# ===== THE-EMPTYING-WAS-THE-CONSTRUCTION-NOT-THE-MODEL.md =====

# The emptying was the construction, not the model, and the cause is named

The question was whether my certification harness emptied because of the model or because of the village I built. It is the
village, and the missing pieces are four buildings.

## The measurement that settles it

The same village, the same seed, run through **the game's own path** rather than my hand-rolled month loop, twelve months:

| construction | population, months one to four | at twelve months |
|---|---|---|
| a shop and a cafe only (my certification kingdom) | 10, 5, 5, 5 | **five people, no births, and it keeps falling** |
| the same plus a well, a sea, a farm and a house | 14, 30, 34, 46 | still growing when the run ended |

**The village with no farm, no well, no sea and no housing beyond the starting house cannot feed or house children, so it
never has any.** It loses people and gains none, and that is the emptying I reported as a property of the kingdom. Add the
four buildings the certification gate's own construction uses and the same village grows from ten adults to thirty-one in
four months.

So the earlier conclusion was wrong in the direction that matters least and the correction is worth more than the original:
**the model does not empty its villages, my village was not a village.** It had commerce and no subsistence.

## What that means for every number measured on it

Everything from the certification harness, the 39 and the 22, the relief results, the crown's takings, the wage bill, the
dial, was measured in a place that could not reproduce. The readings are not wrong about what happened in that place; they
are readings about a place that has no children in it, which is not a kingdom anyone would play.

**The band question has to be measured again on a construction that holds a population**, which means the gate's four
buildings plus the shop and the cafe, and that is the next run's work. Nothing else should be measured on the old harness.

## What is still not established

Whether the holding construction holds for **five years**. The run above reached month four with the population still
growing, and the game's own path costs between five and a hundred seconds per month as the population rises, so a five-year
reading is hours of compute across many short resumable runs. It is worth spending only after the harness is rebuilt, because
the question "does it hold" is now answered for the construction that has a farm in it, and the remaining question is
whether it *stays* held.


# ===== THE-PARENT-LINK-AND-THE-FIRST-MOBILITY-READING.md =====

# The parent link, and the first reading of a question the model could not ask

**What the village is made of, first line as the rule says:** the Noor Brain's own year, forty years, six seeds, the model as
it stands with the parent link added. No game kingdom is involved in this measurement; it is the economy's own people.

## The deviation, stated as one

**Two deliberate deviations from the reference now exist and they are listed together so both can be rejected or kept on
their own merits.**

1. **The wage guard** (`wage_zero_demand_guard`): the reference multiplies the wage by a zero demand and never recovers; the
   port leaves the wage where it is.
2. **The parent link** (new, tonight): every person records the person he was born to, at birth, and keeps it when he marries
   into another household. It is read by nothing in the model. It exists so the question "whose child moved" can be asked at
   all, because without it a kingdom can say who moved and never whose child did.

The link lives on the person, not the household, because the household is the thing that dissolves and the person is the thing
that survives it. It travels with the person through a death that compacts the arrays, so a parent index can never land on a
stranger, and a parent who died reads as no parent rather than pointing at whoever took his slot. A stable id travels with him
for the same reason, so a track can follow one person across forty years of deaths.

## The first reading

Forty years, six seeds, the share of children whose class differs from the class their parent held when the child was first
observed:

| seed | people tracked | with a parent link | pairs read | changed class | upward | downward |
|---|---|---|---|---|---|---|
| 11 | 111 | 94 | 94 | 16.0% | 14 | 1 |
| 42 | 153 | 123 | 123 | 44.7% | 51 | 4 |
| 101 | 143 | 111 | 111 | 19.8% | 17 | 5 |
| 4242 | 156 | 131 | 131 | 35.9% | 42 | 5 |
| 7777 | 122 | 97 | 97 | 30.9% | 16 | 14 |
| 20261209 | 171 | 155 | 155 | 36.8% | 34 | 23 |

**Median 33 per cent change class, and movement is upward far more often than down**: 174 upward against 52 downward across
the six seeds.

By the parent's class, and the samples here are small enough that only the middle is worth reading:

| parent's class | children | changed class |
|---|---|---|
| poor | 1 to 10 a seed | 80 to 100% |
| middle | 80 to 122 a seed | 8.8% (seed 11), 19.2%, 25.9%, 26.2%, 34.4%, 47.0% |
| rich | 7 to 38 a seed | 12.5% to 55.3% |

**So class is not handed on in this model, and it is not scrambled either.** A child of the middle changes class on a quarter
to a half of the seeds and a seventh on one, and the children of the poor move almost always, on samples too small to lean on.

## Does relief change the next generation

Run the same forty years with relief switched off, and the answer is yes, but not in the direction I expected.

| | relief on (the model's own default) | relief off |
|---|---|---|
| share changing class, per seed | 16.0, 44.7, 19.8, 35.9, 30.9, 36.8 | 39.5, 34.8, 35.3, 37.7, 45.0, 52.1 |
| median | 33.4% | 38.6% |
| upward | 174 | 220 |
| downward | 52 | 117 |
| people tracked, per seed | 111, 153, 143, 156, 122, 171 | 144, 163, 188, 179, 159, 165 |

**Relief roughly halves downward movement, 117 to 52, and barely touches upward movement, 220 to 174.** So relief in this
model is a floor, not a ladder: it stops children falling out of their parent's class and does not lift them out of it.

**A correction, kept because it is part of the trail.** The first run of the two arms came back identical on every seed. The
cause was not the model: relief is on by default, so both arms were the relief arm and the comparison was the model against
itself. The table above is the second run with relief explicitly switched off. The identical first run is left here rather
than deleted.

**One thing that table shows and I cannot yet explain**: with relief on, fewer people are tracked across the forty years, on
every seed but one, 149 median against 165. Relief is money leaving the crown purse, and the crown purse is what pays for the
things a household buys, so this may be relief crowding out something else, or it may be fewer births. It needs its own look
before anything is said about it.

## What this does not establish

**Nothing here is about his game.** It is the economy's own year with no kingdom attached. The link now exists in the model,
so the question can be asked of a played kingdom the day the two are wired together, and that is a separate piece of work.

**And nothing here says the relief rules change the next generation.** That was one of the questions the link was added to
answer, and it needs the relief line run inside the same year-by-year path, which is the next measurement.


# ===== THE-SHAPE-IS-THE-GAME-THE-PERIOD-IS-THE-SEED.md =====

# The shape is the game's and the period is the seed's: six seeds, ten game years each

**What the kingdom is made of, first line as the rule says:** the game's own fresh state, four buildings on the grid
(well, sea, farm, house), tax policy take fifteen per cent, nothing else placed and no other action taken, seed by seed.

**Units, checked against the engine's clock constants before any figure.** One tick is 24 game seconds; one game day is
3,600 ticks; the offline path simulates at most 90 real hours per call and the game counts one real hour as one game day
(`MAX_OFFLINE_REAL_SECONDS`, `MAX_OFFLINE_GAME_DAYS` in the clock constants). So one step of the probe is 90 game days, four
steps are one game year of 360 days. Every step in all six readings reports `wasCapped` false.

## Population at each whole game year

| seed | y1 | y2 | y3 | y4 | y5 | y6 | y7 | y8 | y9 | y10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 4242 | 38 | 40 | 37 | 30 | 41 | 36 | 39 | 38 | 41 | 31 |
| 11 | 40 | 40 | 27 | 20 | 39 | 39 | 38 | 28 | 32 | 38 |
| 42 | 41 | 38 | 40 | 37 | 30 | 34 | 40 | 34 | 39 | 35 |
| 101 | 40 | 35 | 40 | 33 | 20 | 13 | 40 | 41 | 40 | 38 |
| 7777 | 40 | 26 | 27 | 41 | 39 | 30 | 24 | 20 | 40 | 35 |
| 20261209 | 39 | 33 | 44 | 38 | 41 | 36 | 28 | 17 | 28 | 40 |

**Across all six seeds the population never falls below 13 and never reaches zero.** The lowest point of the whole set is
seed 101 at game year six, thirteen people. The highest is seed 20261209 at year three, forty-four.

## The pulse

A pulse is a quarter where births and arrivals together reach eight people.

| seed | pulse game years | gaps between them | median gap | deepest low |
|---|---|---|---|---|
| 4242 | 0.25, 0.5, 2.25, 5.0, 7.0, 8.5 | 0.25, 1.75, 2.75, 2.0, 1.5 | 1.75 | 19 |
| 11 | 0.5, 1.0, 4.5, 8.25, 9.5 | 0.5, 3.5, 3.75, 1.25 | 2.375 | 20 |
| 42 | 0.25, 0.5, 0.75, 3.0, 4.0, 5.75, 6.5, 8.75 | 0.25, 0.25, 2.25, 1.0, 1.75, 0.75, 2.25 | 1.0 | 23 |
| 101 | 0.25, 0.5, 3.0, 6.25, 6.5 | 0.25, 2.5, 3.25, 0.25 | 1.375 | 13 |
| 7777 | 0.25, 0.5, 0.75, 2.25, 2.75, 3.5, 4.0, 8.0, 8.25 | 0.25, 0.25, 1.5, 0.5, 0.75, 0.5, 4.0, 0.25 | 0.5 | 16 |
| 20261209 | 0.25, 0.5, 1.0, 3.0, 8.75, 9.75 | 0.25, 0.5, 2.0, 5.75, 1.0 | 1.0 | 17 |

**The period scatters from half a game year to nearly four, so it belongs to the seed and not to the game.** Every seed
pulses in its first half year, because the founding population is young; after that they diverge completely.

**The shape does not scatter.** On all six, the pattern is the same three moves:

1. a fall, with births absent for years at a time, while deaths continue;
2. one quarter, sometimes two, where births and arrivals arrive together and the population doubles or triples;
3. a hold near forty, then the fall again.

Seed 7777 shows it plainly: forty-two people at game year 4.75, sixteen at 7.75, forty again at 8.25.

## What is not the cause

**The crown's purse is not what ends a pulse.** On every seed the crown's gold rises through the falls: 2508 to 12473,
2178 to 9492, 2288 to 13696, 2393 to 12120, 2087 to 11760, 2355 to 12707. A kingdom going from forty-two people to sixteen
is getting richer the whole way down.

## What this does not establish

**It does not say the game is wrong.** It says what the game does on the construction tested: four buildings, a fifteen per
cent take, nothing else placed. A different construction may pulse differently, and that is the next question, not this one.

**It does not give a birth rate.** A rate averaged across a pulse and a trough describes neither, and the pulses here are
concentrated in single quarters, so the honest unit is the pulse, not the rate.

**And the ten-year horizon is not a settlement.** Three of the six seeds are still falling when the reading stops (4242 at
31, 7777 at 35, 42 at 35), so the figures are a reading at ten years, not a long-run level.


# ===== THE-PULSE-SURVIVES-AN-EMPLOYER.md =====

# The pulse survives an employer: six seeds, ten game years, a village with a private shop and a crown cafe

**What the kingdom is made of, first line as the rule says:** the game's own fresh state first, which already carries a
mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a house and a well on its grid. On top of that this
construction places a well, a sea, a farm and a house on the plots the plain reading used, and then replaces the diamond
shop with a privately owned shop and the mill with a crown cafe, seats one adult in each with the shop's owner as employer,
and sets the tax policy to take fifteen per cent.

**Units, checked against the engine's clock constants before any figure.** One tick is 24 game seconds; one game day is
3,600 ticks; the offline path simulates at most 90 real hours per call and the game counts one real hour as one game day. So
one step of the probe is 90 game days, four steps are one game year of 360 days. Every step reports `wasCapped` false.

## Population at each whole game year

| seed | y1 | y2 | y3 | y4 | y5 | y6 | y7 | y8 | y9 | y10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 4242 | 36 | 32 | 21 | 26 | 19 | 34 | 33 | 23 | 26 | 28 |
| 11 | 39 | 51 | 45 | 27 | 18 | 31 | 33 | 26 | 17 | 19 |
| 42 | 28 | 29 | 34 | 26 | 39 | 37 | 30 | 22 | 31 | 39 |
| 101 | 40 | 39 | 36 | 40 | 42 | 40 | 38 | 31 | 20 | 39 |
| 7777 | 18 | 14 | 37 | 39 | 28 | 21 | 22 | 30 | 37 | 26 |
| 20261209 | 32 | 41 | 40 | 27 | 29 | 22 | 28 | 40 | 32 | 29 |

## The three moves are still there

Every seed still falls with births absent for long stretches, still floods back in one or two quarters, and still holds
before falling again:

- **4242**: down to 16 people at game year 3.75, back to 34 at 6.0.
- **11**: down to 18 at year 5.0, back to 31 at 6.0, then down to 17 at 9.0.
- **42**: down to 20 at 4.25, up to 41 at 4.75, down to 22 at 7.75, up to 35 at 8.25.
- **101**: holds forty for six years, then falls to 20 at year 9.0 and returns to 39 by year ten.
- **7777**: falls to 14 at year 2.0, jumps to 37 at 3.0, falls to 16 at 6.5, jumps to 31 at 7.5.
- **20261209**: falls to 19 at 4.5, holds the twenties, jumps to 40 at 8.0, falls to 21 at 9.75.

**Deepest lows: 16, 17, 20, 20, 14, 19.** On the plain village the six deepest lows were 19, 20, 23, 13, 16, 17. The employer
does not lift the floor and does not stop the falls.

**The period still scatters**: median gaps between pulses are 1.25, 0.625, 0.75, 0.75, 1.0 and 1.875 game years, against
1.75, 2.375, 1.0, 1.375, 0.5 and 1.0 on the plain village. Different numbers, same scatter.

## What changes with an employer

**The peaks are higher.** Seed 11 reaches 51 people at game year two, where the plain village's highest point on any seed was
44. Seed 101 holds between 36 and 42 for six years. An employer buys a bigger boom, not a steadier kingdom.

**And the crown's gold behaves differently**: on the plain village it rose on every seed; here it still rises through most
falls, but the employer seeds start higher and end higher, 12262 to 14872 rather than 9492 to 13700.

## What this does not establish

**Nothing here is a birth rate**, and the pulse is still the honest unit: births arrive in single quarters and a rate
averaged across a boom and a bust describes neither.
**And this is one construction of an employer**: one private shop, one crown cafe, two adults seated. A larger employer, or
wages paid at a different level, is a different test.


# ===== THE-PULSE-SURVIVES-THE-RICHER-VILLAGE-TOO.md =====

# The pulse survives the richer village too: six seeds, ten game years, and one paragraph in Arabic for Ahmed

**What the kingdom is made of, first line as the rule says:** the game's own fresh state first, which already carries a
mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a house and a well. This construction replaces those
with a fuller village: two wells, two seas, two farms, three houses, a privately owned shop where the diamond shop stood, a
crown cafe where the mill stood, an adult seated in each, and a tax policy that takes twenty-five per cent instead of fifteen.

**Units, checked against the engine's clock constants before any figure.** One tick is 24 game seconds; one game day is
3,600 ticks; the offline path simulates at most 90 real hours per call and the game counts one real hour as one game day. So
one step of the probe is 90 game days, four steps are one game year of 360 days. Every step reports `wasCapped` false.

## Population at each whole game year

| seed | y1 | y2 | y3 | y4 | y5 | y6 | y7 | y8 | y9 | y10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 4242 | 22 | 21 | 18 | 24 | 40 | 39 | 21 | 22 | 23 | 25 |
| 11 | 16 | 24 | 37 | 41 | 37 | 24 | 40 | 37 | 39 | 40 |
| 42 | 21 | 16 | 30 | 34 | 39 | 33 | 33 | 27 | 39 | 40 |
| 101 | 18 | 38 | 25 | 26 | 37 | 32 | 25 | 17 | 17 | 25 |
| 7777 | 20 | 23 | 31 | 23 | 29 | 29 | 22 | 36 | 28 | 20 |
| 20261209 | 22 | 22 | 35 | 29 | 32 | 34 | 22 | 28 | 34 | 26 |

## The three moves are still there

- **4242**: down to 15 at game year 3.5, up to 40 at 5.0, down to 19 at 7.25.
- **11**: 16 at year 1.0, up to 41 at 4.0, down to 24 at 6.0, up to 40 at 7.0.
- **42**: down to 12 at 2.5, up to 39 at 5.0, down to 27 at 8.0, up to 40 at 10.0.
- **101**: up to 38 at 2.0, down to 16 at 9.5.
- **7777**: 19 at 1.5, up to 31 at 3.0, down to 20 at 7.25, up to 36 at 8.0.
- **20261209**: up to 35 at 3.0, down to 18 at 7.75, up to 34 at 9.0.

**Deepest lows: 15, 16, 12, 16, 19, 18.** Seed 42's twelve people at game year 2.5 is the lowest point of any reading on
this path, lower than the plain village's thirteen and the employer's fourteen.

**The period still scatters**: median gaps 2.25, 1.0, 2.25, 1.75, 2.125 and 1.25 game years.

## What the richer village does not buy

**It does not raise the ceiling.** The rich village's peaks are 35 to 41 people, against 44 on the plain village and 51 with
an employer. Twenty-five per cent taken out of a fuller village produces a smaller boom than fifteen per cent taken out of a
four-building one.

**And it does not steady anything.** Three constructions now, eighteen seed-readings, and the same three moves every time.

## For Ahmed, in his language

مملكةٌ من أربعين نفسًا لا تصير مئة ألف، لا لأنها فقيرة، بل لأنها لا تنمو: تصل إلى الأربعين، ثم تتوقف، ثم تفقد أهلها سنةً بعد
سنة بلا مولود واحد حتى تبقى منها حفنة، ثم يعود المواليد والوافدون دفعةً واحدة فترتفع من جديد. ما تراه وأنت تنظر إلى مملكتك ليس
تقدّمًا بطيئًا ولا انهيارًا، بل دورة: ازدهار، ثم هبوط طويل صامت، ثم نهضة مفاجئة.

والخطر كله في الهبوط الصامت: لا شيء في خزينتك ينبّهك، لأن الذهب يزيد في أثنائه. من ينظر إلى الذهب وحده يرى مملكةً تنجح، ومن
ينظر إلى الناس يرى مملكةً تنزف. فإذا أردت مقياسًا واحدًا تنظر إليه فليكن عدد المواليد. إذا مرّت سنةٌ كاملة بلا مولود فأنت في
الهبوط، مهما كان في الخزينة.

## What this does not establish

**Nothing here is a birth rate**, and the pulse remains the unit: births arrive in single quarters.
**And the constructions tested are three**: four buildings at fifteen per cent, an employer at fifteen, a fuller village at
twenty-five. A different mix is a different test.


# ===== THE-ONE-GATE-THAT-STOPS-GROWTH-IS-A-VACANT-PAID-SEAT.md =====

# The one gate that stops growth is a vacant paid seat, and the growth rate itself is linear

**What the kingdom is made of, first line as the rule says:** the game's own fresh state, which already carries eight house
units, a mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a well, a farm and a sea. The plain reading
adds a well, a sea, a farm and a house on four of those plots and takes fifteen per cent.

**Units:** one tick is 24 game seconds, one game day is 3,600 ticks, the offline path simulates at most 90 real hours per
call and the game counts one real hour as one game day, so one step is 90 game days and four steps are one game year.

## The rule, read out of the engine

`processDayRolloverPeople` in the game's own people module moves the population by two people a day, and it does so only
when all three of these hold:

1. satisfaction is at least **60**;
2. housing capacity (houses x **5** people) is **greater than** the population;
3. the number of employed adults is **less than** the number of job seats.

Otherwise nothing happens; and if satisfaction falls below **35**, the population falls by two a day instead.

## Which of the three is actually holding, measured

The probe now prints all three, read from the engine's own functions, at every step.

**Plain village, seed 4242:** satisfaction 94, 94, 85; employed adults 10, 10, 12; job seats 10, 10, 12; houses 8,
capacity 40; population 18, 18, 30. **Employed equals seats exactly at every step**, so the third condition fails whenever
the village is full. Satisfaction is far above its gate, and capacity is above the population until the population reaches
forty.

**Raise housing alone.** With twelve extra house units in the second slot of the crown's own plots, capacity goes 40 to 75
and nothing else changes. Population: 22, 22, 22, 22, 22, 22, 22, 29 over the first two game years, against 18 to 30 on the
plain village. **Housing capacity alone does not move the ceiling.**

**Raise housing and seats together.** Converting the crown's six non-labour buildings (mosque, mill, palace, diamond shop,
signal tower, wheat farm) into shops with a house above each: capacity 65, job seats 9 to 15, population 20, 20, 20, 34, 33,
32, 29, 26. Again **employed equals seats at every step**, and the population does not climb toward the new capacity.

**So the binding condition is the vacant paid seat.** The kingdom can only grow while a seat stands empty, and a seat is
filled the day it is built.

## The second half, which matters as much

Even with the gate open, growth is **two people per day**: at most 730 a game year, and that only with an empty seat and
spare housing every single day. From forty people, a hundred thousand is 49,980 days, which is **137 game years**. The
model has no compounding path to a large kingdom; it has a linear one, and the ceiling of the linear one is the number of
paid seats the crown ever builds.

That is why every construction tested settles in the same band. The village is not being held down by money, by food or by
satisfaction; it is held down by the number of buildings that employ somebody, and by a growth rate that adds people instead
of multiplying them.

## What this does not establish yet

**The six-seed test of raising seats alone is not run.** Two single-seed tests are above; the certification set on a
seat-heavy village is the next measurement, and until it is run this note is a finding about the rule and about two seeds,
not a certification result.


# ===== THE-GATE-ACROSS-SIX-SEEDS-AND-TWO-CONSTRUCTIONS.md =====

# The gate across six seeds and two constructions: nothing grows, and the cost follows people and days

**What the kingdom is made of, first line as the rule says:** the game's own fresh state, which already carries eight house
units, a mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a well, a farm and a sea, plus six neutral
villages on the grid. On top of that the plain four (a well, a sea, a farm and a house) are placed on four of its plots and
the tax policy takes fifteen per cent.

**Units.** The heavy village steps 90 game days at a time and takes forty steps to reach ten game years. The light village
steps 30 game days at a time and takes a hundred and twenty steps to reach the same ten game years. One tick is 24 game
seconds and one game day is 3,600 ticks in both. Every step in every reading reports `wasCapped` false, because the path's
cap is 90 game days per call and neither step exceeds it.

**The two constructions, described separately and never mixed:**
- **Heavy**: the crown's six non-labour buildings (mosque, mill, palace, diamond shop, signal tower, wheat farm) become a
  shop with a house above each, so the village gains paid seats and housing without losing food, water or shelter.
- **Light**: two of those six become a shop with a house above, so the change in seats is smaller and the village keeps more
  of its original shape.

## The six readings

| seed | construction | y1 | y2 | y3 | y4 | y5 | y6 | y7 | y8 | y9 | y10 | peak | end |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4242 | heavy | 34 | 26 | 30 | 21 | 32 | 24 | 18 | 24 | 25 | 16 | 38 | 16 |
| 11 | heavy | 37 | 38 | 26 | 18 | 28 | 28 | 35 | 26 | 20 | 17 | 40 | 17 |
| 42 | heavy | 31 | 50 | 36 | 22 | 15 | 26 | 18 | 23 | 23 | 20 | 50 | 20 |
| 101 | light | 36 | 43 | 31 | 27 | 38 | 39 | 33 | 36 | 25 | 32 | 45 | 32 |
| 7777 | light | 23 | 19 | 21 | 40 | 46 | 34 | 27 | 33 | 39 | 43 | 46 | 43 |
| 20261209 | light | 24 | 32 | 53 | 34 | 26 | 32 | 40 | 45 | 42 | 40 | 55 | 40 |

**The direction is the same in both constructions.** Every seed rises, falls, and rises again; none of the six climbs
across the ten years, and the peaks sit between 38 and 55 against a plain village that peaks at 44. The highest reading in
the whole set, seed 20261209 at 53 in its third year, is followed by a fall to 26 by year five.

## The gate, step by step

The growth rule needs three things at once: satisfaction at least 60, housing capacity above the population, and fewer
employed adults than job seats.

- **Employed adults were below job seats in only 2 of 40 steps on seed 4242, 6 of 40 on 11, 6 of 40 on 42, 22 of 120 on 101,
  24 of 120 on 7777 and 23 of 120 on 20261209.** The vacant seat almost never exists, so the growth rule almost never fires.
- **Satisfaction sat below its sixty gate for half the steps**: 20, 21 and 22 of 40 on the heavy seeds and 84, 61 and 54 of
  120 on the light ones, and dropped below the thirty-five shrink gate a handful of times on every seed.
- **Housing capacity was 65 on the heavy village and 45 on the light one**, and the population reached or passed capacity on
  four seeds, so housing was not what stopped them either.

## The cost, learned the hard way

**The cost of a reading follows the number of people and the number of game days simulated, not the number of shops.** The
light village, built to be five times cheaper, ran at almost the same cost per game day as the heavy one, and a 90-day step
outgrew a two-minute call on both. Splitting the step to 30 game days did not change the total cost; it only made each
piece finish and save. That is why three seeds were read on the heavy village and three on the light one rather than all
six on the same one.

## What this establishes

**Nothing in the game as it stands turns more buildings into growth.** Three constructions before this (plain, with an
employer, richer) and two here, across eighteen seed-readings, and every one settles in a band and then falls. The one
thing that would change it is a rule that makes growth proportional to the people already there, with housing and paid work
following the people rather than the people following the buildings. That recommendation, and the evidence behind it, is in
the note for Biro and Moos.


# ===== FOR-BIRO-WHAT-STOPS-THE-KINGDOM-FROM-GROWING.md =====

# For Biro and Moos: what stops the kingdom from growing, and what would let it

**What the kingdom is made of, first line as the rule says:** the game's own fresh state. It already carries eight house
units, a mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a well, a farm and a sea, and six neutral
villages on the same grid. Every reading below adds a well, a sea, a farm and a house on four of those plots and takes
fifteen per cent, except where it says otherwise.

**Units:** one tick is 24 game seconds, one game day is 3,600 ticks, the offline path simulates at most 90 real hours per
call and the game counts one real hour as one game day, so one step of the measurement is 90 game days and four steps are
one game year.

## The rule, quoted from the game's own function

`processDayRolloverPeople` in the people module moves the population by `POPULATION_CHANGE_STEP` (two people) each day
rollover, and only when all three hold:

- `satisfaction >= GROWTH_SATISFACTION_MIN` (60);
- `getHouseCapacity(cubes) > population`, where capacity is house units x `HOUSE_CAPACITY` (5);
- `employedAdults < jobSeats`, where job seats are the sum of `THEMES[theme].workers` over the crown's own cubes.

If satisfaction falls below `SHRINK_SATISFACTION_BELOW` (35), the population falls by two a day instead.

## The evidence, measured from the engine's own functions at every step

The probe prints satisfaction, employed adults, job seats, house units and capacity at every step, computed by calling
`computeNeedsAndSatisfaction` and `computeEmploymentCounts`.

**Plain village, seed 4242:** satisfaction 94, 94, 85; employed 10, 10, 12; job seats 10, 10, 12; capacity 40; population
18, 18, 30. Employed equals seats at every step.

**The cleanest test, villages joined:** six neutral villages are on the grid, and a village joins when it is adjacent to
owned land and reputation is at least `VILLAGE_JOIN_MIN_REPUTATION` (55) for `VILLAGE_JOIN_REQUIRED_DAYS` (2) days. On
joining, the cube becomes the crown's with a house in both slots, so each village adds ten of capacity. Giving the crown a
plot beside each village and reputation 60, two villages joined inside the first step and capacity rose to 50. Then, for
seven steps and one and three quarter game years: **satisfaction 62 to 85, capacity 50 against a population of 22, job
seats 10 to 15 with employed equal to seats every time, and the population did not move at all.** Two of the three
conditions were satisfied throughout; the third, a vacant seat, never was.

## The five tests

| construction | capacity | what changed | ceiling reached |
|---|---|---|---|
| plain village | 40 | nothing | 40 |
| with an employer (private shop + crown cafe) | 40 | two paid posts | 51 |
| richer village (2 wells, 2 seas, 2 farms, 3 houses, shop, cafe, 25% take) | 40 to 65 | more of everything | 41 |
| housing only (twelve extra house units) | 75 | capacity alone | 22, flat |
| housing and seats (six shops with a house above each) | 65 | capacity and seats | 34 |

**Three constructions, eighteen seed-readings, then two more constructions: the population always settles between 14 and 51
and never grows.** Raising capacity alone leaves it flat. Raising capacity and seats together leaves it flat or lower,
because a seat is filled the day it is built.

## The village path, and what it does and does not do

It is real, it works, and it is not a route to a large kingdom by itself. Each joining village adds ten of housing
capacity and no people. The people still have to be added by the daily growth rule, which is gated on a vacant seat. So the
village path raises the ceiling and does not fill it.

## The second wall: the rate

Even with the gate open every day, growth is **two people a day**, which is at most 730 a game year, and it is additive, not
proportional. From forty people:

- to reach a hundred thousand at that rate takes **137 game years** of perfect conditions;
- to reach it in twenty game years needs **48 per cent a year**;
- in a hundred game years, **8 per cent a year**.

A real birth rate is a few per cent a year. So a kingdom can reach a large number only by compounding over a long horizon,
and this model has no compounding at all.

## The recommendation, as a rule and not a number

1. **Growth proportional to the people already there.** Replace the fixed two-a-day step with a birth rate applied to the
   population, so that a larger kingdom grows faster and the curve can compound. The rate itself is Biro's and Moos's to
   choose; the point is the shape, not the constant.
2. **Housing and work follow the people, not the people follow the buildings.** Today the population is pulled to the
   building count, and the buildings are only ever built by the player by hand. A kingdom that is meant to reach a hundred
   thousand needs its housing and its paid work to be created in response to a growing population, or the two will keep
   holding each other still exactly as measured here.
3. **Keep the vacant-seat condition, but let it be satisfiable.** The condition itself is sound: it stops people arriving
   with nothing to do. What is missing is anything that creates seats in response to demand.

**The decision is Biro's and Moos's.** Nothing in the game was changed for this note; every dial used here lives in a
measurement file of mine, and the game's own files were read, not edited.


# ===== THE-CERTIFICATION-ON-THE-MONTHLY-PATH-PASSES-ON-ALL-SIX-SEEDS.md =====

# The certification on the monthly path: all six seeds above the rule, and the tax collects on every one

Twelve months, the same two rulers, the six certification seeds, on the salary mode where the wage tax actually collects.

| seed | wage tax, 15% | wage tax, 45% | live divergence, monthly | live divergence, daily |
|---|---|---|---|---|
| 4242 | 216.00 | 480.00 | **35.84%** | 22.80% |
| 11 | 199.00 | 480.00 | **36.24%** | 26.79% |
| 42 | 213.00 | 480.00 | **35.28%** | 32.66% |
| 101 | 249.00 | 480.00 | **21.64%** | not measured here |
| 7777 | 217.00 | 480.00 | **20.03%** | not measured here |
| 20261209 | 213.00 | 480.00 | **35.15%** | 23.12% |

**Every seed clears the 15 per cent rule on the monthly path**, the lowest being 20.03 and the highest 36.24. On the daily
path the same measurement put one seed under the rule at six months and read lower everywhere.

**The tax collects on every seed**: 199 to 249 gold at fifteen per cent, and 480 at forty-five on all six. The 45 per cent
ruler's figure is identical on every seed, which is worth noting: it is the crown payroll's withholding and the crown payroll
does not vary with the seed, so that number is a constant of the construction, not a result.

**Pinned dimensions fall from two to one** on every seed, so more of the kingdom is able to differ, which is what a
certification should want.

## What this says and does not say

It says the gate's question is answerable once the tax it pulls is actually collected: two rulers who differ by their rate
come out 20 to 36 per cent apart on the dimensions that can move, against a rule of 15.

It does not say the game passes certification, because the path that runs the tax is not the path the game plays by default.
The default path is daily, and on it the tax is withheld and reported as zero. **The certification result depends on a salary
mode the player never chooses**, and that is the thing to fix before any of these numbers goes in front of him.

---

# PART THREE: WHAT IS OPEN, AND WHAT IS DELIBERATE

## Two deliberate deviations from the reference the model was ported from

1. **The wage guard.** The reference multiplies a wage by zero demand and never recovers; the port leaves the wage where it
   is. This is a choice, not a measurement, and it is recorded beside the second one so either can be rejected alone.
2. **The parent link.** Every person records the person he was born to, at birth, and keeps it through marriage into another
   household and through a death that compacts the arrays. Nothing in the model reads it. It exists so that the question
   "whose child moved" can be asked at all.

## The open questions, in the order they block progress

1. **Growth does not compound, and the direction out is decided.** The rule adds a fixed two people a day and requires a
   vacant paid seat and spare housing at the same time; measured across five constructions and eighteen seed-readings the
   kingdom settles in a band of roughly fourteen to fifty-five people and then falls, and a hundred thousand is 137 game
   years away even with perfect conditions. The decision taken from the world's own design is: births per person, shaped by
   household wealth and capacity, plus migration tied to satisfaction, trust and poverty, with housing and work following
   the people. There is no annexation in this world and no conquest; the two channels above are the whole road. What is open
   is how to write them so nothing is created that cannot be fed, housed or employed, and so that migration stays balanced
   when other kingdoms are moving people too.
2. **Housing and paid work are supplied only by hand.** The player builds; the population follows the buildings. For a
   kingdom to grow, the supply side has to respond to the people.
3. **Class is a label, not an inheritance.** The parent link now exists and the first mobility reading is in part two:
   a median of 33 per cent of children end in a different class from their parent, movement is upward far more often than
   down, and relief roughly halves downward movement while barely touching upward. Whether that is a mechanism or an
   artefact of how class is assigned is unresolved.
4. **Relief is a floor, not a ladder.** It stops decline and does not produce ascent.
5. **The political layer is designed and partly built**, and its effect on the economy is not yet measured.

## What is not claimed anywhere in this file

No figure here is a claim about the game's own source code, and no figure here was produced by changing a game file. Every
dial used in the measurements lives in a measurement file of the model's own, and every game-side reading was run and
observed, not edited.
