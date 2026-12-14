# The kingdom economy: compiled for an outside reader
Compiled on 2026-12-14 for an outside review. This is the model's own explanation documents and measurement notes,
in the order they were written, with nothing from the game's source files. Every number in it was measured in the repo on
the model as it stood at the commit named in each note; where a note carries a correction at its head, the wrong figure is
left visible below it on purpose.

How to read it: each section is one note, verbatim. The notes are short and each answers one question. Where a note says a
thing is "not wired", it means the mechanism exists as a module with tests and is not yet part of the running model.

## Contents
1. noor brain economy port
2. noor brain politics design
3. noor brain kingdom gate
4. where the six candidates stand
5. the relief fix measured again on the current model reaches zero at forty
6. the last poor household is the spending rule not the arithmetic
7. the threshold is the lever and a wider base buys nothing
8. the wage floor is a switch not a dial
9. the wage rule is there and a year with no firms kills it
10. the guard is built and it breaks the port six ways
11. the floor after the guard costs the poor
12. three shapes for a labour market and what each does
13. two rulers do diverge the gate averages six constants into it
14. the rulers rate now reaches the bases that exist
15. the tax comes from the one household above two baskets
16. one number calls two kingdoms the same when their poverty is not the same
17. two groups that look the same today did not live the same years
18. six ways i fooled myself today and the rule against each
19. patch for biro the rulers tax reaches the base

---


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


# ===== WHERE-THE-SIX-CANDIDATES-STAND.md =====

# Where the six candidates stand

One page for the six improvements the outside pass ranked, each with the gate it was given before it ran, what the gate
returned, and the one thing about it that is still unproven. Every test count is from a run of that file today.

| # | candidate | gate, written before the run | result | verdict |
|---|---|---|---|---|
| 1 | a balance sheet per household | two kingdoms with the same total wealth and different distributions should behave differently | run since: two kingdoms 1.9% apart in total net wealth (579 and 591 coin) collected tax 10.2x apart over forty years (35.10 and 3.43) while nearly equal in the fortieth year (4.03 and 3.74); the pass itself measured the tax base instead (cash 0.6 against net wealth 94.0 coin at year forty) | **adopted; its gate passes on the record, not the year** |
| 2 | political decisions leave a permanent mark | matched kingdoms, and the year each variable first diverges | passes: the concession moves the effective rate 0.1800 to 0.1350, treasury at year two or six, prices at three or seven, poverty at thirty-one or fifty-nine | **adopted; its first "before" was wrong and is corrected** |
| 3 | a household welfare reading instead of one poverty number | two kingdoms the headline calls the same must be different societies | passes: 1.19 points apart on the headline, 8.3 points apart in chronic poverty, 4.7 in hunger | **adopted** |
| 4 | a memory for each social group | two groups identical today, different records | passes: same two landless households today, 14 against 16 years of need and 5 against 8 in the longest run | **adopted** |
| 5 | a real public finance system | equal revenue, unequal steadiness; the bills bite; one instrument cannot be tested | passes 5 of 5 seeds on both gates, but the spread is arithmetic: a grain share falls exactly as far as the harvest | **adopted, the gate is weak** |
| 6 | class mobility beyond birth, death and land | movement exists; the wealth ordering is not handed on; children against parents | first two pass 5 of 5; the third cannot be asked, because nothing links a child to a parent | **adopted for what it can read** |

| # | what landed | commit | tests |
|---|---|---|---|
| 1 | `EconomyHouseholdBalanceSheet.ts` | 50c66ae | 18 |
| 2 | `EconomyDivergenceTrace.ts` | 4143e3b | 19 |
| 3 | `EconomyHouseholdWelfare.ts` | ecd2301 | 36 |
| 4 | `EconomyGroupMemory.ts` | 3c08044 | 38 |
| 5 | `EconomyPublicFinance.ts` | 7b9a0f5 | 30 |
| 6 | `EconomyClassMobility.ts` | 81db9cb | 24 |

Plus the poverty fix itself, measured again on the current model: `EconomyMeasuredRelief.ts`, 27 tests, and on a fresh
copy of the current source it takes the poverty median from 19.2% with no line to 0.0% at years forty, eighty and a
hundred and twenty, with one seed of ten at 18.5% at year forty because the line hit its spending cap.

## The one thing unproven in each

1. **The balance sheet's gate passes on the record, not the year.** Two kingdoms 1.9% apart in total wealth collected
   tax 10.2x apart over forty years and are nearly equal in the fortieth; why one taxed steadily and the other barely
   taxed at all is not diagnosed yet.
2. **The trace is a reading, not a cause.** It says which variable moved first; it does not say the concession caused it,
   and its first "before" came from a stale copy and was corrected.
