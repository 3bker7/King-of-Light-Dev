# Noor Al-Shab: everything built and every simulation run, compiled for analysis

This file is a compilation, not a plan. It lists what was built into the game's economy and intelligence model, and for
each piece every simulation that was run, the numbers as they came out, and what is measured versus what was chosen by
hand. It ends with the open questions that are worth an outside analysis, and with the performance facts that decide
how the model can be made faster and easier.

Nothing here is tuned to look good. Where a result is weak, it says so. Where a mechanism failed, the failure is kept.

---

## 0. How to read this: the runs behind every number

Every figure below comes from a run, and every run is listed here so that no two results can be confused with each other.
A run is identified by the commit it landed in, its seed, the flags it was run with, its horizon, and where its
year-by-year recording lives. Where a recording is not committed to the repository, this file says so and carries its
tables instead.

| run | commit | seed | flags | horizon | where the recording lives |
|---|---|---|---|---|---|
| the outside reference, reproduced | e1b8585 | the reference's own | the reference's own settings | 714 years | checked against the reference's printed output; not recorded by us |
| the thousand-year tape, world as it stands | e1b8585 | 20261205 | brakes on, culture and schooling emerging, kings on, soil depletion 0.03 and recovery 0.005 | 1,000 years | the tape the firm layer reads (fixture `kingdom-tape-b3.json.gz`); the full thousand years were recorded in sittings outside the repository, and section 3b carries them at ten-year intervals |
| the five hundred firms | e1b8585, 8ea6fef | none of its own - it reads the tape | layer defaults, then one option at a time | the tape's years | the firm index and the report tables; section 4 |
| four seeds | 83bb9ad | four different kingdoms | the same settings as the tape | the tape's years each | section 4b and the seeds table |
| the capital ceiling made an option | 534ce2b | 20261205 | ceiling on, off, and the sweep | 1,000 years | section 9 of the firms document |
| competition by efficiency | 92ea6d3 | 20261205 | competition in place of the ceiling | 1,000 years | section 9 of the firms document |
| the food price answers the shortage | 5445e54 | 20261205 | price stop removed, nothing else changed | 520 years | the parity check and the price table |
| the corrected thousand-year recording | 31962aa added the switch; recorded after it | 20261205 | `FOOD_MARKET=1`, meaning the price stop removed, everything else as the tape | 1,000 years | recorded in sittings outside the repository; the firms document section 10 and the supply measurement file carry its tables |
| the three answers to a shortage (new ground, imports, know-how) | a309370, 2be2c9c | 20261205 | price stop removed, one rule at a time, strengths authored and named | 520, then 600 years | the supply measurement file, year by year |
| the tenancy rule (a diagnosis that was rejected) | 22ffb82 | 20261205 | price stop removed, ground let to households with hands | 600 years | the supply measurement file; result: no change at all |
| holding fertility where it stood (a diagnostic) | 236a864 | 20261205 | price stop removed, fertility reset to its year-480 level every year | 600 years | the supply measurement file |
| resting the ground while it is weak | d51c99f, 98d2ea5 | 20261205 | price stop removed, fallow rule on | 600 years | the supply measurement file; result: worse than doing nothing |

**Two endpoints that are one run, not two.** The corrected world is reported twice: 48,488 people at year 1000, and 127
people at year 600. Those are the same run, the same trajectory, read at two horizons - the recording gives 127 at year
600 and 48,488 at year 1000 on the way. They are not two worlds and not two results, and neither figure is a typo for the
other.

**The older bundle is historical.** The three files delivered on 5 December for the study session - the verdict document,
its scorecard and the earlier compiled analysis - are superseded wherever this file differs from them. They were written
before the corrected world was measured and before the cause of the collapse was found. They are kept as the record of
what was believed at that time, not as the current reading.

**Labels that must survive into any summary.**
- Short farm labour is a **rejected explanation**. It was reported, then measured: a rule that lets unworked ground out to
  households with hands changed nothing at all, because the farms were staffed (89,274 adults against 76,567 hands used).
  The real cause is worn-out ground.
