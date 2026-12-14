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
