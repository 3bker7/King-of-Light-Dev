# Debt against household wealth: is it a channel? (measured, two seeds)

Question left open by the arrears patch (`patches/balance-sheet-arrears/`): the engine counts a person's debt against household wealth. Does that do anything once the patch writes unpaid tax into the debt field? Measurement and code reading only; no game file touched.

## What reads household wealth (code reading, source files in this repo)
- Household wealth is cash plus land at the land price plus capital, minus debt (`EconomyWorld.ts` line 301).
- It is read in three places, all reports of inequality: the wealth Gini in the economy's yearly summary (`Economy.ts` line 259), the same figure in the kingdom's report (`KingdomEconomy.ts` line 1395), and two confirmation metrics (`EconomyConfirm.ts` lines 65 and 69).
- The one place that decides something from wealth, the ranking of who marries whom (`KingdomEconomy.ts` line 1260), builds its own figure from cash, land and capital and leaves debt out.
- Debt is written nowhere else in the engine except to set it to zero when a person is born; the arrears patch is the first thing that writes it. The only other use of the word is in the war file, which has its own state.
So debt against wealth is wired into reports only, not into any decision.

## How big it is (the patched engine, old side, 600 years)
| Seed | Peak arrears | Year of peak | Largest arrears as a share of cash held | Year | Mean share over 600 years |
| --- | --- | --- | --- | --- | --- |
| 7 | 358 | 489 | 1.01% | 79 | 0.033% |
| 4242 | 332 | 456 | 0.99% | 120 | 0.027% |
(Cash held is the whole purse in the log. Seed 4242's arrears column was missing from the earlier log, so it was re-run to 600 in a scratch copy for this measurement. That re-run does not carry the age fix; it affects the political reading, not this ratio, but I have not verified that.)

## Reading
- Before: "debt counting against household wealth is still to be measured" (arrears patch note) and a peak of 358 on seed 7 with the 20 percent difference in the patched run attributed to a systematic channel.
- After: debt counted against wealth is not that channel. It reaches no decision, and it is at most about 1 percent of the cash held in either seed (mean under 0.04 percent). Whatever caused the difference in the patched run is the carried unpaid tax changing what is collected, not debt counted against wealth.
- Moves no figure Ahmed already has. It narrows the arrears note's open question to the collection effect.

## Limits
Two seeds, one side, to year 600. Code reading is for this working copy. I did not run a variant with debt removed from the wealth figure, since no decision reads it.