- Holding fertility constant is a **diagnostic, not a shipped fix**. Nothing in the kingdom holds fertility; the test
  exists only to say which constraint binds.
- Resting the ground is a **rule that was built and measured, and it made the kingdom worse**. It is not a fix either.
- The four seeds, the sweeps over the firm layer's authored numbers, and the firm diagnostics have **not yet been run on
  the corrected world**. Until they are, the corrected-world firm figures are one history, and the documents say so.

---

## 1. What the model is

The game is a kingdom simulation. Its economy layer produces people, households, land, food, prices, wages, workshops,
know-how, a crown with a treasury and a line of rulers, and two stocks - culture and schooling - that appear on their
own when the world allows them. A king is the player. The model never decides for the player's king; it advises. Subjects
and kingdoms without a player are fully model-driven.

Two layers sit on top of that economy and were added most recently:

- **Traits.** Every person has fourteen traits (Big Five personality, plus risk, patience, locus of control, trust,
  need for achievement, honesty, power motivation, and ability). They are formed from the world the person was born
  into, from his father through inheritance, and from a fixed per-person temperament. Nothing in a decision is random.
- **Firms.** Five hundred firms over a thousand years, each with a leader whose traits drive five decisions a year
  (adopt a better method, buy a patron, sell abroad, hide tax, give to the poor), with succession, closing, and luck that
  is keyed rather than drawn. The firm layer reads the economy each year and never writes back into it.

The governing law of the whole model: every cause has an effect, even 0.01, and nothing is absorbed silently. Balance
must be emergent, not asserted by a number.

---

## 2. What was verified against an outside reference, and how exactly

The model was built against a reference implementation of the same economy (a research artefact, not a public product).
The standard used throughout: where a mechanism can be checked exactly, it is checked to the bit; where a trajectory can
only resemble, the divergence is named rather than smoothed.

| what was checked | how | result |
|---|---|---|
| the economy's own brakes (a switch that turns off the reference's later additions) | same seed, brakes off, 71+ years | people, births, deaths and hungry households **identical** to the reference for the first 71 years; ground fertility identical in every year; know-how, food price and living standard to within 1e-8 until year 62 |
| the famine mechanism | three starvation settings (0, 0.55, 0.9) on seed 7 for 70 years | identical births, deaths and people every year; with hunger able to kill, 258 people against 363 after seventy years |
| the two emergent stocks (culture, schooling) | year-for-year against the reference | difference **zero**; culture appeared in year 51 and schooling in year 73, the reference's own years; living standard to 8e-6 |
| the technology frontier | five seeds, 120 years, 1,200 simulated years | know-how never above the frontier in a single year, on any route; a building king reached it in 94, 102 and 108 years on the seeds where a builder ruled; never reached without a king |
| the temperament hash | against values the reference printed | identical to the last bit: five unit() keys, one man's fourteen traits, and the inverse normal at seven probabilities including both tails |
| the firm layer | the reference's own thousand-year world tape, replayed | the index of 500 firms reproduced **cell for cell**: 500 rows, 15 columns, zero differences |

That last one is the strongest check in the project: the port and the reference, given the same recorded world, produce
the same five hundred firms, the same survival curve, the same biggest house, the same recorded acts.

Two things had to be built from scratch rather than translated, and both are worth knowing:

- Python's `blake2b(digest_size=8)` is not a truncated `blake2b-512`. The digest length sits inside the hash's parameter
  block, and the reference reads the digest as a big integer, which reverses the first word. A correct port needs both,
  and both are proved against the reference's own printed numbers.
- The reference's own thousand-year table was produced by a resumable run whose snapshot did not carry the ground's
  fertility or the two emergent stocks. Every resumed chunk therefore started on fresh ground, which is why an early
  version of our own long run was quietly comfortable at year 650 with a quarter of the kingdom in the middle band. The
  reader and writer were fixed, and the long-run test now checks that a save and a straight run are identical to the bit.

---

## 3. The long run of the kingdom (the world the model produces)

Two long runs exist, on different soil settings, and they behave differently enough that both are reported.

### 3a. The thousand-year run to year 714 (the reference's soil)

