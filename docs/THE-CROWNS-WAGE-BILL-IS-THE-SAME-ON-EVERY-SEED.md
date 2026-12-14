# Correction and the defect, measured: it is three fixed posts, not empty posts being paid

Two corrections to what this note first said, both measured after it was written.

**1. The constant bill is three fixed posts, not empty posts being paid.** In every one of the six runs the crown pays
exactly three workers and no post is unheld at the end, whatever the adult count. The bill is three posts at twelve gold a
month, thirty-six a month, for thirty-six months: 1,296 gold. So the reason the bill does not follow the population is
that the kingdom has three posts, not that empty ones are paid.

**2. The empty-post payment is a real defect and it is small here.** The settlement engine pays a post at the table wage
whether a citizen is seated in it or not (its own comment calls this board condition C2). Removed in a scratch copy of the
tree in `/tmp`, the same six runs give:

| seed | due before | due after | paid before | paid after | poverty before | poverty after |
|---|---|---|---|---|---|---|
| 11 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 22.2% | 22.2% |
| 42 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 66.7% | 66.7% |
| 101 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 28.6% | 28.6% |
| 4242 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 33.3% | 33.3% |
| 7777 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 41.1% | 41.1% |
| 20261209 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 52.8% | 52.8% |

The bill falls by twenty-four gold over thirty-six months, 1.9 per cent, and poverty does not move on a single seed. The
twenty-four gold is the days at the start before citizens take their posts: about sixty post-days, which at forty silver a
post-day is twenty-four gold. Direction is proved on the six certification seeds: with empty posts paid the bill is 1,296,
with them unpaid 1,272, and every filled post pays in both. The defect does not show up later in this kingdom because its
three posts are always filled once the kingdom has five or more adults.

**It cannot be fixed from here.** The line is in `src/game/wageSettlement.ts`, which is the mirrored game tree: read, run
and measure only, never edited in place. The change is a patch for whoever owns that tree, and it is four lines: skip the
unheld-slot entitlements instead of settling them at the table wage.

# The limit that matters more than these numbers

**This harness cannot express an unpaid wage.** On the daily path the crown's settlement pays its dues on all six seeds,
with no arrears on any of them, including the seed whose treasury ends at exactly zero. So the poverty figure this harness
produces is a figure for a kingdom that always pays what it promises, and the half of his definition that made the old
59.7 interesting, a wage of a hundred paid as thirty-five counting as thirty-five, cannot be tested here at all. Anyone
reading a poverty number off this harness should know that first: it is the promise-kept case, and it is not evidence
about a kingdom in arrears.

# What the poverty share actually is in this kingdom

Three paid posts against five to nine adults. The share of adults holding no crown post is 40, 67, 57, 50, 40 and 62 per
cent, and the poverty share is 22.2, 66.7, 28.6, 33.3, 41.1 and 52.8 per cent on the same seeds. The two move together,
and the difference between them is what a household with a wage manages to keep above the line.

That is the weakest point in the model as it stands: **nobody but the crown hires in this kingdom.** The poverty share is
close to arithmetic, adults minus three over adults, and no measurement of a wage rule or a tax band can be trusted until
there is a private employer in it. The next measurement is the count of private employers against adults over a run, not
another poverty figure.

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
