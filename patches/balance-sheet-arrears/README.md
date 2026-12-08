# Tax arrears: a household can owe more than it holds — patch

Not applied to the mirror. This folder is my own space; Biro reviews and wires it.

- `arrears.patch` — one change, in `src/ai/noor-brain/economy/KingdomEconomy.ts`, in the year's tax collection.

## The change

Before, a household paid the smaller of the rate's share of its taxable income and the cash it held, and the
difference vanished:

    tax = min(rate * taxable, cash)

After, it owes the year's tax plus whatever it could not pay before, pays what its cash allows, and the rest is
carried against it:

    due  = rate * taxable + arrears carried
    tax  = min(due, cash)
    arrears carried = due - tax

Nothing new is stored: the engine already keeps a per-person debt field, exports it with the save, reads it back, and
counts it against household wealth. The patch writes the unpaid tax there.

## Why

The outside pass's first improvement is a household balance sheet: a household that owns land and stock and expects a
harvest is not the same as one holding the same coin, and the present rule sees only the coin. The cheapest honest
piece of that is this one: liability outlives the cash snapshot. It also answers its question two directly, that a
household can owe a tax it cannot pay today, and makes the tax rate matter before the kingdom is rich.

## Before and after, measured

Same kingdom, same seed, same runner, the old side (no concession), six hundred years. Before is the unpatched engine;
after is the patched engine in a scratch copy.

| seed | tax collected, before | after | treasury at 600, before | after | people at 600, before | after |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 861,836 | 903,096 | 7,372.6 | 8,214.4 | 133,019 | 157,784 |
| 4242 | 869,584 | 827,561 | 20,687.6 | 7,181.4 | 88,029 | 198,138 |

The two sides of the comparison separate early, not at the end: seed 7 at year 200 collects 180.8 before and 270.4
after, and its treasury stands at 412.5 against 870.3. That is the behaviour the mechanism was meant to produce, the
rate and the liability mattering while the kingdom is still thin.

## What it does not show

Two seeds, one side, one arm. The direction is not consistent: the crown collects more over the run on seed 7 and
less on seed 4242, and its treasury ends higher on one seed and a third as high on the other, while the population
rises on both. As with the cash-split test, two seeds with a sign that flips cannot tell a rule from a path that is
sensitive to where it starts; the many-seed comparison comes before any judgement of this patch.

## The arrears, now measured

The column is in and seed 7's run re-measured with it. The debt the households carry is tiny:

| year | tax before | tax after | arrears outstanding | household cash | treasury before | treasury after |
| --- | --- | --- | --- | --- | --- | --- |
| 100 | 7.2 | 7.2 | 0.00 | 396.8 | 1.9 | 2.0 |
| 200 | 180.8 | 270.4 | 5.07 | 6,676.7 | 412.5 | 870.3 |
| 300 | 1,440.9 | 1,447.8 | 0.95 | 31,086.4 | 4,652.5 | 4,384.4 |
| 400 | 3,159.4 | 2,789.4 | 11.01 | 75,199.6 | 8,605.4 | 8,009.4 |
| 500 | 2,461.3 | 3,620.6 | 70.59 | 147,368.9 | 16,513.4 | 18,795.9 |
| 600 | 1,739.9 | 1,591.6 | 27.06 | 118,565.1 | 7,372.6 | 8,214.4 |

The peak over the run is 358 at year 489, against household cash of the order of a hundred thousand. So the mechanism
almost never binds in size: the liability is carried for a moment and paid the next year, and the whole of the before
and after above comes from perturbations of a few gold pieces.

That changes what the before and after mean, and the first reading of it was wrong. The guess was that the kingdom is
moved only because a tiny difference in a few purses is amplified by the model into a different kingdom. That was
tested: the same kingdom run twice, once untouched and once with one hundredth of a coin added to a single purse at
year 100, and the two runs are identical to the last logged decimal at every year checked through 400 (population
75,273 both, household cash 34,901.4 both, treasury 8,605.4 both).

So the model does not amplify noise. A perturbation far below any rule does nothing at all. The patch moves the kingdom
by twenty percent because it changes the rule systematically, not because it nudges a purse: it changes which
households pay in the years when cash is short, and the debt it writes is a field the engine counts against household
wealth, so the households that carried a payment are read as poorer from then on. That is a real channel, and it is the
one worth measuring next: how much of the twenty percent comes through the tax timing and how much through debt
entering the wealth measure that the rest of the model reads.

The patch is still not shown to improve anything. It is shown to change the kingdom in a systematic way, and to have a
second effect - debt against wealth - that was not the reason it was written.