Seed 20261205, brakes on, emergence on, the line of rulers on, the frontier held.

| year | people | poor | middle | rich | median | soil | land | know-how |
|---|---|---|---|---|---|---|---|---|
| 450 | 77,803 | 14.7% | 51.1% | 32.7% | 3.54 | 0.99 | 30% | 8.40 |
| 500 | 107,375 | 15.8% | 65.1% | 15.9% | 3.07 | 0.92 | 40% | 9.07 |
| 550 | 148,908 | 16.1% | 55.7% | 24.7% | 2.93 | 0.72 | 56% | 9.43 |
| 600 | 185,597 | 18.0% | 62.4% | 4.0% | 2.23 | 0.42 | 72% | 10.44 |
| 650 | 231,362 | 92.7% | 0.1% | 0.0% | 0.39 | 0.05 | 76% | 12.00 |
| 700 | 368,490 | 96.0% | 0.4% | 0.0% | 0.30 | 0.05 | 74% | 11.97 |

The kingdom grows for six centuries, the land spreads and tires from about year 450, and between 600 and 650 it starves
into a hard equilibrium: nine in ten below a basket, the median man at four tenths of one, the soil at its floor and
know-how at the frontier, held there and not crossed. The reference reaches the same equilibrium about a century earlier
and at a higher level. The shape is the same; the magnitudes cannot be, because the two kingdoms part company at about
year 45 and this is a different history, not the same one computed differently.

### 3b. The thousand-year tape on the gentler soil (the world the firms read)

The same kingdom on the soil settings used for the firm work (depletion 0.03, recovery 0.005). This one was recorded in
full, year by year, in sittings, and it is the world the five hundred firms meet.

| year | people | know-how | food price | hungry share | town wage | engine's own firms | ruler |
|---|---|---|---|---|---|---|---|
| 50 | 97 | 1.30 | 0.711 | 5.3% | 0.283 | 1 | just |
| 100 | 481 | 1.74 | 0.694 | 6.6% | 0.240 | 0 | weak |
| 200 | 4,875 | 3.41 | 0.536 | 3.7% | 2.890 | 17 | just |
| 300 | 18,299 | 5.42 | 0.503 | 3.8% | 2.277 | 34 | greedy |
| 400 | 52,265 | 7.46 | 0.522 | 1.2% | 3.069 | 600 | greedy |
| 500 | 151,853 | 8.86 | 0.820 | 3.3% | 4.727 | 358 | weak |
| 575 | 458,291 | 9.32 | 9.000 | 5.4% | 3.198 | 2,340 | warlike |
| 600 | 473,586 | 10.22 | 9.000 | 2.3% | 3.539 | 24,359 | builder |
| 700 | 478,534 | 11.97 | 9.000 | 1.8% | 4.448 | 5,650 | weak |
| 800 | 481,327 | 12.00 | 9.000 | 0.5% | 5.280 | 8,604 | builder |
| 900 | 419,012 | 11.98 | 9.000 | 2.1% | 3.620 | 23,767 | greedy |
| 1,000 | 337,773 | 11.97 | 9.000 | 1.3% | 4.701 | 12,937 | greedy |

Three things in this table are worth an outside look and are not explained by the model's authors:

1. **Food price pins at exactly 9.000 from about year 550 to the end** while the population stops starving (1-2% hungry).
   Either a price cap is binding or the market clears at that number by construction; the shape of the curve before 550
   (0.5 to 0.8) does not suggest a natural ceiling at 9.
2. **The engine's own firm count explodes** from hundreds to 24,359 at year 600, while the tracked overlay is capped at
   500. The overlay's "share of the kingdom's capital" ceiling is therefore computed against a world with tens of
   thousands of firms, and the tracked five hundred are a thin slice of it.
3. **Population peaks at 508,372 in year 752 and falls to 337,773 by year 1,000**, a third of the kingdom lost, while
   know-how sits at its frontier and hunger is low. Nothing in the model was designed to produce a late decline.

### 3c. The corrected world, year by year (an extract, so this brief stands alone)

