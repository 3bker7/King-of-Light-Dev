# What stops a workshop growing: on two seeds of three they never make a profit

Follow-up to `docs/NOOR-BRAIN-WORKSHOP-SIZE-2026-12-10.md`.

## What the code does (read, not inferred)
An owner puts part of last year's profit back into his workshop, but never more than the cash he holds: `add = min(profit * reinvest_share, max(cash, 0))` (`KingdomEconomy.ts` line 430). The reinvestment share is 0.55.

## Measured (seeds 7, 5, 13, year 400)
| Seed | Firms | Firms in profit | Firms at a loss | Capital that wanted reinvesting | Capital actually reinvested | Share of it blocked by the owner's cash |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 476 | 476 | 0 | 3,885 | 3,001 | 22.7% |
| 5 | 579 | 7 | 572 | 1 | 1 | 0% |
| 13 | 555 | 0 | 555 | 0 | 0 | 0% |

## Reading
- On seeds 5 and 13 the workshops of the kingdom are almost all losing money at year 400, and on seed 13 every one of them is. A workshop that does not earn cannot grow, whatever the door, the entry rules or the cash on hand.
- On seed 7 every workshop is in profit, and there the owner's cash is the binding limit: nearly a quarter of what the workshops wanted to reinvest was not there to reinvest. That is the same "cash in hand as a ceiling" pattern as the tax cap, now inside the firm.
- So the town class is held down by three things at once, in this order: the workshops barely earn on two seeds; where they earn, the owner's cash caps growth; and the door keeps seven in ten possible founders out. All three are in the owner's file.

## What this does not say
It does not say the workshops are badly designed: a kingdom where most workshops run at a loss may be intended, if the loss is the price of staying open in a thin market. What it says is that the town class cannot grow while that is true, and the measurement is one year.

## Limits
Year 400 only, three seeds, one runner; profit is last year's profit as the kingdom stores it, and no year-by-year history of profit was taken.
