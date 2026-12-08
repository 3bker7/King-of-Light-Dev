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

The arrears outstanding are not yet measured. The instrument was meant to carry a column for the debt the households
hold and it did not appear in the log of the run that produced the table above, so the size of the carried debt is
unknown and is the next thing to add before this patch is judged on anything but its totals.
