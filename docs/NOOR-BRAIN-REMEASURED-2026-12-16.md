# Re-measured under the new rates: poverty, relief, growth, and the age structure

Every poverty and relief figure in the model's notes was taken in a town running nine or ten births and eighteen deaths per
thousand people a year - a town quietly dying. Those figures are not comparable with a town that grows, so they have been
re-taken. The counter is `tests/noor-brain-poverty-remeasure.ts`; it prints the whole table and can be run again.

**The two settings.** The town as it was: the module's own fertility baseline and `mortalityScale 1`. PRE_INDUSTRIAL, as
declared in `economy/EconomyDemography.ts`: `fertilityBaseline 3`, `mortalityScale 3.5`. Eighty years, hardship on, memory
on, kin aid on, the fertility growth rule on. Twelve seeds at two hundred people and six at five hundred.

**What "poor" means, exactly.** A household with a living head is poor when the head's twelve months of trade livelihood is
less than twelve months of the household's own keep (`monthlyCost`: a mouth's silver per mouth plus the roof). That is the
model's own rule for what a household cannot carry. People living in no household are counted separately, because their
poverty is not a household's.

## The table

| | 200 people, old | 200 people, PRE_INDUSTRIAL | 500 people, old | 500 people, PRE_INDUSTRIAL |
|---|---|---|---|---|
| end population | 83 | 222 | 263 | 653 |
| births per thousand | 9.6 | 33.8 | 10.8 | 35.8 |
| deaths per thousand | 18.3 | 32.4 | 17.7 | 32.2 |
| houses with a living head | 14 | 22 | 42 | 61 |
| persons living in them | 61 | 132 | 194 | 384 |
| alive in no household | 63 | 183 | 175 | 537 |
| poor houses | 26.1% | 59.1% | 26.8% | 59.0% |
| **persons living on too little** | **32.3%** | **65.9%** | **35.8%** | **65.2%** |
| the yearly gap, silver | 528 | 2,856 | 1,872 | 9,048 |
| household-years with the purse under zero | 17 | 398 | 98 | 1,289 |
| kin aid given (silver lines) | 17 | 383 | 98 | 1,285 |
| ruined after aid | 0 | 26 | 0 | 63 |
| dependents per worker | 0.78 | 0.72 | 0.62 | 0.76 |
| share of the living aged 65 and over | 27.5% | 5.8% | 22.1% | 5.7% |

Medians over the seeds; the spread is wide and is printed in full by the test. Persons living on too little ranged 40.6 to
74.2 per cent at two hundred people and 50.6 to 71.1 at five hundred.

## What changed, and it is not a small change

1. **Poverty roughly doubles.** Thirty-two to thirty-six per cent of people living in households were on too little in the
   dying town. In the growing town it is fifty-nine to sixty-six per cent. The gap a year rises fivefold at two hundred
   people and nearly fivefold at five hundred.
2. **The reason is the one the crowding work found.** The same six villages now hold three times the men in the same trades,
   the crowding term cuts pay, and a household's keep did not move. More people in the same ground is poorer people, not
   richer ones.
3. **The relief the model has stops covering.** Kin aid is the only relief wired into the town: a kin household with spare
   above two years' keep gives half of it. In the dying town it reached every household that went under - seventeen
   household-years under zero, seventeen aided, none ruined. In the growing town it reaches most and not all: three hundred
   and ninety-eight household-years under zero, three hundred and eighty-three aided, twenty-six ruined at two hundred
   people; one thousand two hundred and eighty-nine under zero, one thousand two hundred and eighty-five aided, sixty-three
   ruined at five hundred. **The aid rule was never wrong; it was measured in a world with too few people to exhaust it.**
4. **The formation defect is not a demographic one.** Half the living are in no household under both settings - 63 of 124
   before, 183 of 355 after at two hundred people; 175 of 438 before, 537 of 1,190 after at five hundred. Changing the rates
   changes how many people there are and leaves the same share outside any household. That defect belongs to the marriage
   funnel and the income line, not to the rates.
5. **The age structure the politics layer projects moves a lot.** The old town carried a quarter of its people at sixty-five
   and over, which no pre-industrial society does; the new one carries six per cent. Dependents per worker sits at 0.72 to
   0.76, in the band a pre-industrial society sits in. Any projection the politics layer makes from the age histogram has to
   be taken again on the new pyramid.

## What has NOT been re-taken, and why

The crown's relief rules - asset-tested and record-tested, the 28.2 and 42.9 per cent median poverty figures - and the
politics layer's own numbers were measured in the **economy layer**, not in this town. The economy layer's demography is its
own configuration (`base_mortality 0.014`, `infant_mortality 0.15`, `marriage_rate`), and it does not yet read
`PRE_INDUSTRIAL`. Until the setting is wired there, its poverty, relief and politics figures sit on the old demography and
are not comparable with anything in the table above. **They are therefore not quoted here.** Wiring the setting into
`EconomyConfig` is the next piece of work, and it is the reason the earlier relief and politics figures are marked stale
rather than replaced.

The politics layer is in any case designed and not wired: legitimacy, elite loyalty, the currents and the four channels
exist as code, and no run yet has a crown whose standing changes what a household decides. The demographic setting does not
change that, and the one politics-relevant quantity it does change is the age structure above.

## The number to carry forward

**Under the rates a pre-industrial society actually has, two thirds of the people living in households in this model are on
too little, and the kin aid the model owns no longer reaches all of them.** That is the state of the model on 16 December
2026, and it is the number every later claim about poverty, relief or growth has to be measured against.