The same kingdom with the price of food allowed to answer the shortage instead of stopping at 9.0. Seed 20261205, brakes on,
culture and schooling emerging, kings on, soil depletion 0.03 and recovery 0.005 - the same world as 3b with the price rule
of the firms document's section 9 in place of the stop. It agrees with the stopped world exactly to year 520 and then falls.
The full recording is a thousand years; this is every twenty-fifth year, plus the years the fall happens in.

| year | people | food price | hungry share | know-how | town wage | the engine's own firms | ruler |
|---|---|---|---|---|---|---|---|
| 1 | 5 | 0.897 | 75.0% | 1.00 | 0.900 | 0 | Horemheb |
| 10 | 30 | 0.935 | 15.4% | 1.03 | 0.301 | 0 | Horemheb |
| 25 | 59 | 0.911 | 5.3% | 1.11 | 0.303 | 0 | Iufaa |
| 50 | 97 | 0.711 | 5.3% | 1.30 | 0.283 | 1 | Rahotep |
| 75 | 241 | 0.649 | 11.8% | 1.54 | 0.240 | 4 | Intef |
| 100 | 481 | 0.694 | 6.6% | 1.74 | 0.240 | 0 | Ptahshepses |
| 125 | 1,151 | 0.658 | 10.3% | 1.98 | 0.242 | 4 | Rahotep |
| 150 | 2,422 | 0.583 | 3.6% | 2.36 | 1.578 | 12 | Mentuhotep |
| 175 | 2,922 | 0.632 | 2.4% | 2.89 | 0.224 | 10 | Bakenrenef |
| 200 | 4,875 | 0.536 | 3.7% | 3.41 | 2.890 | 17 | Nakhtmin |
| 225 | 5,694 | 0.509 | 3.4% | 4.02 | 0.711 | 29 | Khaemwaset |
| 250 | 8,310 | 0.529 | 2.4% | 4.56 | 1.068 | 36 | Rahotep |
| 275 | 12,084 | 0.527 | 1.1% | 5.00 | 2.404 | 61 | Senusret |
| 300 | 18,299 | 0.503 | 3.8% | 5.42 | 2.277 | 34 | Ptahshepses |
| 325 | 24,009 | 0.515 | 3.5% | 5.82 | 0.459 | 76 | Nakhtmin |
| 350 | 32,341 | 0.489 | 2.9% | 6.29 | 1.201 | 590 | Bakenrenef |
| 375 | 43,542 | 0.494 | 3.7% | 6.90 | 2.581 | 251 | Nebiryraw |
| 400 | 52,265 | 0.522 | 1.2% | 7.46 | 3.069 | 600 | Rahotep |
| 425 | 66,919 | 0.535 | 2.2% | 7.87 | 1.381 | 275 | Ptahshepses |
| 450 | 86,438 | 0.582 | 2.5% | 8.22 | 0.924 | 416 | Neferhotep |
| 475 | 113,648 | 0.655 | 1.2% | 8.56 | 2.025 | 643 | Bakenrenef |
| 500 | 151,853 | 0.820 | 3.3% | 8.86 | 4.727 | 358 | Ptahshepses |
| 520 | 205,931 | 9.515 | 2.0% | 9.01 | 2.410 | 1,379 | Intef |
| 525 | 218,375 | 75.958 | 9.5% | 9.04 | 10.494 | 321 | Intef |
| 531 | 180,604 | 768.888 | 9.7% | 9.08 | 105.577 | 193 | Intef |
| 550 | 671 | 342498.335 | 87.1% | 10.03 | 6.000 | 19 | Intef |
| 575 | 135 | 0.505 | 7.0% | 11.41 | 6.000 | 25 | Intef |
| 600 | 127 | 0.603 | 2.4% | 11.76 | 1.011 | 3 | Intef |
| 625 | 210 | 0.610 | 0.0% | 11.81 | 1.748 | 8 | Rahotep |
| 650 | 440 | 0.689 | 5.8% | 11.84 | 0.338 | 3 | Nakhtmin |
| 675 | 1,018 | 0.631 | 1.8% | 11.87 | 4.039 | 13 | Nakhtmin |
| 700 | 2,230 | 0.564 | 6.1% | 11.88 | 0.626 | 10 | Sobekhotep |
| 725 | 3,942 | 0.502 | 0.3% | 11.90 | 2.240 | 26 | Nakhtmin |
| 750 | 5,127 | 0.485 | 2.9% | 11.91 | 1.982 | 12 | Nakhtmin |
| 775 | 6,341 | 0.450 | 1.6% | 11.92 | 1.386 | 109 | Siptah |
| 800 | 8,037 | 0.431 | 3.7% | 11.94 | 2.995 | 88 | Rahotep |
| 825 | 10,221 | 0.420 | 2.3% | 12.00 | 2.903 | 214 | Rahotep |
| 850 | 12,240 | 0.445 | 1.5% | 12.00 | 3.801 | 158 | Iufaa |
| 875 | 14,963 | 0.477 | 2.1% | 11.98 | 2.185 | 124 | Iufaa |
| 900 | 20,434 | 0.468 | 2.9% | 11.98 | 1.613 | 112 | Nebiryraw |
| 925 | 27,466 | 0.464 | 5.2% | 11.97 | 4.371 | 152 | Bakenrenef |
| 950 | 34,016 | 0.463 | 2.4% | 11.97 | 6.000 | 829 | Intef |
| 975 | 41,252 | 0.475 | 2.0% | 11.97 | 5.565 | 1,594 | Intef |
| 1000 | 48,488 | 0.482 | 3.8% | 11.97 | 4.824 | 432 | Sobekhotep |

