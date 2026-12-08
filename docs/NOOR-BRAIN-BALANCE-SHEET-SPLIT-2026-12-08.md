# The balance-sheet candidate, cheap test first: same total cash, three splits

The outside pass ranked a household balance sheet first among its improvements, and gave it a cheap test: two kingdoms
with the same total wealth split differently, and if they behave the same, the extra bookkeeping buys nothing. This is
that test, run on what the game already has. The model has no per-household assets or expected income yet, so the only
wealth it can split is cash in purses; the test is the cash-only version of the question and is worth reading that way.

New runner of my own, added as a new file, nothing existing touched. Three arms, same seed, same history:

- **base**: the opening purse the game deals, untouched.
- **equal**: every person given the same cash at year 100.
- **conc**: the richest tenth given eight tenths of it at year 100.

The split is applied once, at year 100, with the total held exactly: seed 7, 233.31 before and 233.31 after, richest
4.15 and poorest 0.11; seed 4242, 356.63 before and after. Every arm is identical up to year 100, which is the check
that the intervention is the only difference.

## What happened

| seed | year | base people | equal people | conc people | base treasury | equal treasury | conc treasury |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | 150 | 2,219 | 2,404 | 2,379 | 130.8 | 154.6 | 112.8 |
| 7 | 200 | 5,658 | 5,446 | 5,907 | 412.5 | 390.5 | 370.6 |
| 7 | 250 | 12,575 | 13,400 | 14,242 | 1,124.8 | 1,427.3 | 1,424.6 |
| 7 | 300 | 27,823 | 29,601 | 24,606 | 4,652.5 | 4,782.4 | 3,894.1 |
| 4242 | 150 | 3,079 | 3,264 | 2,463 | 103.2 | 147.0 | 52.1 |
| 4242 | 200 | 7,302 | 5,254 | 6,377 | 969.3 | 614.6 | 547.0 |
| 4242 | 250 | 11,985 | 13,290 | 14,315 | 1,463.6 | 995.3 | 1,871.9 |
| 4242 | 300 | 30,347 | 26,229 | 29,175 | 2,667.5 | 2,363.9 | 2,828.8 |

The three arms separate in the first year after the split and stay separate. On seed 7 at year 101 the population is
469 under the game's own opening purse, 479 under the equal split and 468 under the concentrated one, and the crown's
purse has gone to 24.0, 0.0 and 4.6 from 1.9 the year before. By year 300 the spread is about twenty percent of the
population either way (24,606 to 29,601 on seed 7).

## What this says

The distribution of cash is not inert in this model. A single redistribution of 233 gold among 456 people, held exactly
to the same total, changes the next two centuries by a fifth of the kingdom, so a household balance sheet that tells
cash from assets would have something real to act on. That is the answer the cheap test was built to give, and it
comes out on the side of building it.

It does not say the differences are believable. No arm is consistently better: on seed 7 the equal split ends with the
most people and the concentrated one with the least, on seed 4242 the game's own purse ends with the most and the equal
split with the least. Two seeds and a spread that flips sign is a sign of a path that is sensitive to its starting
condition, not of a rule that rewards one distribution. Whether the differences are meaningful or chaotic drift needs
the fairer comparison the outside pass asked for in its own question twelve: several dozen seeds, measured at
intervals, reporting the spread and not only the mean. Until that exists, this test establishes sensitivity and
nothing about which distribution is better.

One measure in the runner is broken and is not used: the share of the purse held by the richest tenth came out above
one (1.16 to 1.76 in the tables the run printed), which a share of a total cannot do unless some purses are negative.
I have left the column out of the record rather than report a number I cannot stand behind. It is a known gap in the
runner, not a dropped result: the measure is to be fixed (a share taken over positive purses only, and purses that go
negative reported separately) before this test is run at scale.

## Where this leaves the candidate

The cheap test does not close the balance-sheet candidate; it clears the first gate. The next step on it is the
mechanism itself - a household holding land and stock and an expected harvest is not the same as one holding the same
coin, and the model cannot say so today - and the measurement of it is the one the outside pass named: two kingdoms of
equal total wealth, different composition, behaving differently. That is a build, not a measurement, and it goes in as
a patch in my own space when it is built.
