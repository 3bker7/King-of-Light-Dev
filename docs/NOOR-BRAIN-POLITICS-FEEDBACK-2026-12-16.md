# P7: politics that changes the terms people decide under

Politics is now wired, and it is wired the way the review asked: **it changes the terms, never the result.** Nothing in the
new file subtracts from a harvest, sets a price, or moves a wage. It reads what the crown's standing is and hands the
economy four worse or better terms, and then the firm layer and the household layer do exactly what they always did.

## What was built

`economy/EconomyPoliticsFeedback.ts`, one reading and four terms:

| term | what moves it | at a trusted crown | at a distrusted one |
|---|---|---|---|
| cost of founding a firm | legitimacy, elite loyalty, and a property breach still remembered | x1.07 | x1.56 |
| share of profit a firm puts back | elite loyalty, less the remembered breach | x0.96 | x0.64 |
| what a household keeps back from its income | legitimacy | x0.96 | x0.68 |
| the pull to leave the kingdom | legitimacy, elite loyalty, the landless share | x1.05 | x1.40 |

Every weight is the `POLITICS` block already declared in `EconomyPolitics.ts`; the memory of what the crown did to property
is that module's own record, fading by half every thirty years. Nothing new is authored in the new file.

## The four things the design says it must show

Ten checks, ten passing (`tests/noor-brain-politics-feedback-test.ts`):

1. **The terms move with standing** and never below a hesitation: a distrusted crown makes founding dearer, pulls
   investment back, leaves households keeping less, and raises the pull to leave.
2. **Popular support and elite support are not the same thing**, and they differ in the direction the design names: the
   powerful invest (reinvest x0.96 against x0.66) and the people save (x0.96 against x0.70).
3. **A grievance keeps moving decisions, for about a century.** One property breach in year 200 is worth 0.79 in year 210
   and 0.099 in year 300.
4. **The run itself changes**, not only the reading: the same twelve seeds with politics on and off end differently.

## The measurement

Sixty years, twelve seeds, the pre-industrial band (`PRE_INDUSTRIAL_ECONOMY`), kings off and emergence off:

| | population at year 60 | poor, mean over sixty years | firms | treasury |
|---|---|---|---|---|
| politics off | 91 | 19.7% | 2 | 11 gold |
| politics on | 82 | 21.5% | 2 | 13 gold |

Per seed the populations are different runs, not noise around one number (off: 147 108 42 60 59 72 98 97 91 80 92 77; on: 82
42 62 83 69 72 100 74 95 104 111 51). **Politics makes the same economy slightly smaller and slightly poorer in the average
year, and it leaves the treasury where it was.** That is what a tax on trust looks like when the crown's standing sits in
the middle.

## Two findings that are not flattering, and one test that fails

1. **The crown's standing moves a lot inside a run** - legitimacy swings between 0.24 and 0.79 and ends between 0.46 and
   0.67; elite loyalty swings 0.32 to 0.75; the record holds ten to thirty-two events. The terms end the sixty years
   between x1.20 and x1.35 on founding and x0.78 to x0.89 on reinvestment.
2. **No crown loses the throne in sixty years, on any of the twelve seeds.** Zero challenge years. The challenge needs
   elite loyalty under 0.45 while the powerful hold more than 45 per cent of the land, and in this economy elite loyalty
   bottoms out at 0.32 but the land never concentrates enough at the same time. So the loop is live and it is a drag, but
   it is not yet a cycle. A successful but illegitimate ruler losing the throne - the design's second test - is therefore
   **not yet demonstrated**, and the honest statement is that the wiring is in and the turnover is not.
3. **The design's fourth test fails as declared.** It asks that a grievance from year 200 still move a decision in year 600.
   At the declared half-life of thirty years, a grievance is worth 0.0001 by year 600; its reach is about 130 years. Either
   the half-life is too short or the test is asking for something the record was never built to do. **That is a decision for
   the owner, not a number to change quietly.**

## Files

- `economy/EconomyPoliticsFeedback.ts` - the terms.
- `tests/noor-brain-politics-feedback-test.ts` - the ten checks and the twelve-seed run.
- `economy/EconomyDemography.ts` - the band the run is measured in (`PRE_INDUSTRIAL_ECONOMY`).