What the table shows, in order: a kingdom that grows to a quarter of a million people by year 520 with food at about two
thirds of a basket, then a price that runs from 9.5 to hundreds between 520 and 531 while the people fall, and a kingdom of
a few hundred by 600 that ends at 48,488 in year 1000 with food cheap because almost nobody is left to want it. The
engine's own firm count collapses with the people.

The cause, measured and not inferred: the ground wears out. Fertility falls from 0.468 in year 480 to its floor of 0.050 by
522, the multiplier on every harvest from 0.684 to 0.224, and food grown from 66,143 to 30,576 while cropped land rises from
55,951 to 78,497 and the hands working it from 54,488 to 76,567. The ground holds its strength only while less than 14.3 per
cent of its 140,000 acres is cropped. Holding fertility constant makes the same world grow to 216,136 people by 580; resting
the ground made it worse. All three of those are measured, and the labels in section 0 say which is a diagnostic and which
is a rejected explanation.

---

## 4. The five hundred firms

### 4a. On the reference's world (the exactness check)

| | reference | this model |
|---|---|---|
| firms founded, last founding year | 500, 591 | 500, 591 |
| survival at 1, 5, 10, 25, 50, 100 years | 96.4, 72.6, 53.0, 10.6, 1.8, 0.0% | identical |
| successions, of which to a son | 229, 77 | identical |
| years the capital ceiling bound | 248 | identical |
| workshops / trading houses / service houses | 100 / 385 / 15 | identical |
| founders from nothing / from family money | 215 / 285 | identical |
| outcomes: lost / grew / surpassed itself | 260 / 165 / 75 | identical |
| biggest house | F352, peak capital 17,213 | identical |
| its best leader | Intef 1fb, 4.97 points a year above his trade | identical |
| recorded acts | 10,105 | identical |
| firm-years measured | 6,604 | identical |
| share of the spread: firm / leader beyond it | 37.8% / 9.8% | identical |

### 4b. On our own world (the thousand-year tape of section 3b)

| | our world, 1,000 years |
|---|---|
| firms founded, last founding year | 500, year 615 |
| survival at 1, 5, 10, 25, 50, 100 years | 98.0, 75.4, 50.4, 11.4, 2.4, 0.0% |
| successions, of which to a son | 242, 70 |
| years the capital ceiling bound | 275 |
| alive at the end | 0 |
| founders from nothing | 195 |
| firm-years measured | 6,822 |
| share of the spread: firm / leader beyond it | 31.1% / 9.6% |

