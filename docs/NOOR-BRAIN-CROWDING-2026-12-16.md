# The block is crowding: every man under the line would clear it if his trade were not full

16 December 2026. Fourth measurement in the chain from `docs/NOOR-BRAIN-FORMATION-2026-12-16.md`. The last one ended on a
number - a man needs twenty-four silver a month before he has a reason for a household - and this one asks what that
number is made of.

## What was read

`economy/EconomyLivelihood.ts` takes a man's month's pay apart into the four terms the model actually multiplies: his
trade's pay, his skill, whether the trade suits his ground, his body, and how crowded the trade is where he stands
(`1/(1+2 x crowd)`, crowd being the share of his village in his own trade). It restates `Life.livelihoodOf` rather than
approximating it, and the test pins the two together on a known value. For each man it also asks what single change would
clear the line: full skill, no crowding, both, or neither.

## What it found

`runKingdom`, forty people, hardship on, the line at twenty-four silver:

| run | men of marrying age | median month | under the line | clear on skill alone | clear on crowding alone | clear with both | neither |
|---|---|---|---|---|---|---|---|
| 40y, seed 7 | 3 | 13 | 3 | 0 | 3 | 3 | 0 |
| 40y, seed 3 | 12 | 32 | 4 | 2 | 4 | 4 | 0 |
| 40y, seed 11 | 2 | 31 | 1 | 0 | 1 | 1 | 0 |
| 100y, seed 3 | 4 | 38 | 1 | 0 | 1 | 1 | 0 |

Every man under the line clears it when the crowding is removed. Skill alone saves almost none of them: the men under the
line are not unskilled - their median skill in the earlier reading was 0.75 - they are skilled men in a trade their village
is already full of.

## What it means

The trade table is not the problem and the men's skill is not the problem. The problem is that a village of twenty or thirty
men cannot support the division of labour it needs: nearly every man in it is in one or two trades, the crowding term cuts
his pay by forty to sixty per cent, and he falls under the line a household needs. A kingdom of villages that small will
not form households however good its trades are.

That points at three candidate answers, and they are different enough to be worth measuring apart:

1. **More trades per village** - a village that carries six trades instead of two has a sixth of the crowding at the same
   size.
2. **Bigger villages** - the same number of trades over more men is the same problem; more men over the same trades is
   worse. Size only helps if it brings trades with it.
3. **Movement between villages** - already partly there, and already measured as not enough on its own.

The next measurement is the first: how many trades each village actually carries, and what would give it one more.
