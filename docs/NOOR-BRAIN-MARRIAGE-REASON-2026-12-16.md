# What stops a man from wanting a household: his income, before anything else

16 December 2026. Third measurement in the chain that began with the town holding very few couples
(`docs/NOOR-BRAIN-FORMATION-2026-12-16.md`), continued with the village shortage
(`docs/NOOR-BRAIN-WIFE-SEARCH-NOTE-2026-12-16.md`), and ends here at the man's own rule.

## What was counted

The 'household' case of `decideMove` in `Movement.ts` refuses a man for one of six reasons, and until now they were
invisible: the rule returned "stay" and nothing said why. `whyNoHousehold(L)` now names the reason, `decideMove` returns
through it so the count and the decision cannot disagree, and the town counts each one.

## What it found

`runKingdom`, forty people, a hundred years, hardship on:

| reason | seed 7 | seed 3 | seed 11 |
|---|---|---|---|
| his month's income is under what a household of two needs | 131 | 209 | 240 |
| he could carry a household but did not go to ask this year | 91 | 137 | 71 |
| he still lives in his father's house | 5 | 53 | 14 |
| marriages formed | 6 | 18 | 1 |

Two of these six reasons account for almost all of it, and neither is the one the earlier measurements pointed at.

**The income threshold is the largest block.** A man whose month's livelihood is under twenty-four silver has no reason to
take a wife, and that is the single most common state: half to three quarters of every refusal.

**The second is not a refusal at all.** Even a man who could carry a household only goes to ask in one year in five - the
rule gives him a twenty per cent chance a year. That is a rule about how often a man acts, not about whether he can.

**The father's house is small here**, five to fifty-three man-years, though it is the one that would matter most in a town
where men married later.

## What it means for the capacity work

The question "what must the economy supply for a kingdom to grow" now has a number attached to it: a man needs a month's
livelihood of at least twenty-four silver before he has a reason to take a wife. Everything else - food, housing, work -
matters through that threshold and through the household's ability to keep itself afterwards.

That is the next measurement, and it is the first one that is about the economy rather than about marriage: how many men of
marrying age stand below twenty-four a month, and what moves them above it.

## The patch

`docs/NOOR-BRAIN-KINGDOM-MEASUREMENTS-2026-12-16.patch` takes the repository's `Kingdom.ts` and `Movement.ts` to the fully
instrumented version: the marriage counters, the wife-search option and the named reasons. It supersedes the two earlier
patch files, which remain as the record of how the counters were built. It was checked with `git apply` against clean
copies of both files and produces files identical to the ones measured.
