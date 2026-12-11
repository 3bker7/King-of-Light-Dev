# What a debt record would change

**Correction at the head.** My first version of this rule charged ten percent a year on the balance and produced a
stock of debt that made no sense: 3,544,899 coin owed by 117 people at year 120 on seed 5, the deepest single balance
1,576,980, against a kingdom whose whole coin stock was 17,565. That was not a finding about the model, it was a fault
in my rule: a balance nobody can collect compounds with nothing to collect it from. The default is now no interest, and
what follows is measured that way. The interest figures are kept below as a warning.

## The file

A new module, `src/ai/noor-brain/economy/EconomyDebt.ts`. It turns the negative purse into a recorded debt:

- a payment the purse cannot cover pays what the purse holds and records the rest as debt, so a purse never goes below
  zero and nothing is spent that does not exist;
- once a year, a quarter of that year's income is taken from the purse to pay the balance down;
- interest is off by default;
- it creates no coin and destroys none. The debt is a claim, not money.

## Where it is called (two lines, both in existing files)

1. **The coin door**, `EconomyWorld.pay`, where every money movement already passes. For a negative delta, before the
   purse is written:
   `if (delta < 0 && this.cash[i] + delta < 0) { const c = chargeOrBorrow(this, i, -delta); if (this.gold !== null) this.gold.record(this.year, i, this.man[i], -c.paid, cause, party, to, sink); return; }`
2. **The year step**, `KingdomEconomy.step`, as the first thing after `this.year += 1;` and before
   `w.income.fill(0, 0, n)`, because the settlement reads last year's income and that fill erases it:
   `const settled = settleYear(w); this.treasury += settled.collected;`

A third line is owed where a dead man's purse leaves the books (`EconomyWorld` around line 211, cause `died`). A debt
has to follow the same path or be written off out loud.

## What it changes

Measured with the model's own mortality switched on, seeds 5 and 13, year 120. Every array was checked against the
roster length before any of these numbers were read.

| | seed 5 as it stands | seed 5 with the debt record | seed 13 as it stands | seed 13 with the debt record |
|---|---|---|---|---|
| people | 803 | 438 | 1,458 | 1,439 |
| firms | 13 | 14 | 24 | 35 |
| people with a purse below zero | 30 | 0 | 39 | 0 |
| coin in all purses | 446 | 852 | 800 | 1,901 |
| median purse | 0.00 | 0.00 | 0.00 | 0.00 |
| the ninetieth person's purse | 3.41 | 3.76 | 2.97 | 3.09 |
| inequality of wealth | 0.363 | 0.436 | 0.327 | 0.375 |
| share held by the rich class | 0.210 | 0.420 | 0.146 | 0.214 |
| crown's purse | 55 | 127 | 100 | 106 |
| town wage | 1.882 | 1.892 | 1.520 | 1.427 |
| people in debt | 0 | 25 | 0 | 63 |
| what they owe between them | 0 | 13,592 | 0 | 12,085 |
| the deepest single debt | 0 | 4,897 | 0 | 2,344 |

At year 60 the same rule moves the same way: seed 5 loses a quarter of its people (145 to 113), seed 13 is unchanged
(223 to 227), and both kingdoms gain coin in purses (56 to 314 and 81 to 151).

**The one number that does not move in any setting is the median purse: zero, before and after.** The debt record does
not put a coin in a poor man's hand. It stops him from spending coin he never had, which is a different thing.

## What the debt is for

Over 120 years, with the model's own mortality on, the debt taken on comes from two places and nothing else:

| | seed 5 | seed 13 |
|---|---|---|
| buying from the market | 21,414 | 30,692 |
| buying land from the crown | 9,101 | 12,502 |
| schooling | 82 | 185 |
| a firm's own shortfall | 49 | 32 |
| food from farmers | 23 | 56 |
| tax | 0 | 3 |

Tax is already capped at the coin a household holds, which is why it appears at nothing. Everything else is a household
that owns land and holds no coin, buying from the market on credit year after year. That is the shape the negative purse
was hiding: **a land-rich household has no way to turn ground into coin**, so in the model as it stands it simply spends
coin that is not there.

## The caution about interest

At ten percent a year on the balance, at year 120: seed 5 owes 21,693 between 21 people (against 13,592 between 25 with
no interest), seed 13 owes 50,649 between 63 people (against 12,085). In the kingdom with no deaths at all it reached
3,544,899 and 1,027,252. Interest is off until there is a mechanism that converts a man's assets into coin, or the
balance is capped and the write-off counted.

## What was not measured

- The write-off at death is named in the module and not measured: in the kingdom I measured, nobody dies (see the note
  on the death seam), so the line never fires.
- Nobody in debt is denied anything by this module. A debt that is never collected from is a record, not a consequence.
  Whether a debt should cost a man his land is a design question and is not answered here.

Nothing in the working copy was changed and nothing was tuned.
