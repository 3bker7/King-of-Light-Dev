# There is no NaN in the wages, and that was my error

## Correction

The note before this one reported that two hundred and seventy one and six hundred and sixty one people, every one of
them landless, carry a wage that is not a number, and called it the third defect in the model and the one to fix first.
That finding is wrong. It was my measurement, not the model.

Measured 2026-12-11 on the economy built the way the game builds it, seeds 5 and 13. Nothing in the working copy was
changed.

| | seed 5, year 20 | seed 5, year 120 | seed 13, year 20 | seed 13, year 120 |
|---|---|---|---|---|
| people in the kingdom | 72 | 6,705 | 65 | 15,343 |
| entries in the year's wage array | 66 | 6,434 | 63 | 14,682 |
| people the array does not reach | 6 | 271 | 2 | 661 |
| entries inside the array that are not numbers | 0 | 0 | 0 | 0 |

## What actually happens

**The wage array is shorter than the kingdom by exactly the number of people born that year.** A hundred and twenty years
in, two hundred and seventy one and six hundred and sixty one people are younger than the array: they were born after the
year's labour market ran.

**And there is no bad number inside it at all.** Zero, at every checkpoint, on both kingdoms.

**My count read past the end of the array.** Reading an index beyond a typed array gives nothing, and turning nothing into
a number gives not-a-number, so every person born that year appeared in my count as a broken wage. The people it flagged
were landless because a newborn has no ground, which is what made the finding look coherent.

## What it means

The model is clean here. The thing worth recording is smaller and real: a year's wage array covers the people who existed
when that year's labour market ran, not the whole roster, so anything that walks the roster and reads the array by index
will pick up nothing for the year's births. Anything wired in has to read the shorter of the two.

I am sorry for the noise. The earlier note stays in the record with this correction at the head of the next one, and
nothing was changed in the code because there was nothing to change.

Nothing in the working copy was changed and nothing was tuned.
