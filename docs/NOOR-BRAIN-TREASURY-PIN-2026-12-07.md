# The treasury divergence, first pass: what the two sides actually differ in

The outside pass proposed one run to settle why the concession leaves the crown richer: keep the concession, pin the
old side's tax base so it cannot drift, and see whether the treasury difference survives. This is that measurement
started, on the same two seeds as the money account (7 and 4242), to year 600.

Everything below is measured in a new runner of my own (no game file touched, added only): the same two sides as the
money account, with one instrument added. The kingdom's tax is

    tax = min(rate x income above the threshold, cash in the household's hands)

and the instrument records both sides of that minimum once a year, at the moment the crown collects: the taxable income
summed over households, the cash held in all purses, and how many households the cash cap binds on. It reproduces the
earlier money account exactly on both seeds, which is the check that the instrument did not move the run.

| seed | tax collected, old side | tax collected, concession side | earlier money account |
| --- | --- | --- | --- |
| 7 | 861,836 | 1,124,319 | 861,836 / 1,124,319 |
| 4242 | 869,584 | 1,223,682 | 869,584 / 1,223,682 |

## The two sides are identical until the crisis, and then the money only moves much later

First year the two runs differ in any tracked number: year 119 on seed 7, year 97 on seed 4242. Up to year 200 on
seed 7 the money is the same to the last coin (tax 180.834 against 180.832, cash 5,458.38 against 5,458.36). The
concession changes the rate at the crisis, and for two centuries that changes nothing measurable, which is the same
latent behaviour the account found.

The money separates from about year 300, and it does not separate in one direction. Seed 7:

| year | old tax | old taxable | old cash | conc tax | conc taxable | conc cash |
| --- | --- | --- | --- | --- | --- | --- |
| 300 | 1,440.9 | 14,605.6 | 32,106.9 | 1,029.8 | 10,561.8 | 29,711.6 |
| 400 | 3,159.4 | 38,273.7 | 82,004.1 | 2,738.9 | 33,116.4 | 90,765.7 |
| 500 | 2,461.3 | 51,822.7 | 126,907.2 | 6,819.3 | 72,546.9 | 135,143.7 |
| 600 | 1,739.9 | 41,920.5 | 115,755.4 | 3,250.5 | 39,158.2 | 119,703.8 |

Seed 4242 tells the same shape with different timing: identical to the coin through year 400, then the concession side
pulls ahead at year 500 (tax 6,643.8 against 2,018.5, taxable 68,203.3 against 41,884.4) and holds it at 600
(5,706.4 against 4,096.8).

## What this says, and what it does not

The tax base does carry the difference, but not as a permanent widening. On seed 7 the old side's taxable income is the
larger of the two at years 300, 400 and again at 600 (41,920 against 39,158), while the concession side's is far larger
at year 500 (72,547 against 51,823). What ends 30 percent higher on the concession side is the sum over the whole run,
carried by the middle centuries when its base was much the larger, not by a base that grew and stayed grown.

The cash cap is not what carries it. The cap binds on a handful of households while the kingdom is small (one to five
households at years 100 to 200, tens at 300 and 400) and on a few hundred late (257 on the old side at year 500 of
roughly sixteen thousand households). The collected tax follows rate times taxable income far more closely than it
follows cash, which is why the earlier reading of the cap as the carrier does not survive this instrument. The
identical tax at different rates found at years 200 and 400 still stands as measured, but it is a fact about those
years, not evidence that cash limits collection across the run.

One thing the numbers show that is not yet explained: on the concession side the tax collected in a year is sometimes
larger than the logged rate times the taxable income measured at collection (seed 7, year 600: 3,250.5 collected
against 39,158.2 at a logged charge of about 0.063). The plain reading is that the rate in force during a year's
collection is the one set at the end of the previous year, so a concession granted at a crisis lands after that year's
tax is already in. That has to be checked against the order the politics layer and the economy run in before it is
called a finding.

## The pin, seed 7: the difference closes

The pin is the old side with the crown's take moved each year onto the concession side's own path, the move taken from
the households in proportion to the cash they hold and given back the same way, so no coin is created or destroyed.
Over the run it moved 371,340 in all. The treasury at year 600, three sides:

| year | old side | concession side | pinned old side |
| --- | --- | --- | --- |
| 400 | 8,605.41 | 9,833.84 | 9,808.83 |
| 500 | 16,513.44 | 29,391.25 | 18,301.23 |
| 600 | 7,372.57 | 11,308.13 | 11,928.17 |

With the crown's take unable to follow the old side's own base, the treasury difference does not survive: the pinned
side ends at 11,928 against the concession side's 11,308, where the unpinned old side ends at 7,373. Nothing else in
the account - relief, permits, the payments a raid or a demand costs - carries the separation; it is the tax
collection.

It does not close exactly. The pinned side ends about five percent above the concession side, and the run passes
through years where it sits below (year 300: 4,328 against 4,510). The pin holds the crown's take equal but not the
households' cash, and the households' cash is what the concession changes first, so a five percent residue is what the
pin leaves rather than a sign of a second cause. That reading is mine and it is not measured.

## Both seeds: the difference closes

Seed 4242's pin ran to year 600. Treasury at 600, three sides:

| seed | old side | concession side | pinned old side | moved by the pin |
| --- | --- | --- | --- | --- |
| 7 | 7,372.57 | 11,308.13 | 11,928.17 | 371,340 |
| 4242 | 20,687.55 | 28,880.11 | 27,268.74 | 468,487 |

Both seeds agree. Pinning the crown's take to the concession side's own path puts the treasury with the concession
side, five percent above it on seed 7 and six percent below it on seed 4242, and nowhere near the old side. The
treasury divergence of the concession is the tax collection and nothing else in the account. That question is closed.

The residue in both directions is the same caveat as before: the pin equalises what the crown takes, not what the
households hold, and it is the households' cash the concession changes first. Two seeds agreeing on the direction and
disagreeing on the sign of a five percent residue is what that caveat looks like in numbers.
