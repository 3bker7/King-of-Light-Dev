# The crown's wage bill is the same on every seed, and the shop pays a third of it

Measured today on the trading kingdom the round-eight report uses, on the game's own daily pay path
(`sandbox-tests/chain5-trading-kingdom-daily.ts`, `36 daily`), six certification seeds, thirty-six months. The probe is a
copy of that harness in `/tmp` that adds up what the crown's settlement engine says it owed and what it actually paid,
month by month, instead of reading the last month's counters (which the boundary resets to zero).

## What it found

| seed | adults | poverty settled | wages due | wages paid | paid share | arrears | treasury end |
|---|---|---|---|---|---|---|---|
| 11 | 5 | 22.2% | 1,296.0 | 1,295.2 | 100% | 0 | 398 |
| 42 | 9 | 66.7% | 1,296.0 | 1,295.2 | 100% | 0 | 580 |
| 101 | 7 | 28.6% | 1,296.0 | 1,295.2 | 100% | 0 | 863 |
| 4242 | 6 | 33.3% | 1,296.0 | 1,295.2 | 100% | 0 | 772 |
| 7777 | 5 | 41.1% | 1,296.0 | 1,295.2 | 100% | 0 | 435 |
| 20261209 | 8 | 52.8% | 1,296.0 | 1,295.2 | 100% | 0 | 0 |

**The wage bill is identical to the silver on all six seeds, from five adults to nine.** That is thirty-six gold a month,
every month, whatever the population. The settlement engine pays posts at the table wage whether a citizen is seated in
them or not, and this construction has a fixed number of posts, so the bill is a constant and not a labour market.

**It is fully paid everywhere, with no arrears**, including the seed whose treasury ends at exactly zero. So on this path
the honest counter and the promise coincide: there is no "paid as 35" case to measure here, because the crown pays what it
owes on every seed. That also means this harness cannot test the arrears half of his definition, which is the half that
made the old 59.7 interesting.

**The shop pays about a third of it.** Crown takings over the same thirty-six months are 443.98, 495.15, 678.21, 494.74,
618.81 and 2.40 gold: 2,733 in all, against 7,771 of wages due. The rest comes from the ruler's tax and from the
treasury the kingdom starts with. So in this kingdom the wage circuit is not funded by the shop it is meant to serve.

**Poverty tracks the number of adults, not the wage.** Nine adults gives 66.7% poor, five adults gives 22.2% and 41.1% on
two different seeds, seven gives 28.6%, eight gives 52.8%. With a constant wage bill, each extra adult divides the same
money further, and the poverty share rises with the count. That is a fact about this construction, and it is why the six
seeds disagree so widely with each other.

## What this means for the band question

The band of sixty-six to seventy-two percent was a share of a population, and in this harness the share is mostly a
function of how many adults the seeded kingdom happens to end with. That is not a lever anyone can pull: it is a
consequence of a fixed payroll and a seeded population. Measuring his band on this harness therefore measures the
population draw, not the economy.

The honest reading, stated as a limit and not a fix: **a kingdom whose wage bill does not respond to its population cannot
be asked whether its poverty share lands in a band.** The next thing to measure is not the share, it is whether the wage
bill should scale with the crew at all, which is a game-rule question and needs many seeds before it is called better or
worse.