Same shape, different levels, as expected from a different world.

### 4c. The properties the firm layer is checked against (23 checks, all green)

- The same man in the same seat meets the same history, trait for trait; two opposite men in that seat part (sixteen
  recorded decisions against fifteen).
- Eleven of thirteen traits move something in that seat over 120 years. The two that do not - trust and locus of control
  - are named rather than hidden.
- No firm's know-how ever passes the kingdom's frontier, in 6,604 firm-years.
- Every firm's books close to a part in ten billion; every firm's file runs from founding to closing or to the end.
- Every recorded act names who decided, why, and what was decided.
- The run is deterministic, and a placebo with every leader the average man is run beside the real one.

### 4d. The traits (17 checks, all green)

The hash and the temperament match the reference to the bit. The same key forms the same man. Origin moves traits: over
two hundred people each, the schooled town-born average 0.84 of openness against 0.09 for the unschooled of the land. A
son carries about half his father's greed. Temperament is standard normal (mean 0.02, spread 1.02 over four thousand
people). Power does not rewire a man: no code path changes a trait because of a seat. Maturation moves exactly the three
traits the research names, between 20 and 40, and nothing else.

---

## 5. Sweeping the numbers that were chosen by hand

Eight runs on the reference's world, moving one authored choice at a time. This is the measurement of how much of the
result rests on each choice, not a search for a good-looking setting.

| variant | firms | last founded | alive at the end | survival at 10 y | at 25 y | years at the capital ceiling | from nothing | successions | firm share of the spread | leader beyond it |
|---|---|---|---|---|---|---|---|---|---|---|
| base, every number as registered | 500 | 591 | 0 | 53.0% | 10.6% | 248 | 215 | 229 | 37.8% | 9.8% |
| trait pull 0.15 (weak character) | 500 | 590 | 0 | 50.4% | 10.0% | 228 | 225 | 224 | - | - |
| trait pull 0.70 (strong character) | 500 | 595 | 0 | 53.2% | 9.6% | 217 | 217 | 222 | - | - |
| founders endowed at a quarter | 500 | 589 | 0 | 50.8% | 7.2% | 170 | 172 | 200 | - | - |
| no world market | 500 | 591 | 0 | 48.2% | 7.0% | 172 | 215 | 193 | - | - |
| labour choice on | 500 | 591 | 39 | 92.6% | 84.8% | 970 | 215 | 5,017 | - | - |
| placebo: every leader the average man | 500 | 582 | 0 | 40.4% | 0.6% | 59 | 443 | 161 | 10.3% | 3.6% |
| cohort capped at 250 firms | 250 | 341 | 0 | 55.6% | 13.6% | 220 | 84 | 114 | - | - |

What it says:

- **The character numbers are not doing the work.** Moving the trait pull from 0.15 to 0.70 changes survival at ten
  years by less than three points and the ceiling years by a tenth. Anyone claiming traits explain this world would be
  overclaiming. They tilt decisions; the world decides.
- **The placebo is the honest baseline.** With every leader the average man, survival at ten years falls from 53.0% to
  40.4% and at twenty-five from 10.6% to 0.6%, and the spread shifts from 37.8%/9.8% to 10.3%/3.6%. So the men matter -
  roughly a quarter of the spread is the man rather than the house - and a real leader earns most of it by keeping the
  house alive.
- **Founders' endowments and the foreign market are load-bearing.** Cutting either costs about a third of the firms that
  would have reached twenty-five years. These are the two authored numbers with the most leverage.
- **Labour choice is not a knob, it is a different world.** With it on, firms stop closing (92.6% alive at ten years),
  the capital ceiling binds in 970 of 1,000 years, and there are 5,017 successions against 229. The closing rule and the
  hiring rule interact so strongly they cannot be swept independently. It is off by default for that reason.

---

## 6. What is measured, what is researched, what was chosen by hand

Fifty-three numbers in the firm layer are registered with their source, and the registry prints at the end of every
summary the layer writes. Four kinds: **engine** (read from the kingdom at run time), **research** (a figure taken from
distilled research, not source-checked by us), **derived** (arithmetic on one), **authored** (chosen by hand, with the
test that would settle it).

