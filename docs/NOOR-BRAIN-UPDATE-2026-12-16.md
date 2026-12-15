# The Noor Brain, next version: the changes we will make, and why

Written by Instinct, 16 December 2026. It turns the outside review in
`docs/research/NOOR-BRAIN-COMPILED-OUTSIDE-2026-12-16.md` (ChatGPT's answer to the compiled file) into the changes we
are actually making in the model, with the reason for each one and the measurement that will say whether it worked.

## The rules this plan works under

1. Noor Brain files only. The game's own files are read and measured, never edited. Where a change has to land in a game
   file, it is written here as a patch request for Biro, with the file, the rule, and the before/after.
2. The direction of growth is decided (owner, 15 December): births per person plus migration, no conquest and no
   annexation, and a hundred thousand is a long horizon rather than a target to tune for.
3. New mechanisms go in new modules behind a switch that is off by default, so every run measured before today stays
   byte for byte the run it was.
4. Nothing in this file is measured yet. Each module lands with the test that measures it, and the number goes in the
   doc beside the module name, in the same style as the rest of the model's notes.

## What the review says is wrong

1. **Growth is additive and gated on a vacant paid seat.** The game adds `POPULATION_CHANGE_STEP` people a day when
   satisfaction is at least 60, housing capacity exceeds population, and employed adults are fewer than job seats
   (`src/game/people.ts`, constants 60 / 35 in `src/game/constants.ts`). Every construction we measured settled between
   about 14 and 55 people: the paid seat, not the food or the housing, was the ceiling.
2. **A child can be born into a household the kingdom cannot carry.** The model's own child rule
   (`mayHaveChildIn` in `Household.ts`: six months of keep in the purse, 1.3 times the household's living cost, at most
   three children) is a purse test, and the game's daily counter does not consult it at all. Two systems that should be
   one decision.
3. **Migration is decisions and reasons, not a population channel.** `Movement.ts` decides a move between villages with
   a cost and a failure memory; `EconomyNeighbours.ts` treats neighbours as toll-takers (raid, tribute). Nobody moves
   people between kingdoms, nothing conserves the regional total, and no destination reserves food or housing before it
   accepts a household.
4. **Housing and work are supplied by the player, so supply cannot follow people.** The firm layer founds, trades and
   closes firms but reads the kingdom rather than writing employment back into it.
5. **Class is a photograph of this year's income.** The parent link now exists, and `EconomyClassMobility.ts` can read
   it, but the economy does not use it to place anyone. The ordinary class is 0.3% of the population at a hundred
   thousand, so the current mobility reading cannot carry the claim that class is inherited and escaped.
6. **Relief is a floor, not a ladder.** Measured on sixty seeds it halves downward movement (52 against 117) and barely
   moves upward (174 against 220). The record-tested form is the effective one (4.2% median poverty against 11.3% asset
   tested and 13.8% none) and costs more (9,369 gold against 3,472), which is the foundation to build on.
7. **Politics is designed but not wired.** Legitimacy, elite loyalty, currents and the four channels exist; what is
   missing is a durable record of what a ruler did, and any path by which those variables change an economic decision.

## The changes, in the order they will be built

The order matters more than the list. Births and migration must not be switched on at scale before food, housing and
employment can answer them, or we replace one bottleneck with three crises.

### P0 - One population ledger (`economy/EconomyPopulationLedger.ts`)

**What:** every person entering or leaving a kingdom goes through one function that records the cause: birth, death,
immigration, emigration. The identity is the person's own id, carried across household and kingdom changes.

**Why:** the review's mandatory invariant - end population equals start plus births minus deaths plus immigration minus
emigration - is the only way to prove that migration moves people rather than creating them, and it is what makes the
class and relief measurements comparable across a century.

**Must not break:** the existing run with the switch off. The ledger reads and reports; it does not change the number.

**Measured by:** the invariant itself on every run, and a duplicate-or-lost-id scan after every household change.

### P1 - Births per person, with an authorisation (`economy/EconomyFertility.ts`, `economy/EconomyBirthAuthorisation.ts`)

**What:** births are computed once a year from eligible individuals, not added daily. Each eligible person gets a rate
`F0 x W x S x C x A` - wealth, subsistence security, household capacity, age eligibility - with every multiplier
bounded (the review proposes 0 to 1.2; that is a parameter to sweep, not a fact). A second stage authorises the birth
against food, housing, household finance, water and projected employment coverage, and records the refusal reason.

**Why:** this is the change the whole growth direction rests on. The two-stage split matters as much as the rate: a
fertility probability alone creates children a kingdom cannot carry, and a hard gate alone (the current paid-seat rule)
is what stopped every run at fifty people. The refusal reason is what lets us tell "the households are too poor" apart
from "the kingdom has no room".

**On the future-employment check:** the review wants the future workforce projected when a child is born. We do it from
the age histogram the politics layer already builds (`ageHistogram` in `EconomyPolitics.ts`), projected fifteen years,
not from a fitted forecast - the model's own runs diverge after about ninety years, so a longer projection would be
precision we cannot back.

**Determinism:** each person's fertility event is keyed on kingdom, person id, year and event type, so a kingdom cannot
receive a synchronised wave of children and the same seed still produces the same history.

**Measured by:** births per thousand by year, births by wealth band, children below subsistence, housing occupancy, and
the deliberate negative test - a household with no reserve, no room and no income must be refused even when the dice
say yes.

**Game-file patch for Biro:** `src/game/people.ts` - replace the daily counter with the model's authorised births, keep
the shrink path as it is until P2 lands.

### P2 - Capacity that answers people (`economy/EconomyHousingSupply.ts`, `economy/EconomyEmploymentSupply.ts`)

**What:** housing expands when occupancy stays above 70-85% and land, materials, workers and money allow; employment
comes from firms that pass a profitability test, from the crown only for services private firms will not supply, and
from agriculture that respects soil, water and arable land. A productive-capacity ledger multiplies potential output by
soil, water and technology, so more workers cannot silently produce more food.

**Why:** without this, both growth channels hit the same wall a few years later. The review's agricultural warning is
the one to keep in front: in the corrected food-price world, soil fell from 0.468 to 0.050 while people, land and
workers all increased, and the population still collapsed.

**Measured by:** occupancy bands, employment coverage across population growth, food per worker, soil fertility, and
firm survival against the 53.0% to 92.6% labour-choice result, which we treat as a warning that hiring rules and
closure rules must be tested together, not as an improvement to adopt.

**Game-file patch for Biro:** the building-supply hooks in `src/game/people.ts` and the theme/worker counts.

### P3 - Migration as the second channel (`economy/EconomyMigration.ts`)

**What:** each household has a departure probability that rises with the gap between trust and satisfaction, poverty,
grievance and unemployment; each destination is scored on work, housing, food, stability, family ties and travel cost;
the move is atomic - removed from one kingdom, added to the other, identity and parentage preserved, reason and cost
recorded - and the destination reserves food, housing and services before it accepts.

**Why:** migration is in the world's design and is the only other way a kingdom grows. Conservation is what stops a
large kingdom from being manufactured out of nothing, and reservation is what stops a destination accepting a thousand
people because it has empty land.

**Offline honesty:** a single simulated kingdom cannot observe cross-border migration. Offline runs use a fixed set of
synthetic neighbours whose states are recorded, and the report says plainly when migration is only half observable.

**Measured by:** regional balance exactly zero, departure rising with poverty, arrivals matching destination quality,
no famine or overcrowding after a move, families intact, and reversibility when conditions change.

**Game-file patch for Biro:** `src/game/people.ts` newcomers path, so arrivals are real citizens with ids rather than
the daily counter.

### P4 - The ceiling as a boundary, not a target (`economy/EconomyPopulationCeiling.ts`)

**What:** a hundred thousand is a hard bound; below it, positive net additions are progressively restricted in the last
tenth. Births may still replace deaths at the bound.

**Why:** the review is right that the failure to avoid is tuning growth to reach the number. The ceiling exists so the
simulation cannot run past its own model, not so a kingdom can be steered to it.

**Measured by:** time to one thousand, ten thousand, fifty thousand; and the negative result we expect and want - some
seeds stay small, some shrink.

### P5 - Class that is inherited and escaped (`economy/EconomyClassMobility.ts` extended, `economy/EconomyInheritance.ts`)

**What:** class is read from durable wealth, productive assets, education and skills, occupation and household security
over a three-to-five-year window, not from last year's income. A child starts from the household it came out of - the
parent link, parental wealth, land access, trade, schooling, networks, the traits already inherited at 0.55 - and can
leave through schooling, apprenticeship, ownership or a better job. The transition matrix is filled from runs, never
authored.

**Why:** the current reading cannot answer the question it is asked. Comparing a parent's class at birth with the
child's class at twenty-five is the fix that stops lifecycle differences being read as mobility.

**Measured by:** the transition matrix, intergenerational wealth and class correlation, mobility by parental class,
mobility after relief, and the review's placebo: remove parental influence, keep ability and opportunity, and see
whether the distribution moves. If it does not, the inheritance machinery is decoration.

### P6 - Relief as a ladder (`economy/EconomyReliefLadder.ts` on top of `EconomyMeasuredRelief.ts`)

**What:** three stages. Protection (the record-tested rule we already measured as the effective one), productive
recovery (the support is matched to the recorded cause: work, skills, tools, land, a restart, or permanent protection
where the cause is permanent), and independence (two consecutive years of sustainable conditions before ordinary
assistance stops, with a gradual taper so earning one more coin never costs a household more than it gains).

**Why:** relief that only protects is a floor; the measurement says so. And the review is right that financing must
come from collected revenue and committed spending, never from gold created for the purpose, and that an unpaid
obligation is never reported as delivered.

**Measured by:** poverty rate over time, upward movement with relief on and off, cost per household lifted, treasury
balance, two-year survival after exit - and one test the review asks for that we have not run: whether relief lowers
births. The earlier runs tracked fewer people with relief on and we could not say why.

### P7 - Politics that changes the economy (`economy/EconomyPoliticsFeedback.ts`, event record in `EconomyPolitics.ts`)

**What:** opinion from material conditions; currents from land, class, hunger, schooling; legitimacy and elite loyalty
as persistent crown variables; institutions with precedent, independence and a cost of being overruled; a durable event
record (who did what to whom, how severe, how it was answered, how long it stays relevant) that changes later
decisions; trust with arithmetic where betrayal costs more than kindness buys and decays toward the middle.

**Why:** the review's sharpest line is that politics must change the conditions people decide under, not dictate the
result. A ruler who breaks property rights makes investment less attractive; the firm layer then responds through its
own founding and investment rules. No direct subtraction from production, no setting of prices, wages or harvests.

**Measured by:** currents responding to hunger and schooling and back again; a successful but illegitimate ruler losing
the throne; popular support and elite support producing different outcomes; a year-200 grievance still moving a
year-600 decision.

## What we are not doing, and why

- **No public payroll as a growth channel.** Crown employment exists for services private firms will not supply, capped
  and measured apart from private employment, or it becomes the artificial seat again under another name.
- **No interest-bearing loans** as a way to finance relief or construction. The owner's money rule stands: every coin
  is one that was collected.
- **No killing at the ceiling.** If a kingdom reaches a hundred thousand without food or work, that is a finding about
  the capacity rules, not something to fix by removing people.
- **No adoption of the 92.6% firm-survival result.** It is a warning that the labour rule and the closure rule are
  coupled, not an improvement.
- **No tuning to hit the poverty band.** The band the owner named (66-72%) stays a comparison, and the model reports
  how far it lands from it rather than being bent toward it.

## Open questions this plan cannot close

1. **The owner's band.** Whether 66-72% poverty is still the target, and whether it is meant as a target at all.
2. **Relief and births.** Whether relief lowering the number of people is acceptable, or a defect. One dedicated test,
   then his call.
3. **The harvest trade.** A crown that taxes the harvest starves in the same year as its farmers; a crown that taxes
   land alone cannot ease a famine it can see coming. Measured, not argued - his decision.
4. **The ordinary class at 0.3%.** Either the class bands are wrong for this economy or the economy really has no
   middle. That has to be settled before any mobility number is quoted.
5. **Biro's patches.** Four game-file changes are requested above; none is written into the game by Instinct.
