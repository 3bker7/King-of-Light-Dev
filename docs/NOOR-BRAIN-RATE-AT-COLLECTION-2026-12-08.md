# Correction: the concession never reaches the tax office, and the cash cap was never what made the rate irrelevant

The treasury-pin runs carried an instrument that recorded, at the moment the crown collects, the rate actually in
force. Reading that column against the rate the run logs changes two things we have been saying, one of them since
before this work.

## What the instrument shows

| side, seed 7 | year | rate in force at collection | rate logged after the year | tax collected | taxable income |
| --- | --- | --- | --- | --- | --- |
| old | 300 | 0.099 | 0.099 | 1,440.9 | 14,605.6 |
| concession | 300 | 0.099 | 0.049 | 1,029.8 | 10,561.8 |
| old | 600 | 0.042 | 0.042 | 1,739.9 | 41,920.5 |
| concession | 600 | 0.084 | 0.042 | 3,250.5 | 39,158.2 |

On the old side the two rates are always the same number. On the concession side they are never the same: the rate in
force at collection is the full base rate, and the rate the run logs after the year is the reduced one. Seed 4242 shows
it the same way at every year checked (years 200, 300, 400, 500, 600).

The code says why. The concession is applied by multiplying the kingdom's own take after the year has already advanced,
and the ruler writes his take again at the start of the next year, so each year the reduction is recomputed from the
base rate and lands after that year's collection. The towns read the reduced charge; the tax office never sees it.

## What it corrects

First, the treasury difference between the two sides is not a difference in the rate at all. Both sides collect at the
same rate in every year, so the difference is entirely in the taxable base, which is what the pin then confirmed from
the other direction: force the crown's take onto the concession path and the treasury difference closes.

Second, and more important, the explanation we have been carrying for "identical tax collected at different rates" is
wrong. The reading was that the cash-capped tax makes the rate irrelevant while households have no cash. The
instrument shows the two rates in force were identical in those years, so identical tax is the ordinary result of an
identical rate. The cash cap binds on a handful of households early and a few hundred late, as the earlier record
said, and it is not what made those years look rate-blind. I am withdrawing that explanation.

Third, a standing consequence for the model: as built, a concession costs the crown nothing in tax collected. It
changes what the towns read and so changes their behaviour, and through that it changes the base and eventually the
treasury, but the crown's own take is untouched in the year it is granted and in every year after. The concession
module's own note says the concession "costs the crown revenue, because the charge is what the kingdom pays". On this
evidence the kingdom does not pay it. That is a game-file question for Biro, not a model question, and it is written
here rather than patched.

## What this does not change

The pin's result stands: with the crown's take pinned to the concession side's path, the treasury difference closes on
both seeds. The base carries the divergence. What changes is why the rate never mattered, and the fact that a
concession is, in the current build, free to the crown.
