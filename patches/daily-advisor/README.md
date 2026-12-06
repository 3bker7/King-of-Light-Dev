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

## Second attempt at the wiring, and what it showed

I tried a second insertion point in the reducer's returned state (there are two returns that carry the monthly briefing).
The note is computed at every day wrap - verified by a print inside the block, once per day, with the function present -
and still did not appear on the returned state. So the state the tick hands back is assembled from a path my two
insertion points do not cover.

That is a job for someone who owns the tick path, or for Biro's side, and it is one call. What is proven here is the
note's content: 90 of 90 days, none empty, 81 with a real event line, every line carrying its own number.

## The wiring that works (third attempt, proven)

Two earlier insertion points inside the day-wrap code of `gameReducerInner` computed the
note but the note never came back on the returned state: that function has several
returns and the tick path does not go through the ones that were patched.

The wiring that works is outside `gameReducerInner`, in `gameReducer` itself, the wrapper
that every action already passes through. It already post-processes the result for
kings coin accrual. The note is attached there, on the same condition the game uses to
know a day was drawn (the day number changed):

    src/game/gameState.ts, function `gameReducer`, line 1937 -> day-wrap.patch
    src/game/types.ts, `export interface GameState`, line 2113 -> state-type.patch
    src/game/gameState.ts, import line 319 -> the same day-wrap.patch file
    src/game/dailyAdvisor.ts (new file) -> dailyAdvisor.ts.txt (rename to dailyAdvisor.ts when copying into src/game/; the .txt keeps the game type-check from reading the patch copy)

Proof, run on this machine with the real day path (`sandbox-tests/daily-advisor-proof.ts`:
a fresh kingdom ticked a minute at a time, the state read back from the reducer's own
return value): 34 consecutive days, a note present on all 34, none empty. Real lines from
the state, not from the code: day 11 read "لا حركة مال اليوم. الخزينة عند 1674 ذهب." plus
"الجوع قائم في المملكة اليوم — الرفوف لا تكفي." plus "1 في الطريق إلى المملكة."; day 12
and 13 the same hunger line. A separate 90-day run of the function alone gave 90/90 days
with a note, 81 carrying a real event line, none empty.

No screenshot of the note on screen: the game was not rendered in a browser here. The
proof above is the reducer's returned state, which is what the screen reads.

## Showing it on screen

`advisor-overlay.patch` adds the note to the top of the advisor's briefing tab
(`src/components/AdvisorOverlay.tsx`), one line per fact, colour by severity. Without it the
state carries the note but nothing draws it. This patch was checked by the type checker and
by applying it to a clean copy of the repo; it was NOT looked at in a browser here, so
nobody has seen it on screen yet. That is the one piece of this still unproven.

The game type check (`tsc --noEmit`) reports no errors from any of these patches. It does
report errors that were already in the repo before tonight (`Dialogue.ts` line 242,
`tests/action-notifications-test.ts` importing a `../repo/...` path that does not exist here).

## The one-line check for Biro, on screen

Open the advisor, stay on the briefing tab, and look at the top: the note should sit above
the
monthly treasury box, one line per fact, red for a critical line and amber for a warning.
The single check: does a line of the note appear above "ميزان الخزنة هذا الشهر", with the
day number in its heading, and does the monthly box below still look untouched.

## Why I could not take that screenshot here

The game does not render in this environment. I ran the app two ways, the development
server and a production build served as static files, in a headless Chrome, and both stop
before any screen appears: the page stays empty and the first error is a React hook call
returning null inside the app's own root component, `src/App.tsx` at line 112, reading
`useRef`. There is one copy of React in the tree (19.3.1) and one in the built bundle, so
this is not two Reacts fighting; clearing the build cache changed nothing. Everything else
about the app builds clean. So the failure is in this copy's own front end, not in the
advisor patches, and I did not go further into it because it is not my file to change.
