# Patch for whoever owns the game tree: an empty post should pay nothing

**What is wrong.** The daily wage settlement pays every unheld crown post at the table wage, as if a citizen were standing
in it. Its own comment calls this board condition C2, so it was a decision once; what it does in the model is pay the
crown's payroll for work nobody did. This is a defect, not a rule, and it is the kind that hides: in the trading kingdom it
costs twenty-four gold over thirty-six months and nobody would notice.

**Where.** `src/game/wageSettlement.ts`, inside `settleDailyWageDay`, the loop over `unheldSlots` just before
`settleEntitlements` is called.

**The change, four lines.** Replace the loop body that pushes an entitlement for each unheld slot with nothing: do not
create entitlements for slots nobody holds. Keep the count (`unheldSlots` is already returned in the result and reported),
so the ledger still says how many posts stood empty. Nothing else changes: the crew loop, the arrears pool, the tax
withholding and the grants are untouched.

**What it does, measured on the six certification seeds, thirty-six months, daily path:**

| seed | wages due before | after | wages paid before | after | poverty before | after |
|---|---|---|---|---|---|---|
| 11 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 22.2% | 22.2% |
| 42 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 66.7% | 66.7% |
| 101 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 28.6% | 28.6% |
| 4242 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 33.3% | 33.3% |
| 7777 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 41.1% | 41.1% |
| 20261209 | 1,296.0 | 1,272.0 | 1,295.2 | 1,272.0 | 52.8% | 52.8% |

The bill falls by twenty-four gold, 1.9 per cent, which is the days at the start before citizens take their posts: about
sixty post-days at forty silver each. Poverty does not move on a single seed. Direction proved both ways: a filled post
pays in both versions, an empty one pays nothing after the change.

**Where it would matter more.** A kingdom with posts it cannot fill, which is any kingdom whose population falls. The
trading kingdom always fills its three, so this patch is nearly invisible there and would not be in a larger, emptier
kingdom. That case is not measured here and should not be claimed.

**One thing this patch does not fix**, and it is bigger: the number of posts does not follow the economy or the population.
It is fixed by the construction. With a fixed post count the poverty share is close to adults minus posts over adults, so
adding two posts to my own construction took poverty from 36.3 to 16.4 per cent on thirty seeds without touching the
economy at all. Whether posts should follow the economy is a game rule, not a defect, and it needs sixty to a hundred seeds
before it is called better or worse.