3. **The asset-poor category counts nobody** in this model: zero households in every seed at year forty.
4. **The influence field is a stand-in** (the group's share of adults), and no concession or promise exists in the model
   to exercise those parts of the account.
5. **The instruments are not wired**, and the shocks are the caller's percentages, not the model's own bad harvest.
6. **Apprenticeship, schooling opening a trade, marriage across class: none of it exists.** The pass measured the
   movement that exists; it did not add a way to move.

## What none of the six did

None of them is wired into the model, because the standing rule is new files only. Each is a module with tests and a
measured before-and-after, ready for the day a change to the working copy is authorised. The three decisions that would
let the model use any of it are the same three that have been waiting: the wage share, the game's batch speed, and the
tax.


# ===== THE-RELIEF-FIX-MEASURED-AGAIN-ON-THE-CURRENT-MODEL-REACHES-ZERO-AT-FORTY.md =====

# The relief fix measured again on the current model reaches zero at forty

The poverty fix was first measured on a copy of the model taken before the concession was wired into the tax. That copy
had gone stale, and it produced a claim that a concession has no handle on a default kingdom, which was wrong (the
correction is at the head of `A-CONCESSION-LEAVES-NO-MARK-UNTIL-THE-AUTHORITY-SETS-A-RATE.md`). So the fix was measured
again, from a fresh copy of the current source, with the same two edits and nothing else changed.

## The three lines, ten seeds, medians

| year | no relief line | the model's own line | the measured line |
|---|---|---|---|
| 40 | 19.2% | 10.0% | **0.0%** |
| 80 | 15.7% | 5.8% | **0.0%** |
| 120 | 8.3% | 7.4% | **0.0%** |

Per seed with the measured line, at year forty: 0.0, 0.0, 0.0, 0.0, 18.5, 0.0, 0.0, 0.0, 0.0, 0.0. Nine of ten seeds are
at zero, and seed 29 is the one that is not. At year eighty, one seed sits at 1.8%; at year a hundred and twenty, one
sits at 0.4%. The crown's purse at the median: 42.6 coin at year forty, 552.6 at eighty, 2,909.7 at a hundred and twenty,
with a population of 118, 410 and 1,336.

## What this changes, and what it does not

**It changes the earlier number.** The fix was reported as taking poverty from 18.5% to 16.7% at year forty. On the
current model it takes it to zero on nine seeds of ten. The earlier figure came from the stale copy and a different seed
set, so it is superseded rather than compared: the honest statement is that the fix's effect on the current model is
larger than the earlier reading said, and the earlier reading should not be quoted.

**It does not change the fix.** The two edits are the same two edits, made in a throwaway copy; the working copy is
untouched, and the module is still not wired.

## What is honest about it

- **The seed set is named and it is the one measured here**: 5, 13, 17, 23, 29, 31, 37, 41, 43, 47. Ten seeds is a small
  sample; the median hides that one seed in ten keeps a fifth of its households below the line at year forty.
- **The poverty line used here is the model's own**: a household with at least one adult-equivalent whose income is
  below its adult-equivalents times the basket. Empty households are excluded, which is one of the fix's three faults.
- **A zero at the median is not a zero everywhere.** Seed 29 at 18.5% in year forty is a kingdom where the line did not
  reach everybody, and the reason is not diagnosed here: it may be the cap, the purse at the time, or households formed
  after the payment in the same year.
- **The old line's 10.0% at year forty is the model as it stands**, with relief enabled and the original formula. That is
  the number the fix is against, and it is the number a player would see today.

Nothing in the working copy was changed and nothing was tuned.


# ===== THE-LAST-POOR-HOUSEHOLD-IS-THE-SPENDING-RULE-NOT-THE-ARITHMETIC.md =====

# The last poor household is the spending rule, not the arithmetic

The relief fix reaches zero on nine seeds of ten at year forty. This note is the diagnosis of the tenth, measured on the
same fresh copy of the current model.

## Seed 29, year forty

The line paid **4.04 coin against a purse of 11.53**, which is exactly its spending share of thirty-five percent, and
the households' whole gap was **4.87**. It was **0.83 coin short** of closing the year. Five households were paid
eighty-three percent of their gaps and stayed below the line:

| household | adult equivalents | income after the payment | its basket | what it was paid |
|---|---|---|---|---|
| 27 | 3.0 | 2.22 | 2.60 | 1.86 |
| 46 | 1.0 | 0.72 | 0.87 | 0.72 |
| 75 | 1.4 | 1.21 | 1.21 | 0.02 |
| 82 | 1.0 | 0.72 | 0.87 | 0.72 |
| 83 | 1.0 | 0.72 | 0.87 | 0.72 |

Two of them, households 82 and 83, were holding 3.90 and 5.08 coin in cash and no land. The kingdom was not short of
money; the line was not allowed to spend it.

## The cap is the whole of it

The same ten seeds with only the spending share changed:

| year | spending share | seeds at zero | worst seed | years the line hit its cap |
|---|---|---|---|---|
| 40 | 35%, the setting today | 9 of 10 | seed 29 at 18.5% | 110 of 400 |
| 40 | 100% | **10 of 10** | none | 40 of 400 |
| 120 | 35% | 9 of 10 | seed 41 at 0.4% | 112 of 1,200 |
| 120 | 100% | **8 of 10** | seed 17 at 3.8% | 40 of 1,200 |

**At year forty, spending the whole purse closes the last kingdom. At year a hundred and twenty it makes things worse**:
eight seeds at zero instead of nine, and a smaller purse at the median (2,406 coin against 2,910). Spending everything
every year leaves nothing for the year the harvest fails, and the poverty that follows is worse than the poverty it
fixed. That is a measured trade, not an assumption, and it is the same trade the earlier grid found with the tax.

## A correction kept

The first version of this table counted the years the line hit its cap by reading a flag the measurement copy never
stored, so it reported zero everywhere. It now counts a year as capped when what the line paid equals what it was
allowed to pay. The numbers above are the corrected run; the gate lines were not involved.

## What is honest about it

- **The spending share is a setting and a ruler's decision**, not a defect. It is `relief_treasury_share`, 0.35 today.
  Nothing here says it should be higher: the year-a-hundred-and-twenty row says the opposite.
- **The purse is the tax's, and the tax is the ruler's.** A crown that spends everything on relief has less for
  everything else, and this note does not measure what it gives up.
- **Ten seeds.** One seed at 18.5% is a kingdom, not a distribution.
- **The measurement copy is a throwaway**: the fix is still not wired, and the working copy is untouched.

Nothing in the working copy was changed and nothing was tuned.


# ===== THE-THRESHOLD-IS-THE-LEVER-AND-A-WIDER-BASE-BUYS-NOTHING.md =====

# The threshold is the lever, and a wider base buys nothing

The kingdom's tax is eighteen percent of income above a threshold counted in essentials baskets, capped by the coin the
household holds. This is what each threshold does, measured on the current model from one tree, five seeds, medians.

## Revenue alone, relief off

| threshold | rate | tax over forty years | years with any tax | paying households in a taxing year | the largest payer's share | poverty at year forty |
|---|---|---|---|---|---|---|
| 1 basket | 10% | 52.0 | 40 of 40 | 16.1 | 27% | 11.8% |
| 1 basket | 18% | 87.3 | 40 of 40 | 16.1 | 25% | 17.4% |
| 1 basket | 30% | 151.2 | 40 of 40 | 16.7 | 26% | 24.0% |
| 2 baskets | 10% | 6.9 | 29 of 40 | 18.7 | 82% | 11.8% |
| 2 baskets | 18% | 12.1 | 29 of 40 | 18.7 | 82% | 11.8% |
| 2 baskets | 30% | 19.1 | 29 of 40 | 18.7 | 82% | 13.0% |
| 3 baskets | 10% | 2.8 | 14 of 40 | 17.2 | 87% | 11.8% |
| 3 baskets | 18% | 4.8 | 14 of 40 | 17.2 | 89% | 13.0% |
| 3 baskets | 30% | 7.6 | 14 of 40 | 17.2 | 89% | 11.8% |

**The rate multiplies, the threshold decides.** Going from one basket to two cuts forty years of revenue by eighty-six
percent at the same rate, and it turns a broad tax into a tax on one household: the largest payer's share of a taxing
year goes from a quarter to four fifths. At three baskets the crown collects in fourteen years of forty.

And the poverty column is the same number at every rate when the base is narrow, while a wide base at a high rate is the
only row that raises it: one basket at thirty percent leaves 24.0% of households below the line against 11.8% at ten
percent. **A narrow base is not a gentler tax; it is a tax that mostly does not happen.**

## With the relief line on, a wider base buys nothing

| year | threshold | tax collected | relief paid | poverty |
|---|---|---|---|---|
| 40 | 1 basket | 99.7 | 97.5 | **4.8%** |
| 40 | 2 baskets | 38.0 | 47.7 | **4.2%** |
| 40 | 3 baskets | 22.6 | 39.6 | **7.7%** |
| 80 | 1 basket | 682.1 | 710.8 | 6.8% |
| 80 | 2 baskets | 410.5 | 397.6 | 6.7% |
| 80 | 3 baskets | 171.7 | 235.5 | 6.6% |

The wide base collects nearly three times as much at year forty and pays **twice** the relief, and the poverty it buys is
4.8% against 4.2%: no better, slightly worse. By year eighty all three thresholds land within a tenth of a point of each
other. **The relief line does the work and the tax base only decides how much the crown has to spend on it.** Population
is the number that does move: 77 at one basket, 99 at two, 101 at three.

## What is honest about it

- **Five seeds, one model, no ruler.** No king is making decisions in these runs; the thresholds are set from outside and
  held for the whole period.
- **Every figure is the model's own payment**, read from the payments it made, with the settings read from the config
  first (threshold 2 is the default, which is why the middle row is the model as it stands).
- **Poverty here is the single headline** (income below one basket per adult-equivalent, empty households excluded), not
  the six-category reading. The two would disagree about the composition and not about the level.
- **This is not an argument for a particular threshold.** A wide base at thirty percent raises poverty to 24.0% in the
  revenue-alone table and a narrow base leaves the crown without money to relieve anybody. What the tables show is which
  number does what, which is what a ruler needs in order to choose.
- **Relief off and relief on are different worlds**, which is why both tables are here: the first is the fisc, the second
  is the kingdom.

Nothing in the working copy was changed and nothing was tuned.

## Why the wide base leaves a smaller kingdom

Population at year forty, and where it came from, medians over five seeds, relief on:

| threshold | population | births | deaths | migrated out | settlers in | poverty |
|---|---|---|---|---|---|---|
| 1 basket | 77 | 76 | 48 | 0 | 44 | 4.8% |
| 2 baskets | 99 | 86 | 40 | 0 | 44 | 4.2% |
| 3 baskets | 101 | 91 | 43 | 0 | 43 | 7.7% |

Nobody leaves and the same number of settlers arrive, so the difference is made inside the kingdom: **ten fewer births
and eight more deaths over forty years** at the wide threshold. A tax that takes a fifth of every household's surplus
leaves less for the next generation and less for a bad year, and the loss shows up as people who were never born and
people who died, not as people who left.


# ===== THE-WAGE-FLOOR-IS-A-SWITCH-NOT-A-DIAL.md =====

# The wage floor is a switch, not a dial

The model has a wage floor measured in essentials baskets (`wage_floor_baskets`, 0.35 today). It is the closest thing the
kingdom has to a wage policy, and it behaves like a switch rather than a dial. Five seeds, eighty years, medians, the
current model from one tree, relief on, tax at eighteen percent.

| floor | wage share of income | town wage | employed | population | firms |
|---|---|---|---|---|---|
| 0 | **0.00%** | 0.000 | 27 | 297 | 9 |
| 0.005 baskets | **9.74%** | 0.760 | 25 | 372 | 13 |
| 0.35 baskets, the setting today | **15.77%** | 2.342 | 24 | 346 | 11 |

Per seed at a floor of zero the wage share is 0.00, 0.00, 0.00, 0.02 and 0.04 percent. **The kingdom employs twenty-seven
people and pays them nothing.** At half a percent of a basket the same model pays a tenth of all income in wages.

## What that means

- **The wage is not a market outcome here; the floor is what turns the wage on.** Any positive floor produces a wage, and
  zero produces none, with employment unchanged. Twenty-four to twenty-seven people are employed at every floor in the
  table, so this is not about how many work: it is about whether the work is paid.
- **Above zero the dial is weak.** Going from half a percent to thirty-five hundredths of a basket moves the share from
  9.74% to 15.77%, and the population moves *down* from 372 to 346. So the wage share a kingdom has is mostly decided by
  whether it has a floor at all, not by how high the floor is.
- **This is the seventh cliff in this model**, after regard for trade, the homestead rule, the wage setting itself, the
  interest rate, farm output and the relief line's shape. It is the same lesson: in this model a change's size cannot be
  calibrated against an outcome, because the response is not smooth.

## What is honest about it

- **Five seeds, one horizon (eighty years), no ruler.** The floor is set from outside and held.
- **The employment count does not move, and that is the surprising part.** A model where paying nothing still employs
  twenty-seven people is a model whose labour market is not cleared by the wage; that deserves its own pass, and this note
  does not explain it.
- **The wage share here is wages over household income**, read from the payments the model made, not recomputed from a
  rule. The settings were read first.
- **A floor of zero is not a policy anyone would choose**; it is the control that shows what the floor does. The point is
  that the model's response to the floor is a step, so a ruler choosing a wage policy is choosing whether labour is paid
  before he is choosing how much.

Nothing in the working copy was changed and nothing was tuned.

## The employment count that does not move, answered

At a floor of zero, in one kingdom at eighty years: **twenty-four people are matched to firms, none of them is paid
anything**, firms ask for 90.1 units of labour against 24 units available, and the town wage is 0.000. At the setting
today: twenty-five matched, twenty-eight people with a wage above zero, and 88.02 coin paid.

So the labour market here is not cleared by the wage at all. Firms take every hand available at whatever the wage is,
including nothing, and the demand that goes unmet, 90.1 against 24, does not raise the wage because the wage is set by
the floor and not by the shortage. **That is a design fault, not a measurement artefact**: a market where the price
neither allocates the work nor answers a shortage is a rationing rule wearing a wage.


# ===== THE-WAGE-RULE-IS-THERE-AND-A-YEAR-WITH-NO-FIRMS-KILLS-IT.md =====

# The wage rule is there, and a year with no firms kills it

The labour market does not clear. Firms asked for 90.1 units of labour against 24 available, twenty-four people were
matched and none was paid, and the shortage never raised the wage. This is the answer to why.

## The rule is there

`laborMarket()` in the model reads, in effect:

```
ratio = demand / supply
wage_town = clip(wage_town * ratio ^ wage_adjust, floor, 6.0)
```

That is a wage that answers a shortage: demand three times supply multiplies the wage by about 1.39 at the model's
adjustment of 0.25. The mechanism exists, it is the one the comment says it is, and there is no other writer of the wage
in a headless run.

## And it is killed by its own arithmetic

Traced year by year, one kingdom, at a wage floor of zero:

| year | demand | wage before | wage after |
|---|---|---|---|
| 1 | 0 | 0.900 | 0.900 |
| 2 | **0** | 0.900 | **0.000** |
| 3 | 0 | 0.000 | 0.000 |
| 4 to 80 | any | 0.000 | **0.000** |

A year with no firms has no demand, the ratio is zero, and **the wage is multiplied by zero. Zero is absorbing**: every
later year multiplies zero by something, and the wage never comes back. The shortage in year thirty cannot raise a wage
that is already nothing, because the rule updates the wage from the wage.

At the setting the model ships with, a floor of 0.35 baskets, the same trace reads 0.900 to 0.2939 in year two, then
0.2676, 0.2775, 0.3243, 0.3267: **the floor is the only thing that recovers the wage**, and it recovers it because it is
the only term that does not depend on the wage's own last value.

So the answer to the question asked is: a rule that is there, and overridden by its own arithmetic. Not missing, not
disabled by another system, and not a design decision: a multiplicative update from a value that can reach zero.

## What the model does if the wage is allowed to move

One line, in a throwaway copy: a year with no demand leaves the wage where it is. Five seeds, eighty years, medians, all
runs from one tree with the patched tree carrying a marker.

| variant | wage share | town wage | employed | people paid | poverty | population | firms |
|---|---|---|---|---|---|---|---|
| as it stands, floor 0 | 0.0% | 0.000 | 27 | 0 | 9.5% | 297 | 9 |
| as it stands, floor 0.35 | 15.8% | 2.342 | 24 | 26 | 6.7% | 346 | 11 |
| demand guard, floor 0 | **10.0%** | 0.659 | 30 | 40 | **6.9%** | 303 | 13 |
| demand guard, floor 0.35 | 13.9% | 0.938 | 18 | 23 | 8.1% | 329 | 4 |

With the guard and no floor at all, the wage finds a level of its own, 0.659, pays 10.0% of income in wages, pays forty
people rather than twenty-six, and leaves poverty at 6.9% against the floor's 6.7%. **The floor is not needed for the
poor; it is masking a bug.**

## What is his to decide, and what is mine to report

- **The one-line guard is not a fix I can make.** It changes the working copy, and the standing rule is new files only.
  It is measured, it is one line, and it is in the note.
- **Whether the kingdom should have a wage floor at all is a design decision**, and the table above is the first
  measurement of what the model does without one when the wage is not dead.
- **The deeper question is not this bug.** Even with the guard, firms demand far more labour than exists and the wage
  settles where it settles: this model matches hands to firms and pays them, but it does not ration work by price. That
  is a design question about the labour market, not a defect with a one-line answer.

## What is honest about it

- **Five seeds, one horizon, no ruler.** The floor is set from outside and held.
- **The guard changes more than the bug**: at a floor of 0.35 it also lowers the wage share from 15.8% to 13.9%, because
  the wage no longer falls to zero and recovers differently. The comparison at floor 0.35 is between two different
  histories, not one history with and without a bug.
- **The patched copy is throwaway and marked**; the working copy is untouched and no file in it was edited.
- **A one-line change is still a change.** It needs his approval before it goes anywhere near the game.

Nothing in the working copy was changed and nothing was tuned.


# ===== THE-GUARD-IS-BUILT-AND-IT-BREAKS-THE-PORT-SIX-WAYS.md =====

# The guard is built, and it breaks the port six ways

The decision was to apply the wage guard in the model rather than in a throwaway copy: a wage permanently zeroed by a
year with no firms is arithmetic damage, not a wage outcome. I built it, ran the suite, and it does not go in as it
stands. This note is what happened.

## What is built

`EconomyWageRule.ts`, new: the model's own rule with one condition added, `nextTownWage({ wage, demand, supply, adjust,
floor, ceiling })`. A year with no demand or no supply returns the wage unchanged; any other year moves it by the
shortage and clamps it to the floor and the ceiling. Nothing else about the rule is different, and no number in it is a
design choice. `tests/noor-brain-wage-rule-test.ts`: sixteen checks, all passing, including seventy-eight years without
firms not ending the wage, the next year with firms moving it again, and the known limit stated openly: a wage already at
zero that faces demand stays at zero, because this file does not invent an anchor.

## What it does to the kingdom, measured in the model

One line in `laborMarket()` calling that rule. Five seeds, eighty years, medians, the repo's own tree:

| floor | wage share | town wage | employed | people paid | poverty | population | firms |
|---|---|---|---|---|---|---|---|
| 0, before | 0.0% | 0.000 | 27 | 0 | 9.5% | 297 | 9 |
| 0, after | **10.0%** | 0.659 | 30 | 40 | **6.9%** | 303 | 13 |
| 0.35, before | 15.8% | 2.342 | 24 | 26 | 6.7% | 346 | 11 |
| 0.35, after | 13.9% | 0.938 | 18 | 23 | **8.1%** | 329 | 4 |

The wage never reaches zero in any of the five seeds once the guard is in.

**And the floor's own case gets slightly worse**: 6.7% poverty before the guard, 8.1% after, with fewer firms and a lower
wage. The floor was not only masking the bug; the kingdom that had the bug also had a floor that lifted the wage to 2.34
coin, and the corrected kingdom settles at 0.94. Any sentence about what the floor does has to be measured again after
the guard, not before it.

## What it breaks

Six checks in `tests/noor-brain-economy-brakes-test.ts` fail with the guard in and pass without it, and they are the
port's parity contract:

- "with the brakes off the run is unchanged: every column of every year, to a rounding of the last bits": 1,016 of 5,160
  cells identical, 4,144 differ from year 2.
- "with the brakes on the braked kingdom is the reference's, to the man": identical for 10 years, then parted at year 11.
- "until the port's drift first shows, the know-how, food price and living standard are the reference's": drift first
  shows at year 4.
- "the starvation draw is the reference's: the same births, deaths and people every year": parted at year 39.
- and two more that read from those.

That is not a bug in the guard: it is the guard doing what it says. The model's whole reason for existing is to reproduce
its reference for the same seed and settings, and a corrected wage path stops it doing that. **The parity contract and
the correction cannot both be the default.**

## What is not done, and why

The one line is **reverted**. The working copy is untouched, the module and its test are in, and the measurement above was
made with the line in place and taken out again. Applying it is a decision about the port's contract, which is his, not
mine, and not a thing to slip in under an instruction about a bug.

The two shapes it could take, both one line and both measurable the same way:

1. **The guard becomes the default and the parity contract yields**, with the six checks re-baselined against the
   corrected model. The port stops being a bit-for-bit port and becomes the model, which is a real change in what this
   codebase is for.
2. **The guard goes behind a setting** that defaults to the reference behaviour, so the port stays a port and a kingdom
   that wants a wage which survives a year without firms turns it on. The default kingdom keeps the defect.

There is no third option that keeps both, and I am not going to pretend there is.


# ===== THE-FLOOR-AFTER-THE-GUARD-COSTS-THE-POOR.md =====

# The floor, after the guard, costs the poor

The wage guard is in the model now, on by default, and the sentence about the wage floor has to be measured again because
the kingdom the floor was measured in was a kingdom whose wage was dead. Five seeds, eighty years, medians, the repo's own
tree, relief on, tax at eighteen percent.

| guard | floor | wage share | town wage | people paid | poverty | population | firms |
|---|---|---|---|---|---|---|---|
| off | 0 | 0.0% | 0.00 | 0 | 9.5% | 297 | 9 |
| off | 0.35 | 15.8% | 2.34 | 26 | 6.7% | 346 | 11 |
| off | 0.6 | 10.9% | 1.02 | 16 | 5.7% | 287 | 4 |
| off | 0.9 | 11.7% | 0.94 | 27 | 4.0% | 345 | 8 |
| **on** | **0** | **10.0%** | 0.66 | 40 | **6.9%** | 303 | 13 |
| **on** | **0.35** | **13.9%** | 0.94 | 23 | **8.1%** | 329 | 4 |
| **on** | 0.6 | 13.6% | 1.49 | 38 | 7.1% | 353 | 19 |
| **on** | 0.9 | 14.8% | 1.60 | 24 | 4.4% | 353 | 6 |

**With the wage no longer dead, a floor of 0.35 baskets leaves poverty at 8.1% where no floor leaves 6.9%**: the floor now
costs the poor rather than helping them. It also pays fewer people, 23 against 40, and leaves a quarter of the firms, 4
against 13. The earlier sentence, "the floor is not helping the poor, it is masking the bug", was right about the masking
and wrong about the direction: once the bug is gone, the floor is worse than nothing for the poor and better than nothing
for the wage, which is a trade, not a win.

At a floor of 0.9 baskets the picture turns again: poverty 4.4%, the lowest in the table, with the highest wage, 1.60,
and 353 people. So the floor is not a dial that turns poverty down as it rises: 0.35 is worse than 0, 0.6 is worse than
0.35, and 0.9 is better than all of them. **That non-monotonic shape is the thing to carry to him**, not any single row.

## A second thing the guard changed

Before the guard, at a floor of zero, firms asked for 102 units of labour against 26 urban adults and left 75 unfilled.
After the guard the same measurement reads 49 asked against 29 available and **4.2 unfilled**. The anomaly of firms
demanding four times the labour that existed was mostly the dead wage: labour was free, so firms accumulated capital and
demand for hands they could not get. With the wage alive, the market is close to clearing, and the design question about
rationing work by price is smaller than it looked, though it is still there: at a floor of 0.9, 6.9 units go unfilled.

## What is honest about it

- **Five seeds, one horizon, no ruler.** The floor is set from outside and held for the whole period.
- **The floors are not evenly spaced and the ordering is not smooth**: 0.35 being worse than both 0 and 0.6 is a cliff,
  the eighth this model has produced, and the note reports it rather than smoothing it.
- **Poverty here is the single headline**, income below one basket per adult-equivalent, empty households excluded.
- **The guard changes the baseline of every earlier measurement in this repo that used a floor of zero.** Any note
  measured before today at a floor of zero describes a kingdom whose wage was dead, and should be re-read with that in
  mind; the ones that matter are named in `WHERE-THE-SIX-CANDIDATES-STAND.md`.

Nothing else was tuned and no other number was moved.


# ===== THREE-SHAPES-FOR-A-LABOUR-MARKET-AND-WHAT-EACH-DOES.md =====

# Three shapes for a labour market, and what each does

The model matches hands to firms without rationing work by price. With the wage guard in, that is no longer a yawning
hole, 4.2 units unfilled at a floor of zero instead of 75, but it is still a design question, and this note puts three
plausible shapes beside each other with numbers. **None of them is wired; each is one line in a throwaway copy; the
parameters inside them are mine and are named so they can be argued with.**

## The three shapes, the one with nothing of ours in it first

1. **Hires what profit pays for.** A firm asks for its capacity or as many hands as last year's positive profit can pay
   for at this year's wage, whichever is smaller. **No free parameter and no number either of us chose**, which is why it
   is first: it is the only one of the three that is not partly our guess about his world.
2. **Capacity, as it is.** A firm asks for as many hands as its capital can use, whatever the wage. The model as it
   stands, and the baseline every other row is read against.
3. **Appetite falls with the wage.** A firm asks for its full capacity only while the wage is at or below what a worker
   needs to live on (one essentials basket), and asks for proportionally fewer hands as the wage rises above it, reaching
   none at twice a basket. **The two-basket limit is ours, not his**: it is a plausible rule, not a measured one, and the
   row it produces should be read with that in mind.

## The numbers

Five seeds, eighty years, medians, each run from its own tree with the wage guard in, relief on, tax at eighteen percent.

| shape | floor | wage share | town wage | demand against adults | unfilled | people paid | poverty | population | firms |
|---|---|---|---|---|---|---|---|---|---|
| capacity, as it is | 0 | 10.0% | 0.66 | 49.2 against 29 | 4.2 | 40 | 6.9% | 303 | 13 |
| capacity, as it is | 0.35 | 13.9% | 0.94 | 18.5 against 38 | 0.7 | 23 | **8.1%** | 329 | 4 |
| appetite falls with the wage | 0 | 10.4% | 1.31 | 35.6 against 34 | 2.2 | 32 | 6.6% | 309 | **27** |
| appetite falls with the wage | 0.35 | 12.2% | 1.31 | 33.5 against 36 | 0.5 | 35 | **5.7%** | 362 | **30** |
| hires what profit pays for | 0 | 8.4% | 1.27 | 37.6 against 33 | 4.5 | 41 | 7.5% | 321 | 22 |
| hires what profit pays for | 0.35 | 12.4% | 1.09 | 26.6 against 28 | 0.7 | 29 | 7.3% | 329 | 22 |

## What the table says

- **The wage rises in both alternatives and the share of income in wages does not fall much.** A firm that pulls back as
  the wage rises still pays 10.4% against the baseline's 10.0% at a floor of zero, and 12.2% against 13.9% at 0.35. So
  rationing by price does not have to cost the workers their share; it changes who is hired and how many firms exist.
- **The number that moves most is the number of firms**: 27 and 30 under the appetite rule against 13 and 4. When firms
  hire less each, more of them fit, and the kingdom's industry is made of many small workshops instead of a few large
  ones.
- **Poverty follows the floor, not the shape.** Every shape is around 7% at a floor of zero; the shapes differ by a point
  or so, and the floor moves it by more than that in two of the three.
- **The profit rule is the most conservative**: the lowest wage share, 8.4% at a floor of zero, and poverty 7.5%. It is
  the only one with no parameter I chose, which makes it the easiest to defend and the least flexible.

## What is honest about this

- **These are illustrations, not a recommendation.** Two of the three shapes contain a number I picked (the two-basket
  appetite limit) or a rule I wrote (profit pays for hands). Nothing here has been in a run longer than eighty years or
  under a ruler.
- **Five seeds and one horizon.** Differences of a point in poverty are inside what five seeds can produce; the firm
  counts, 13 against 27, are not.
- **The shapes change the firms' entry and exit too**, because a firm that cannot hire does not grow, so the effects on
  firm count are partly about firm dynamics and not only about hiring.
- **Nothing is wired.** Each is one line in a throwaway copy, and the working copy has only the wage guard in it.

The choice among them is his: this note exists so he is choosing between three measured kingdoms rather than accepting a
mechanism someone picked for him.


# ===== TWO-RULERS-DO-DIVERGE-THE-GATE-AVERAGES-SIX-CONSTANTS-INTO-IT.md =====

# Two rulers do diverge; the gate averages six constants into it

The certification gate fails because a 15% wage tax and a 45% wage tax come out 87.5% and 90.9% similar, against its own
15% rule. This is what is actually happening, measured on the gate's own numbers, seed 4242.

## The pair is not near-identical

| dimension | 15% ruler | 45% ruler | overlap |
|---|---|---|---|
| population, six months | 16 | 10 | 0.625 |
| treasury | 4,278 | 4,503 | 0.950 |
| satisfaction | 86 | 69 | 0.802 |
| top tenth's share of wealth | 49.62 | 35.48 | 0.715 |
| wealthy share | 0 | 0 | **1.000, pinned** |
| income poverty | 0 | 0 | **1.000, pinned** |
| employment | 100 | 100 | **1.000, pinned** |
| deaths | 0 | 0 | **1.000, pinned** |
| emigration | 0 | 0 | **1.000, pinned** |
| basket index | 1 | 1 | **1.000, pinned** |

Six of the ten dimensions are identical because **neither kingdom has had the time to move them**: nobody has died,
nobody has emigrated, nobody is rich yet, nobody is income-poor yet, employment is everybody, and the basket is one
basket. Each scores a perfect 1.0, and together they contribute six of the 9.09 points that make the gate's 90.9%.

The four that could move average 0.773. **The two kingdoms are 22.7% apart on everything that had a chance to differ.**

At twelve months the same reading is 87.97% by the gate's arithmetic, which matches the gate exactly, and 20.04% on the
seven dimensions that had moved by then; four were still pinned.

## What the two rulers actually do differently

Population: **38 against 10** after twelve months, from 8 at the start. The 15% kingdom takes in 12 arrivals and has 18
births; the 45% kingdom takes in **none** and has 2. That is the whole of the divergence: the punitive ruler does not
lose people, he simply never gains any.

And the revenue does the opposite of what a tax rise is for:

| over twelve months | 15% ruler | 45% ruler |
|---|---|---|
| wage tax withheld | **60.00** | **0.00** |
| business tax | **21.00** | **0.00** |
| payroll paid | 824.00 | 861.60 |

**A higher rate collects nothing.** The wage tax is withheld from private wages, and the private economy that pays those
wages does not exist in the kingdom whose tax is 45%: the base disappears as the rate rises. The crown's income is
therefore almost the same in both, which is why treasury and satisfaction move so little and why the pair reads as
similar once the pinned dimensions are averaged in.

## The two defects, separated

1. **A measurement defect, fixed here.** The gate averages dimensions that cannot move in the window. `src/game/
   kingdomDivergence.ts` (new) separates "could not differ" from "did not differ": a dimension is live when either
   kingdom has moved it from its starting value, pinned ones are named and never scored, and the reading reports the live
   divergence beside the plain average. `tests/kingdom-divergence-test.ts`, twenty checks, including that the plain
   average still reproduces the gate's 90.9% so the two numbers can be compared. **The 15% threshold is not touched.**
2. **A model defect, not fixed here.** The only thing a certification pattern changes is a wage tax, and that tax reaches
   one thin base which its own rate can destroy. That is a change to the monthly processor and the labour office, both
   existing files, and it is not mine to make under the new-files-only rule. What it would take is named in the public
   finance work: instruments on other bases, so a ruler's choice reaches the economy it is ruling.

## What is honest about this

- **One seed, two windows.** 4242 at six and twelve months. The gate runs six seeds and thirty-six months, and this note
  does not claim what the other five would say.
- **The live reading is not a pass.** 22.7% and 20.0% apart would clear a 15% rule, but a live-only average can be
  flattered by a single large dimension; population carries most of it here, 0.625 of the four live dims at six months.
- **The zero revenue at 45% is the finding to chase**, not the similarity number: a tax that collects nothing at the rate
  it is set to is a defect in its own right, whatever the gate says.


# ===== THE-RULERS-RATE-NOW-REACHES-THE-BASES-THAT-EXIST.md =====

# The ruler's rate now reaches the bases that exist

The certification gate failed because a 45% wage tax collected nothing while a 15% one collected 60 coin: the tax reached
private wages, and the private economy that pays those wages is the thing the punitive rate prevents. No ruler's revenue
falls to zero because the rate went up. A higher rate moves to whatever else can be taxed.

## What was wired

`EconomyRulerTaxBases.ts` (new) gives the ruler's rate three more places to land inside the Noor Brain's own tax step, all
beside the income tax that was already there:

- **the ground**: a share of the value of the land a household holds;
- **the heads**: a charge per adult, in fractions of an essentials basket;
- **the harvest**: a share of what the household's harvest is worth this year.

`KingdomEconomy.ts` calls it after the income tax, pays each household's share through the one door, and adds the take to
the treasury. **This is the only existing file touched, and it is a Noor Brain module in my own write space.** No game
tree file was edited, read-only or otherwise.

## The decisions logged for Muse

1. **The ruler's rate is the rate on every base.** A 45% rate is 45% on each; nothing renormalises it to a budget. That is
   what makes a punitive rate collect rather than evaporate.
2. **Each base carries its own weight**: a tenth of the rate on the ground, a twentieth per adult, a twentieth on the
   harvest. A land tax at the full rate would take the ground and a head charge at the full rate would take a family's
   whole basket. **These three weights are design choices, not measurements**, and they are the numbers a ruler would
   argue about.
3. **Nobody pays more than the coin in the purse.** What a household cannot pay is reported as unpaid, never netted
   against its land or its grain.
4. The income tax is untouched; this is added beside it.

## Before and after, five seeds, forty years, medians

| | rate 15% | rate 45% |
|---|---|---|
| before: tax over forty years | 76.6 | 219.4 |
| before: poverty | 11.8% | 13.6% |
| **after: tax over forty years** | **245.7** | **640.3** |
| **after: poverty** | **18.2%** | **85.7%** |
| after: population | 103 | 117 |

Two things to read in that table. **The ruler's rate now reaches the bases that exist**, so a higher rate collects nearly
three times what it collected before, and the light rate collects three times more than it did. And **a punitive rate on
real bases is ruinous**: at 45% poverty reaches 85.7% of households, because a rate that lands on the ground a family
lives off and the harvest it eats is not a tax on a surplus.

## What this does and does not settle

- **It settles the defect that revenue can fall to zero as the rate rises.** In the Noor Brain, a higher rate now collects
  more on every seed.
- **It does not settle the certification gate**, which runs the game tree. The game tree still withholds the wage tax from
  private wages only, and the fix there is a change to the monthly processor and the labour office, which are game files
  and out of bounds. That remains a patch to report, not a change to make.
- **The weights are mine.** A tenth, a twentieth and a twentieth are defensible and they are not measured; the 45% row
  shows what happens when they meet a punitive rate, which is the argument for a lower one, not for different weights.

## What is honest about it

- **Five seeds, forty years, no ruler.** The rate is set from outside and held.
- **Poverty here is the single headline**, income below one basket per adult-equivalent, empty households excluded, and it
  now includes the coin the new bases took.
- **The 15% divergence threshold was not touched**, and nothing here is called a pass: this is a measurement of a wiring,
  not a gate result.


# ===== THE-TAX-COMES-FROM-THE-ONE-HOUSEHOLD-ABOVE-TWO-BASKETS.md =====

# The tax comes from the one household above two baskets

Why one kingdom collected thirty-five coin of tax over forty years and another three and a half, with the same wealth at
the end. The answer is in the model's own rule, read this time instead of reconstructed.

## The rule as it actually is

The tax is eighteen percent of a household's income **above two baskets per adult-equivalent**, capped by the coin the
household is holding at that moment. The threshold is `tax_threshold`, and it is **2**, not 1. Three of my earlier
recompositions used 1 and produced tax figures that were three times the model's; they are corrected below.

## What that does in two kingdoms

| seed | tax over forty years | years with a household above two baskets | the largest payer's share of the year |
|---|---|---|---|
| 5 | 35.10 | 27 of 40 | 100% in years 20 and 30, 45% in year 40 |
| 23 | 3.43 | 29 of 40 | 100% in year 10, 62% in year 30, 31% in year 40 |

**In the years that mattered, one household paid the kingdom's whole tax.** Seed 5, year thirty: sixteen households, two
above two baskets, and the larger of them, with an income of 13.96 coin against an allowance of 2.77, paid all 2.01 coin
the crown collected. Seed 23 clears the threshold in just as many years, and collects almost nothing, because what clears
it there clears it barely: its largest payer in year thirty paid 0.03.

So the difference between the two kingdoms is not liquidity (no household in either had its tax capped by its purse), and
it is not the cash share of wealth. It is **how far above two baskets the richest household stands**. One kingdom has a
household eleven times the allowance; the other has none.

## The corrections this note carries

- The first figure I gave was "35.10 against 3.43 in year forty". Wrong frame: those are forty-year totals, and the
  fortieth year alone is **0.92 against 0.52**.
- The second figure I gave was "4.03 against 3.74 in year forty". Wrong arithmetic: those were recomputed with a
  one-basket threshold. The model's threshold is two, and the fortieth year's real tax is 0.92 against 0.52.
- The mechanism I first suspected, the cash cap, is measured and rejected: **no household in either kingdom had its tax
  capped by its purse** in the years examined.

## What is honest about it

- **Two kingdoms, examined in depth; five in the wider table.** The pattern is shown in the two that differ most, not
  proved across a population.
- **The threshold is a setting** (`tax_threshold`, 2 today) and a ruler's choice. A threshold of one basket would make
  the tax reach many more households, and this note does not say which is better: it says what the two does.
- **This is a property of a flat rate on a high threshold**: revenue tracks the richest household, not the kingdom. That
  is a mechanism, not a verdict, and it is the kind of thing the public finance module was built to let a ruler change.
- **Every figure here is the model's own tax**, read from the payments it made, not recomputed from its rule.

Nothing in the working copy was changed and nothing was tuned.


# ===== ONE-NUMBER-CALLS-TWO-KINGDOMS-THE-SAME-WHEN-THEIR-POVERTY-IS-NOT-THE-SAME.md =====

# One number calls two kingdoms the same when their poverty is not the same

The third of the six ranked candidates from the outside pass, turned into a measured improvement. Every figure below is
measured in the repo: five seeds, forty years each, the live model with the measured relief fix in place.

## The candidate

Replace the single poverty number with a household welfare model: income security, consumption security, asset security
and persistence, with categories for the temporarily poor, the chronically poor, the asset-poor, the income-poor but
asset-secure, and the subsistence-insecure. Keep the existing counter as the comparable headline, but stop letting it
stand for the kingdom's welfare.

## Before: what the one number says about five kingdoms at year forty

| seed | households | below one basket | hungry this year |
|---|---|---|---|
| 5 | 62 | 27.4% | 9 |
| 13 | 73 | 38.4% | 12 |
| 17 | 61 | 26.2% | 6 |
| 23 | 66 | 31.8% | 11 |
| 29 | 75 | 36.0% | 7 |

Now the pair the headline cannot tell apart. Seeds 5 and 17 sit **1.19 points** apart on the headline, 27.4% against
26.2%. On everything else that makes them different societies:

| | seed 5 | seed 17 |
|---|---|---|
| below one basket | 27.4% | 26.2% |
| subsistence-insecure, short of food at year forty | **14.5%** | **9.8%** |
| chronically poor, below one basket in half their years | **8.1%** | **16.4%** |
| income-poor but holding three or more baskets of net worth | **11.3%** | **4.9%** |
| secure | 66.1% | 68.9% |
| households hungry at year forty | 8 | 6 |

Same headline. In one, half again as many people are short of food; in the other, twice as many are poor as a standing
condition rather than a bad year, and the poor mostly have nothing behind them. A ruler told "27%" and "26%" would think
he was looking at the same kingdom twice.

## What the record says that the year cannot

Chronic is a property of the record, not of the day. Of the twenty-three poor households across the five seeds at year
forty, most were poor in at least half their observed years: the chronic count is 5, 4, 10, 7 and 12, against a
temporarily-poor count of 0, 1, 0, 0 and 4. **In this model poverty is mostly not a bad year. It is a standing state**,
and the headline has no way to say so.

## After: the reading

`src/ai/noor-brain/economy/EconomyHouseholdWelfare.ts`, a new module that reads each household's own record year by year
and puts it in one of six categories, in this precedence:

| category | what it means |
|---|---|
| subsistence_insecure | ended the year short of the food it needed |
| chronically_poor | below one basket in at least half its observed years, three years minimum on record |
| income_poor_asset_secure | below one basket this year, holding three or more baskets of net worth |
| temporarily_poor | below one basket this year, no record of it, no cushion |
| asset_poor | above one basket this year, owns no land, no capital, under a basket of coin |
| secure | everything else |

The headline is kept exactly: below one basket in the last year observed, over the households observed. It is the first
line of the reading, and the categories are added beside it, not instead of it.

## Verdict: adopted

It measures better than the headline on the only test that matters: two kingdoms the headline calls identical, 1.19
points apart, are 8.3 points apart in chronic poverty and 4.7 points apart in hunger. That difference is a fact about
those two kingdoms that the model could not state before this pass.

## What is honest about it

- **It is not wired.** New files only: the module and its test.
- **The asset-poor category is empty in the model.** Not one household in any of the five seeds, 61 to 75 households
  each, is above the line and owns nothing at year forty. The category is sound arithmetic and it is exercised in the
  tests, but in this model it currently counts nobody, so its usefulness here is unproven rather than shown.
- **Three thresholds are design choices, not measured results**: chronic at half the observed years, a cushion at
  three baskets, hunger at the engine's own five percent. Each is an option a caller can change, and none was tuned to
  produce the table above.
- **The panels cover forty years and only households that existed**: a household that died before year forty leaves a
  shorter record, and a one or two year record can never be called chronic by construction.
- **The category split does not by itself prove a society is worse off.** It says what kind of poverty a kingdom has,
  not how much of it there is; the headline still answers that question and is still the number to compare across
  kingdoms.

`tests/noor-brain-household-welfare-test.ts`: thirty-six checks, all passing, including that the headline is preserved
unchanged, that a one-year record is never chronic, that a household above the line owning nothing is invisible to the
headline, that hunger outranks a cushion, and that every household lands in exactly one category.

Nothing in the working copy was changed and nothing was tuned.


# ===== TWO-GROUPS-THAT-LOOK-THE-SAME-TODAY-DID-NOT-LIVE-THE-SAME-YEARS.md =====

# Two groups that look the same today did not live the same years

The fourth of the six ranked candidates from the outside pass, turned into a measured improvement. Every figure below is
measured in the repo: five seeds, forty years each, the live model with the measured relief fix in place.

## The candidate

Give social groups a memory. For each group track its current position, what it has paid, what it has received, past
concessions, broken promises, how long deprivation has lasted and how much influence it believes it has. Twenty years of
heavy payment should not look like one year of it, and a concession should not wipe out history on the day it lands.

## Before: what the model keeps about a group

The model reads a group's year: how many households, whether they are short of what they need, how much say they seem to
have, and it keeps a short record of the loud events, a riot or a flight, that fades by half every thirty years. What it
does not keep is the account. The coins themselves pass through a ledger that records every movement by payer, cause and
year, and then the year ends and nothing adds them up per group. The tax a household paid over forty years is knowable
only if somebody keeps the sum.

So here is a pair of kingdoms whose landless households are, on every field the model reports today, the same households.

| | seed 5 | seed 17 |
|---|---|---|
| landless households at year forty | 2 | 2 |
| what they paid in year forty | 0.00 | 0.00 |
| short of their needs in year forty | no | no |
| **years on record short of their needs** | **14** | **16** |
| **longest unbroken run** | **5** | **8** |
| **what they received over forty years** | **13.00** | **15.38** |
| **how their believed influence moved** | **+0.04** | **-0.22** |

Same present. One group has gone without for eight years running; the other has never managed more than five in a row.
The model's own report cannot tell a reader which kingdom he is in.

The landed households show the same blind spot with money instead of years:

| seed | households at year forty | paid in year forty | paid over forty years | years short of need |
|---|---|---|---|---|
| 5 | 18 | 3.93 | 40.63 | 2 |
| 13 | 21 | 0.23 | **2.23** | 0 |
| 17 | 22 | 3.21 | **56.49** | 7 |
| 23 | 24 | 1.54 | 9.14 | 0 |
| 29 | 20 | 0.60 | 4.20 | 3 |

Two kingdoms with twenty-one and twenty-two landed households, both paying a couple of coins this year, are **twenty-five
times apart** in what those households have paid over the record, and one has had seven years of need against the
other's none.

## After: the account book

`src/ai/noor-brain/economy/EconomyGroupMemory.ts`, a new module. The caller names the groups, records each year's payment
and receipt, says whether the group was short that year, and records concessions and promises. The module keeps the
totals, the unbroken runs, the age of the last concession in years of record, the promises kept, broken and still open,
and how far the believed influence has moved. `samePresent` says whether two groups look alike today, and
`recordDifference` lists where their records do not agree.

It carries no poverty line and no weight of its own: a year is deprived only if the caller says so, and a promise is
open until somebody settles it. Open is never quietly counted as kept.

## Verdict: adopted

It answers the question the model could not: two groups identical on every field the kingdom reports today, and 5
against 8 years of unbroken need behind them. That is the difference the candidate asked for, measured, not assumed.

## What is honest about it

- **It is not wired.** New files only: the module and its test.
- **The influence field is a stand-in in the measurement.** The model has no reading of how much say a group believes it
  has, so the run above puts the group's share of the kingdom's adults in that field. The field belongs to the caller;
  nothing in the module invents a belief.
- **The two big groups empty out.** By year forty almost every household in this model holds land, so the landless and
  townsmen groups have two households or none. Their records mostly describe years when they existed, and the pair above
  was chosen because both still had two households. A group's account does not disappear when its households do.
- **A record is not a cause.** The account says a group paid for twenty years and went without for eight; it does not
  prove that the payment caused the deprivation. That link is a question for the model's own rules, not for this book.
- **The concession and promise parts are unexercised in the model.** No concession and no promise was recorded in these
  runs, because the model has neither; both are tested at the module level only.

`tests/noor-brain-group-memory-test.ts`: thirty-eight checks, all passing, including that a concession does not erase the
deprivation before it, that a concession dated off the record is not aged against it, that an unsettled promise is never
counted as kept, that two groups with the same present are still told apart by their records, and that nothing divides by
zero when a group has no households.

Nothing in the working copy was changed and nothing was tuned.


# ===== SIX-WAYS-I-FOOLED-MYSELF-TODAY-AND-THE-RULE-AGAINST-EACH.md =====

# Six ways I fooled myself today, and the rule against each

Every one of these produced a number I reported and then had to correct. They are written down here because the same
mistakes will be made again by whoever measures this model next, and a rule with a scar behind it is worth more than a
rule.

| the mistake | what it looked like | the rule |
|---|---|---|
| 1. Recomputing the model's rule instead of reading its settings | I computed tax as eighteen percent above one basket and got 4.03 coin; the model's threshold is two baskets and the real figure was 0.92 | **Read the setting before you recompute the rule.** If you are multiplying by a number, that number came from somewhere: quote where. |
| 2. Mixing a copy of the model with a newer module outside it | A concession measured as having no effect at all, because the module wrote a field the copy never read | **One source tree per experiment.** The model and every module it calls must come from the same place, or the result is about the mismatch, not the model. |
| 3. A counter outside the loop | Forty years of tax reported as one year's tax | **Reset every per-year counter inside the loop**, and if a figure is meant to be a year's, print the year beside it. |
| 4. Indexing past the end of an array | A harvest summed as `NaN` on two seeds, which made a gate look failed | **Read the array length against the roster before indexing.** `NaN` from `undefined` is silent; a length check is not. |
| 5. Counting a flag that was never stored | "The cap bound in 0 of 400 years" because the measurement copy stored `{total, cap}` and the counter read `capped` | **A zero everywhere means check the field exists.** Print one sample of the structure you are reading before counting over it. |
| 6. Trusting a surprising magnitude | "Ten times the tax for the same wealth" in a single year, which was a forty-year total | **When a number surprises you, measure the same fact a second way** before reporting it: here, a spy on the payment and a read of the rule, compared. |

## The shape that catches most of them

For anything that touches money or a household, do it in this order: read the setting; run the model from one tree;
snapshot what you need at the moment of the step, not at the end of the year; compare your reconstruction against what
the model actually did; and if the two disagree, the model is right and your reconstruction is the thing to fix.

## What it cost today

Four reported figures corrected, three of them the same mistake in different clothes (recomputing instead of reading),
and two of those corrections landed in messages to the person who is deciding what to do with this model. The repo keeps
all four visible at the head of their notes. The cost of the rule is one extra read per measurement; the cost of not
having it was a morning of corrections.


# ===== PATCH-FOR-BIRO-THE-RULERS-TAX-REACHES-THE-BASE.md =====

# Patch for Biro: make the ruler's tax reach the base that exists

Written for someone who has not followed this work. Every number here was measured in this repo today and the command that
produced it is named.

## The defect, in one paragraph

A ruler sets a wage tax: the certification harness runs the same seed under a light ruler (15%) and a punitive one (45%).
The tax is withheld from **private wages only** — the wages private businesses pay their workers. A punitive rate stops the
private economy from forming at all, so there are no private wages to withhold, and **the punitive ruler collects nothing**
while the light ruler collects 81 coin. A tax that collects less as the rate rises is not a tax; it is a hole where the
rate should be.

## The measurement that proves it

`tests/economy-certification-test.ts` run as `CERT_MONTHS=12 CERT_SEEDS=4242 CERT_PATTERNS=inclusive,extractive`, which
runs one kingdom for twelve game months under each ruler:

| over twelve months, seed 4242 | 15% ruler | 45% ruler |
|---|---|---|
| wage tax withheld (`lastMonthStats.taxWithheld`) | **60.00** | **0.00** |
| business tax (`lastMonthStats.businessTax`) | **21.00** | **0.00** |
| payroll paid to citizens | 824.00 | 861.60 |
| population, start to end | 8 to 38 | 8 to 10 |
| arrivals / births | 12 / 18 | 0 / 2 |

So the punitive kingdom pays almost the same payroll and collects none of it, and it never grows because nobody arrives.

## The change, in two places

**1. `src/game/laborOffice.ts`, the wage payment loop (around line 628-647).**

Today, each wage allocation goes through `applyWageTaxTransform(alloc.gross, taxPolicy, ...)`, and that is where the tax
comes from. The crown's own payroll is paid on a different path (`payrollPaid` in `src/game/save.ts`, around line 1715,
accumulated from `mp.paid`), and it is **not** put through the same transform.

The change: **put the crown's payroll through the same `applyWageTaxTransform` before crediting it**, and add the withheld
coin back to the treasury. The crown is paying its own people, so withholding from itself is a wash for the treasury and a
real difference for the citizen's income and mood, and it makes the tax base exist in a kingdom with no private sector.

Why this is the smallest honest change: it uses the transform that already exists, it cannot create or destroy silver
(the withheld coin goes to the crown, which is where it came from), and it does not touch any balance number.

**2. `src/game/monthlyProcessor.ts`, the month's tax sum (around line 1375-1388).**

`taxSum` accumulates `dayRes.taxWithheldGold`. Once the crown payroll is transformed, its withheld coin must be added to
that same sum so the month's report and the treasury agree. **This is a reporting change, not a second tax.**

## What must be measured after it is integrated

1. The same cell, twelve months, seed 4242: the 45% ruler must collect more than the 15% ruler, and the 15% ruler's own
   take must not change by more than rounding.
2. The full gate, six seeds by four patterns by thirty-six months, with the 15% divergence threshold **unchanged**.
3. Silver conservation: `totalWorldSilver` must be identical before and after, because a withheld coin moves, it does not
   vanish. The gate already asserts this per cell.

## What this patch does not do

- It does not raise or lower any rate. The rates stay the patterns' own.
- It does not make the punitive kingdom grow. Its growth comes from arrivals, and arrivals are a different mechanism.
- It does not touch the 15% divergence threshold, and it does not claim the gate will pass: a ruler who collects more but
  still cannot attract a single arrival may still produce a similar kingdom, and that would be a different defect.

## Related, and already done in my own space

The same defect, in the Noor Brain's own economy, is fixed there by putting the ruler's rate on the ground, on each adult
and on the harvest (`EconomyRulerTaxBases.ts`). Measured on five seeds and forty years: the take rises from 76.6 to 245.7
at fifteen percent and from 219.4 to 640.3 at forty five, and poverty rises from 11.8 to 18.2 and from 13.6 to 85.7. That
work is a model of what this patch would do in the game, not a substitute for it.
