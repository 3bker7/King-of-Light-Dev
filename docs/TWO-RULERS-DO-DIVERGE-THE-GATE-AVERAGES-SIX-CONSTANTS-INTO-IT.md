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
