# The world pushes back, two things appear on their own, and the claims get checked

Status: ported from the reference's release v5 and checked against its own runs. Everything below is new files, except
that the brakes and the two emergent stocks had to reach the yearly engine and the year's row, which are files this port
already owned. Nothing in the game's existing files was touched.

Four things are in the repo now that were only in the Python reference before:

1. **The world's brakes** - famine, crowding, tired land, and technology that stops paying. Behind one switch, off by
   default, so the validated run is exactly what it was.
2. **Emergence** - a market culture and a habit of schooling appearing on their own, out of the state of the world, with
   every floor behind them marked as a hand-set number.
3. **The long-run driver** - a kingdom run for centuries, sampled, and stopped when the population passes a ceiling the
   model cannot honestly describe.
4. **The claim check** - nineteen claims about what the rules do, each run twice on two seeds, with a verdict.

All four can be run from this repo without Python.

## 1. The switch, and the proof that it is off

`limits_enabled: false` and `population_ceiling: 0` are the reference's own defaults. With them the engine does what it
did before any of this existed, and that is not an assertion, it is a stored run: the engine as it stood at commit
`72a59e5` wrote 120 years of seed 20261205 into `tests/fixtures/kingdom-economy-before-brakes.json`, and
`tests/noor-brain-economy-brakes-test.ts` runs the same 120 years now and compares every column of every year. It passes:
the runs are identical. The only difference in the year's row is two new columns for the emergent stocks, which read zero
when emergence is off.

That is the whole reason the brakes are a switch and not a change of behaviour: the validated run is what everything
else in this port has been checked against, and a brake that quietly moved it would invalidate the checks.

## 2. What the brakes do, and how they were checked

Each is one factor in a place the engine already had:

- **Tired land**: the ground carries a fertility that falls with continuous cropping and recovers when it rests, and
  output is multiplied by its square root. It never goes below 0.05.
- **Famine**: a household that cannot buy a basket loses people. See section 3, because this one changed twice.
- **Crowding**: extra deaths per person per hectare, and epidemics bite harder in a crowded kingdom.
- **A technology frontier**: know-how growth is scaled by how far it still is from what this world can do (12.0), so
  growth slows and stops instead of compounding for ever.

Checked against the reference's own run (seed 7, brakes on, 120 years):

| what | result |
|---|---|
| people, births, deaths, hungry households | identical to the man for the first 71 years |
| fertility of the ground | identical in every year of the run |
| know-how, food price, living standard | the reference's to within 1e-8 until year 62 |

**And then they part.** At year 72 the reference has 280 people and this port has 284: one birth lands differently
(14 against 15) because a household's income ratio differs in its last bits - the drift this port has carried from the
first day, `Math.exp` and `Math.pow` against numpy's. The kingdom is then a different kingdom, and comparing numbers
after that would be comparing two runs rather than two implementations. The famine makes this bite earlier than it did
without the brakes, because a starving kingdom sits much closer to a knife edge: one household's shortfall either side
of one draw decides whether somebody dies.

So the brakes are checked where they act, not only through their consequences:

| run | result |
|---|---|
| starvation at 0 (off), 0.55 (the reference's), 0.9 (harsh), seed 7, 70 years | the same births, deaths and people **every year**, all three |
| starvation on against starvation off | 258 people against 363 after seventy years: hunger that can kill does kill |

The three-strength check is the one that matters. It exercises the draw itself, at three different rates, and the two
implementations agree on every death and every birth for seventy years.

## 3. The famine changed twice, and this port followed it

This is worth writing down because the port did not do it in one step, and because the reason the rule looks the way it
does is a failure that the reference's author found and wrote down.

**First rule (releases v3 and v4).** Hunger multiplied the death rate by a factor rising with the share of hungry
households. The reference's author ran it with the brakes on and found that it does not work: the kingdom collapsed into
hunger - soil at 0.05, food at its ceiling, nine in ten people below a basket by year 400 - and the population kept
growing anyway, 237,000 at year 400 to 438,000 at year 500. The reason is the shape of the rule: the multiplier lands on
a death rate that is already clipped at 0.9, so once everybody is hungry it has nowhere left to go. A famine that leaves
the population rising is not a famine.

**Second rule (release v5).** Each household's shortfall from a basket is stored, and a separate starvation draw kills
with the **square** of that shortfall, weighted three times for the under-fives and two and a half for the over-sixties,
outside the clipped death rate. The authored number is `famine_kill` (0.55); `famine_mortality` is still in the config
because the reference keeps it, and nothing reads it any more.

This port carries the second rule. It sits in one function, `starvationRate`, so that if the rule changes again the
change is one function and not a search: the function's comment says what the old rule was, why it failed, and that the
only number in it is authored.

## 4. Emergence: two stocks that appear on their own

Nothing fires on a calendar year. Each is a stock that grows when the world makes it possible and shrinks when it does
not:

- **Market norms** need strangers: they grow with the share of people living in towns and with how much trading is
  going on, and they fade without contact.
- **Schooling** needs a town big enough to keep a teacher, a household income high enough to spare a child, and a crown
  with something to spend.

Both are written into the seams the engine already had (culture's thrift, trust, regard for trade and value of learning;
education's cost, threshold, gain and who pays), so nothing new reaches the kingdom except through seams that were
already there and already checked.

**Every number behind them is authored.** The population floors (150, 300), the town floors (5%, 6%), the contact rate,
the decay, the growth rates, the cost and threshold bands, the crown's share: all hand-set in the reference, none found
by measurement. They are marked authored in the code at the numbers themselves, again at the top of the file, and here.
If they are ever replaced by something measured, that replacement is a finding and the marks go with them.

Checked against the reference (seed 20261205, emergence on, 120 years):

| what | result |
|---|---|
| the two stocks, year for year | **identical** (difference 0, not small - zero) |
| the same people, the same workshops | identical every year |
| share of adults who ever went to school, town share | identical |
| living standard | the reference's to 8e-6 |
| the year culture appeared | 51, the reference's 51 |
| the year schooling appeared | 73, the reference's 73 |

Each appearance also carries the state of the world for the five years before it and on the day: 153 people and 13.7% in
towns on the day culture appeared, against a floor of 150 people and 5%. The floor is met, not passed by chance, and the
evidence travels with the claim.

## 5. The long run

`runLong` runs a kingdom year by year, samples it every so many years, and stops when the population passes a ceiling it
cannot carry. It takes the brakes as an option (the reference's driver does not, so its write-up was produced with the
switch on by hand), and every sample interval, rounding and stop rule is the reference's.

Two hundred years with kings and emergence, seed 20261205: identical to the reference's samples for 100 years, then one
household's move lands differently and the kingdoms part (1,675 people against 1,771 at year 125). The line of rulers is
the same either way: eleven reigns, the same kinds and the same heirs in the same order.

**The braked long run does not reproduce the reference's write-up, and this is the honest headline of this document.** The
reference reports a kingdom that grows, tires its land, starves, and settles at about 485,000 people on 78% of the land
around year 550, with 98.5% of the kingdom poor and food at its ceiling. This port, run for 600 years on the same seed
with the same switches, does something else:

| year | people | poor | middle | rich | median | land | soil | food | births | deaths |
|---|---|---|---|---|---|---|---|---|---|---|
| 300 | 18,299 | 14.5% | 62.0% | 21.4% | 3.30 | 7% | 1.00 | 0.50 | 811 | 477 |
| 400 | 48,712 | 14.7% | 48.8% | 34.9% | 3.53 | 21% | 1.00 | 0.50 | 2,159 | 1,867 |
| 500 | 107,375 | 15.8% | 65.1% | 15.9% | 3.07 | 40% | 0.92 | 0.52 | 4,825 | 3,989 |
| 600 | 185,597 | 18.0% | 62.4% | 4.0% | 2.23 | 72% | 0.42 | 0.66 | 8,691 | 9,871 |

The same mechanism is at work - land spreads, the ground tires, deaths climb and at year 600 they pass the births - but
the trajectory is different: this kingdom turns at about 186,000 people with soil at 0.42, where the reference turns at
about 485,000 with soil at 0.05, and it never goes through the reference's collapse into mass poverty. The two runs part
company long before either ceiling (they are already different kingdoms by year 50 when brakes, kings and emergence are
all on), so neither is a check on the other at this distance. What can be said is that both find a ceiling the world
imposes rather than a number anyone chose, and that this port's ceiling comes later and gentler.

Do not read either run's later years as a prediction. The reference's own note says the same thing about its own.

## 6. The claim check

Nineteen claims, each run twice (the rule set low and high) on two seeds over 150 years, with the reference's verdict
rule: confirmed only if the effect has the expected sign on both seeds and is at least 5%.

**Sixteen of the nineteen verdicts are the same as the reference's.** The three that differ are claims 1 (a thriftier
culture leaves the kingdom richer), 4 (a culture that values learning schools more children) and 7 (a law that protects
the poor keeps more of them out of want); all three were claims the reference itself could not settle - its own two seeds
disagreed in sign, or moved less than the 5% the harness demands. Claim 7 is the one that hurts: the reference called it
confirmed on -2.7% and -39.3%, which is a claim decided by one seed's noise, and here the first seed comes out +10.1%.

On the nine claims the reference did settle - both seeds moving the same way, each by at least 5% - the verdict is
identical and the size of the effect is within 0.08.

Both runs, side by side, at the two seeds:

| claim | reference | here |
|---|---|---|
| 2 strangers trusted, workshops per head | -0.63, -0.47 | -0.76, -0.49 |
| 3 a trade held in low regard | -1.00, -1.00 | -1.00, -1.00 |
| 9 weak tenure makes the kingdom poorer | -0.39, -0.23 | -0.27, -0.21 |
| 11 the right to hold ground | -0.90, -0.85 | -0.90, -0.88 |
| 15 letting girls learn | +0.94, +0.79 | +0.82, +0.94 |
| 16 more learned in a school year | +0.22, +0.30 | +0.24, +0.26 |
| 18 schooled parents keep a family in its class | +6.91, -0.39 | -0.04, -0.43 |

Claim 18 is worth looking at: the reference's own two seeds are +691% and -39%. That is not a measurement of anything, and
neither implementation's answer should be quoted as one. It is left in, un-tuned, because removing an inconvenient claim
is how a claim check stops being one.

The ten claims the reference could not confirm - a heavier tax narrowing the spread, more relief meaning fewer poor,
favouritism concentrating wealth, the freedom to move filling the towns, a dear permit, the crown paying for schools,
inheritance, the cost of a school year - are still not confirmed here. Two of them move in the *opposite* direction to
what the rule's author expected, in both implementations. That is a finding about the model, not a port failure.

## 7. What this does not do

- **Live mode cannot starve anyone.** The owner's law is one death model and the game owns it, so in live mode the
  economy makes no death draw at all and the starvation draw is inside that same branch. The shortfall is still computed
  and stored every year, so the game can see who is starving and kill through its own death model. That is a wiring hook
  for the game, not a gap in the brakes: main-valid.
- **A braked kingdom and the reference's braked kingdom are not the same kingdom after about fifty years**, for the drift
  reason above. The mechanisms are checked exactly where they act; the long-run trajectories are not, and cannot be.
- **The claim check is a comparison, not a proof.** 150 years is long enough that the port's last-bit drift decides
  claims whose two seeds already disagree. The harness reports that rather than hiding it, but a claim settled by one
  seed at 3% should not be believed from either implementation.

## 8. Files

- `src/ai/noor-brain/economy/EconomyEmergence.ts` - the two stocks, the authored rules, the appearances.
- `src/ai/noor-brain/economy/EconomyLongRun.ts` - the long-run driver and its table.
- `src/ai/noor-brain/economy/EconomyConfirm.ts` - the nineteen claims, the metrics, the verdicts.
- `tests/noor-brain-economy-brakes-test.ts` - the switch off, the brakes against the reference, the famine at three
  strengths.
- `tests/noor-brain-economy-emergence-test.ts` - the two stocks against the reference, and that the floors are authored.
- `tests/noor-brain-economy-longrun-test.ts` - the driver against the reference's sampling.
- `tests/noor-brain-economy-confirm-test.ts` - the nineteen claims against the reference's verdicts.
- `tests/fixtures/kingdom-economy-before-brakes.json`, `kingdom-brakes-emergence.json`, `kingdom-longrun.json`,
  `kingdom-confirm.json` - all written by the reference itself, except the first, which was written by this port before
  the brakes existed.

The brakes themselves are not a file of their own: they are factors in the engine where the engine already computed
those quantities, behind one switch, and the config carries their six numbers with a note on each.

---

# Later: the reference's release v7

Status: ported and checked. Two things changed, and one of them is a rule of the world rather than a number.

## 1. The technology frontier is now held in one place

Before v7 the frontier slowed the growth of ideas and nothing else. A king's building programme wrote to technology
directly, outside that growth, so it could carry the kingdom past the frontier. In v7 the reference added one function
that holds the limit, called after every route the engine itself has to technology, and put the same cap in the king's
spending. This port has both, with the same words at each: a king may reach the frontier sooner, never pass it.

The proof, and it is three separate checks rather than one:

| what | result |
|---|---|
| five seeds, 120 years, frontier 1.05, with and without kings (1,200 simulated years) | know-how never above 1.05 in a single year, on any route |
| a king who builds against the same kingdom with no kings | reached in 94, 102 and 108 years on the seeds where a builder ruled; never reached at all without kings, on any of the five |
| the building programme on its own, one call | pushes know-how up, and at 1.049 with a frontier of 1.05 it stops at exactly 1.05; with the switch off it goes through |

The third one is the one to keep: it shows the limit is the switch's, not arithmetic that happens to work out. With
`limits_enabled` off, the same call takes know-how to 1.0532.

Without kings the run is the reference's to within 3e-9 over sixty years. With kings the two part at year 5, and the
reason is worth naming rather than smoothing: the crown spends only when its purse is above zero, and in the early
kingdom the purse sits at a few parts in 1e17 either side of zero (5.6e-17 at year 4, exactly zero at year 5, -3.5e-18 at
year 11). A last-bit difference decides whether the king builds that year, and one year of a builder's programme is half
a part in a thousand of know-how. That gate is the reference's own; the difference is the port's arithmetic landing on
the other side of a comparison with zero.

## 2. The famine, re-matched where it acts

The rule itself did not change from v5: the shortfall is stored, the starvation draw kills on its square, weighted three
times for the under-fives and two and a half for the over-sixties, outside the clipped death rate. What changed in v7 is
how a household that did not survive is settled: one pass over the people instead of a search per household, which is
what made a famine year the slowest thing in the model.

Re-checked after the change, at three starvation strengths over seventy years on seed 7: the same births, the same
deaths, the same people, every year, on all three. The brakes themselves are still the reference's to the man for the
first 71 years of a 120-year run, then the port's drift decides one birth.

**The switch off is unchanged, with one honest exception.** Every column of every year of the pre-brakes run is
reproduced - 5,152 of 5,160 cells, the eight that differ being the crown's purse and, in the last year, the workshop
capital its relief pays for. The cause is v7's one-pass settlement: the estates of a year's extinct households are now
summed once and multiplied by the crown's share, where they used to be added one household at a time. That is a rounding
of the last bits of the same arithmetic (worst relative gap 2.7e-16), and it is the reference's change, not a brake's.

## 3. The thousand-year run

The driver is in the repo and resumable. The reference's own snapshot carries the people, the firms and the generator but
**not** the line of rulers, the two emergent stocks or the soil, so a run resumed from one of its snapshots comes back
with a different king and a kingdom on fresh ground. This port's snapshot carries all of them, so a resumed run here is
the same run.

One command per chunk:

    npx tsx tests/noor-brain-economy-thousand-years.ts 300 none /tmp/state-300.json /tmp/table.jsonl
    npx tsx tests/noor-brain-economy-thousand-years.ts 550 /tmp/state-300.json /tmp/state-550.json /tmp/table.jsonl

**This run did not finish the thousand years.** It reached year 650 of 1000 inside the time available; the snapshots and
the samples are on disk and the run continues from year 650 with the second command above. What it shows so far, seed
20261205, brakes on, emergence and the line of rulers on:

| year | people | poor | middle | rich | median | soil | land | tech |
|---|---|---|---|---|---|---|---|---|
| 100 | 481 | 24.6% | 26.2% | 0.0% | 1.73 | 1.00 | 0% | 1.74 |
| 200 | 4,875 | 13.0% | 56.9% | 28.7% | 3.36 | 1.00 | 3% | 3.41 |
| 300 | 18,299 | 14.5% | 62.0% | 21.4% | 3.30 | 1.00 | 7% | 5.42 |
| 400 | 47,240 | 14.4% | 48.1% | 35.6% | 3.57 | 1.00 | 21% | 7.55 |
| 500 | 106,983 | 16.0% | 65.7% | 14.2% | 3.09 | 0.92 | 39% | 8.98 |
| 550 | 145,016 | 17.4% | 68.1% | 6.0% | 2.67 | 0.73 | 55% | 9.37 |
| 600 | 175,525 | 17.5% | 55.9% | 24.0% | 3.01 | 0.69 | 72% | 10.42 |
| 650 | 180,155 | 17.5% | 52.2% | 11.9% | 2.32 | 0.36 | 70% | 11.19 |

The shape is the reference's: growth for centuries, the land spreading and tiring from about year 450, and know-how
climbing toward the frontier without crossing it. The magnitudes are not the reference's, and by this distance they
could not be: the reference peaks at 512,288 people at year 750 with the soil at its floor and nine in ten below a
basket, and this run is still growing at year 650 with a quarter of the kingdom in the middle band. The two kingdoms
parted company at about year 45 (section 2 of the earlier part of this document), so this is a different kingdom's
history, not the same one computed differently. What is checked exactly is the mechanism; what is not is the trajectory.
