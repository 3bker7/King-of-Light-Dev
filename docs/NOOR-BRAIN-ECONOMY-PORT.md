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
