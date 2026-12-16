# The economy layer in the pre-industrial band, and a correction to what I said about the old numbers

## The correction, first

I said earlier tonight that every number measured before the demographic setting was taken in a world that was quietly
dying. That is true of the **town model** - nine or ten births and eighteen deaths per thousand - and it is **not true of the
economy layer**. Measured here on twelve seeds over sixty years, the economy layer as it ships runs **45.6 births and 20.7
deaths per thousand**, a world growing at about two and a half per cent a year. It is above the band on births and below it
on deaths, which is the opposite fault from the town's.

So the economy layer's poverty, relief and politics figures - the 28.2 and 42.9 per cent median poverty, the asset-tested
and record-tested rules - do **not** inherit the dying-world defect. What they inherit is a world that grows too easily. I
have corrected the earlier note; the town's figures stand re-taken, the economy layer's are marked as measured in a world
outside the band rather than as stale.

## Putting it in the band

The economy layer has its own three numbers for the same two facts. `PRE_INDUSTRIAL_ECONOMY` in
`economy/EconomyDemography.ts` is the set that puts it in the band, measured rather than chosen:

| | base_mortality | infant_mortality | fertility_base | births/1000 | deaths/1000 | population at year 60 |
|---|---|---|---|---|---|---|
| as it ships | 0.014 | 0.15 | 0.45 | 45.6 | 20.7 | 231 |
| in the band | 0.0215 | 0.23 | 0.38 | 38.6 | 32.3 | 91 |

Twelve seeds, sixty years, kings off and emergence off so nothing else moves. **Both rates are now inside the band, and the
kingdom the layer carries is less than half the size it was.** Pre-industrial death rates do that; it is the same finding
the town gave from the other direction.

It is an override and never the default: the layer is a parity port of the Python reference, its numbers are the
reference's, and the parity fixtures are untouched. A run in the band says so by passing these three.

## Poverty in the band

| | poor at the end | mean over sixty years | median income ratio | treasury |
|---|---|---|---|---|
| as it ships | 13.9% | 16.2% | 1.96 | 22 gold |
| in the band | 13.3% | 19.7% | 2.02 | 11 gold |

The end-year reading barely moves; the average year gets about a fifth poorer (16.2 to 19.7 per cent). The end-year figure
is one year's snapshot and the mean is the honest one.

## Relief in the band, and the rule that was decided

The crown's own relief rule (`relief_enabled`, `relief_per_poor_ae`, `relief_treasury_share`), the same seeds and years,
switched on and off:

| | poor at the end | mean over sixty years | population at year 60 | treasury |
|---|---|---|---|---|
| relief off | 23.5% | 30.2% | 81 | 195 gold |
| relief on | 13.3% | 19.7% | 91 | 11 gold |

- **It works on ten of twelve seeds and fails on two.** Better on 10, worse on 2, seed by seed on the share poor.
- **It does not move the number of people.** The median kingdom is 91 people with relief and 81 without; paired, it is
  lower on seven seeds and higher on five. That is no systematic effect either way, which is what was decided: relief
  lowers deaths and raises what a household can do, and never touches headcount. **The defect that started this line of
  work is not present in the band.**
- **It spends the whole purse.** The treasury holds 195 gold with relief off and 11 with it on. The rule is not
  self-financing at these rates; it is the crown's savings, given away every year.

## Politics: nothing to re-measure, and why

The politics layer - legitimacy, elite loyalty, the currents, the four channels - is still designed and not wired: no run
yet has a crown whose standing changes what a household decides. The demographic setting does not change that, and there is
therefore no politics number to re-take. The one politics-relevant quantity the rates do move is the age structure, and that
is measured in `NOOR-BRAIN-REMEASURED-2026-12-16.md`: the share of the living aged sixty-five and over falls from a quarter
to six per cent, and dependents per worker sits at 0.72 to 0.76.

## The numbers to carry forward

1. The economy layer ships outside the band and grows at two and a half per cent a year. In the band it holds **91 people
   after sixty years** instead of 231, runs **38.6 births and 32.3 deaths** per thousand, and is **19.7 per cent poor in the
   average year**.
2. The crown's relief **works on ten of twelve seeds, does not move the number of people, and spends the whole treasury**.
3. Politics has no numbers yet because it is not wired, not because they were invalidated.
