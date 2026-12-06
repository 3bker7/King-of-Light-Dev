# The daily advisor — patch and evidence

`dailyAdvisor.ts` is the note itself: a pure function over records the game already keeps - the day-stamped ledger,
the treasury, arrears, the hunger flag, arrivals, and the month's books. Every line carries a `fact` string with the
number it rests on, so a reader can check it and nothing can be invented.

`day-wrap.patch` is my attempt to call it at the day wrap inside the game reducer, storing the note on the state. It
compiles and runs, but the note never reached the state in my tests: the reducer returns the state from more than one
branch and my one insertion point is not the one the tick path takes. I am handing over the function and the evidence,
not a half-wired call. The integration is one call wherever the day is drawn - no new saved field, no migration,
because the note is derived.

## What was measured

Before, on the frozen kingdom, thirty-six months: the advisor briefing fires once per month boundary - 36 notes over
1,080 days, 3.3 per cent of days - with 285 lines, 37 of them critical, and none empty.

After, on the game's own day path, 90 days ticked one by one: the note was computed for 90 of 90 days, none empty, and
81 of the 90 carried a real event line (money moved, arrears standing, hunger, or the month's unmet food). Sample from
an inert kingdom: "no money moved today; the treasury holds 1674 gold" - which is true, and is what an inert kingdom
deserves to hear.

The limit, stated: the after was measured by computing the note at every day, not by reading it back off the saved
state, because the wiring is not done. The note's content is measured; its delivery to the screen is not.
