# P6 measured and not adopted: the relief ladder is worse than the rule already there

The plan called for relief as a ladder rather than a floor. It was built, wired into the year loop, and measured against
the crown's own relief on twelve seeds over sixty years in the pre-industrial band. **It is worse, and it is not adopted.**

## What the ladder is

`economy/EconomyReliefLadder.ts`: a household under the line is paid its whole gap; between one basket and one and a half
the payment falls in a straight line to nothing; above that, nothing. No cliff, no trap, and a household that earns its own
keep earns its own relief away. Seven checks on the arithmetic pass, and it is wired in the test exactly as it would be in a
run: the treasury pays, the household's cash receives, no coin is created.

## The four arms

Sixty years, twelve seeds, `PRE_INDUSTRIAL_ECONOMY`:

| arm | population at year 60 | births/1000 | deaths/1000 | poor, mean over sixty years | treasury | paid by the ladder |
|---|---|---|---|---|---|---|
| neither | 81 | 39.8 | 32.4 | 30.2% | 195 gold | 0 |
| **the crown's own relief** | 91 | 38.6 | 32.3 | **19.7%** | 11 gold | 0 |
| the ladder alone | 91 | 41.3 | 32.3 | 29.8% | 62 gold | 134 silver |
| both | 81 | 39.3 | 34.0 | 23.2% | 7 gold | 56 silver |

Against the world with no relief at all, seed by seed:

| arm | poverty better | poverty worse | population lower / higher | births lower / higher |
|---|---|---|---|---|
| the crown's own relief | **12 of 12** | 0 | 7 / 5 | 5 / 7 |
| the ladder alone | 9 of 12 | 3 | 6 / 6 | 4 / 8 |
| both | 12 of 12 | 0 | 7 / 5 | 7 / 5 |

## What this says

1. **The crown's own relief is the better rule, and it is the one already in the code.** It improves poverty on every seed
   and takes the average from 30.2 to 19.7 per cent.
2. **The ladder alone barely moves poverty** - 29.8 per cent - and spends 134 silver a year doing it. Paying a household's
   gap in cash does not change the income it earns, which is what the poverty line is read from; it only helps through what
   the cash is spent on the following year.
3. **The two together are worse than the crown's rule alone** (23.2 against 19.7 per cent). They are two rules drawing on
   one purse, and the ladder spends first, so the crown's rule has less to pay. **A second relief rule is not a second
   relief; it is a competitor for the same silver.**
4. **The plan's open question is answered: relief does not lower births.** The ladder raises births on eight seeds of twelve
   and the crown's relief lowers them on five and raises them on seven. There is no systematic effect in either direction.
   The same holds for the number of people: the pairs split in every arm, which is the rule the owner set - relief lowers
   deaths and raises what a household can do, and never touches headcount.

## What is left of the ladder

It stays in the repository as a measured alternative and is not wired into any run. What it was built to fix - a floor that
gives no reason to climb - turned out not to be the binding fault. The binding fault is that the purse runs out: the crown's
relief takes the treasury from 195 gold to 11 in sixty years. **A relief rule that works is limited by what the crown can
collect, not by the shape of its payment.**

## Files

- `economy/EconomyReliefLadder.ts` - the rule, not wired.
- `tests/noor-brain-relief-ladder-test.ts` - the arithmetic and the four arms.