The largest authored choices: the trait pull (0.35 score units per standard deviation), the founding threshold, the cap
of 500 firms with at most one founding a year, the foreign demand index (persistence 0.90, spread 0.10, export premium
1.15), the cost and horizon of taking up a better method, the patron's price and gain, the chances of being caught hiding
tax under each kind of king, and the thresholds that sort a firm's story into lost, stayed, grew and surpassed itself.

The research figures are used as checks, not as inputs: survival against US establishment figures (the model's firms
outlive the research's at one, five and ten years and die faster from twenty-five), the 62% family-transfer figure (an
outcome here, not an input), and the CEO-effect variance range (8.7% to 17.7%, with one contested 38.5%). Nothing was
moved toward any of them.

---

## 7. Open questions worth an outside analysis

1. **Why the traits move so little.** A pull of 0.35 per standard deviation produces under three points of survival
   difference between a weak-character world and a strong-character world. Is the pull too small, is the decision
   threshold too coarse, or is the world's variance simply so large that character cannot show? The placebo says the men
   do matter (a quarter of the spread), which is in tension with the sweep's flatness.
2. **The labour-choice instability.** One rule change turns a world with 2.4% survival at fifty years into one with 84.8%
   at twenty-five. That is a sign the closing rule (insolvency, plus a losing-year tolerance) and the hiring rule are
   coupled in a way that neither was designed for.
3. **The capital ceiling binding in 248 to 275 of 1,000 years.** The tracked firms may hold at most half the kingdom's
   firm capital. Is half the right share, and is the ceiling doing the work that competition should do?
4. **The engine's own firm count.** On our own world the engine produces 24,359 firms at year 600 while the overlay tracks
   500. Is the overlay a sample, an elite, or a fiction? The capital-share ceiling is computed against the whole world.
5. **Food price pinned at 9.000** from year 550 while hunger stays at 1-2%. Cap or equilibrium?
6. **The late population decline** (peak 508,372 at year 752, down to 337,773 at year 1,000) with know-how at its
   frontier and hunger low.
7. **The missing pieces**: no named towns (one urban flag), no world market in the engine (the foreign demand index is
   authored in the firm layer), no parentage for the men the engine makes (so a founder's family trade is unknown), and
   no correlated drought between regions.

---

## 8. Performance facts that decide how the model can be made faster

These are the numbers that matter for making the model faster and easier, and they are the reason the thousand-year
recording had to be done in sittings.

- The cost of a simulated year rises with the kingdom: about 0.7 seconds at 175,000 people, 2.2 at 350,000, 4.4 at
  460,000, and about 6.5 at 500,000. A thousand years from year 575 took roughly twenty sittings of about a hundred
  seconds each.
- A snapshot of the kingdom at 460,000 people is about 74 MB of JSON, and writing one takes a noticeable part of a
  second. Snapshots every five years are cheap enough; every year would not be.
- The firm layer is cheap beside the kingdom: five hundred firms over a thousand years, with all reporting, runs in
  about 18 seconds. The kingdom is the cost, not the firms.
- The whole economy is deterministic and seeded. Every run in this document can be reproduced from its seed and its
  settings, and the same seed gives the same world to the bit.

The obvious directions for a stronger, faster, easier model, stated as questions rather than decisions: a compact
columnar state instead of JSON snapshots; simulating households in aggregate between events instead of every person
every year; moving the per-year cost off the critical path (the world is an overlay's input, so it can be recorded once
and replayed); and expressing the firm layer's decisions as a small scoring function that can be audited per decision, as
it already is, rather than as branching code.

---

## 9. What this is not

- It is not evidence that a real economy behaves this way. The world it simulates is a model's world, and its mechanisms
  are mechanisms, not measured history.
- The trajectories are our kingdom's, not the reference's, and the two part company at about year 45. What is checked
  exactly is the mechanism; what is not is the history.
- The traits are formed from the world and from a father, and the checks show that they move decisions. They do not show
  that this is how a man's character really forms.
