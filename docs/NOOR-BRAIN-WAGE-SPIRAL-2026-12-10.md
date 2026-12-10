# What makes the whole-year flip: a wage spiral that wipes out every workshop at once

Follow-up to `docs/NOOR-BRAIN-WORKSHOP-PROFIT-CORRECTION-2026-12-10.md`. Traced year by year on seed 7 around the flip at year 300.

## Measured (seed 7, years 296 to 303)
| Year | Hands the workshops want | Town-flagged adults | Town wage | Firms in profit | Firms at a loss | Firm capital | Total profit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 296 | 1,940 | 797 | 1.45 | 207 | 0 | 6,328 | 1,486 |
| 298 | 2,274 | 840 | 2.41 | 245 | 0 | 7,504 | 891 |
| 300 | 2,287 | 866 | 4.00 | 3 | 264 | 6,568 | 0.4 |
| 301 | 2,039 | 870 | 4.95 | 0 | 273 | 5,556 | 0 |
| 302 | 190 | 853 | 3.39 | 0 | 61 | 458 | 0 |
| 303 | 178 | 831 | 2.29 | 51 | 1 | 495 | 29 |

## Reading
- The workshops want two to three times as many hands as the town flag allows them to hire. The town wage answers the shortage and rises every year: 1.45 to 4.95 in five years, against a ceiling of 6.0 in the wage rule (`KingdomEconomy.ts` line 520).
- Wages are the workshops' cost, so profit goes to nothing as the wage climbs, and once profit is gone the workshops die. Between 301 and 302 the kingdom goes from 273 workshops to 61, and firm capital from 5,556 to 458. Demand for hands collapses with them, the wage falls back, and by 303 the survivors are in profit again.
- So the whole-year flip is a boom and bust made by the labour-supply cap, not by prices or the harvest: the food price is flat at 0.52 through the whole episode. And the cause of the cap is the one-way town flag again: the hands exist, they are just not allowed to apply.
- This closes the chain I started with the political townsmen. The town flag limits who may be hired; the shortage drives the wage up; the wage wipes out the workshops; the dead workshops are why the town class stays at four to ten adults in a hundred; and the political layer reads that small class as the townsmen's voice, which is why the voice channel and the townsmen's crisis route behave the way they do.

## Limits
One seed traced year by year, the other two only at fifty-year samples; the wage ceiling and the wage rule are read from the code, not measured at every value.

## What I would measure next (design choice)
Whether a wage that answers a shortage but is not allowed to be paid out of a workshop's profit is the intended mechanism, or whether the wage should answer the shortage of hands that exist rather than the shortage of hands allowed to apply.
