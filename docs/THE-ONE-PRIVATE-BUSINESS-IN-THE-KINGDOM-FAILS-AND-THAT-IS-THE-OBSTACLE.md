# The one private business in the kingdom fails, and that is the obstacle

Measured today on the trading kingdom, daily pay path, thirty-six months, seeds 4242 and 11.

## What happens

| month | seed 4242 | seed 11 |
|---|---|---|
| 1 | shop built, two private employees | shop built, two private employees |
| 6 | **shop's theme cleared** | shop trading |
| 12 | owner gone | shop trading |
| 18 | no private employer | **shop's theme cleared** |
| 24 onward | no private employer, owner gone | no private employer, owner gone |

The private shop is not removed by the world-placement sanitiser, which was my first guess: I rebuilt it on empty cubes
that touch the kingdom's own land so the connectivity pass would keep it, and it still went. The path that clears it is the
insolvency wind-up in `insolvency.ts`: the building's theme is cleared, its books reset, its workers released, and its
owner loses the business and carries a job-lost memory. It happens at month six on one seed and month eighteen on the other.

## Why it matters more than the poverty numbers

**Every economy question in this kingdom waits on a private employer that survives a run.** With the crown as the only
employer, the number of posts is fixed at three, and the poverty share is adults minus three over adults. That is what the
band question was measuring, and it is what the two rejections today were judged against.

## What is not established yet

**Why the shop becomes insolvent is not measured.** Two candidates and no evidence between them: it is stocked once at the
start and never restocked, so it may simply run out of goods and stop selling; or it may have customers who cannot afford
it, or no customers at all. The next measurement is the shop's sales and stock month by month up to the wind-up, which
tells those apart. Until then this note says only what was observed: the business fails, and when.

A new harness file carries the adjacency fix and the same honest counter, so the run can be repeated:
`sandbox-tests/chain5-trading-kingdom-private.ts`. It is a new file; nothing existing was touched.
