# Who owns the workshop, and whether it ever changes hands

A household with a workshop in it holds three to six times the median household (the note before this
one). So the next question is who those households are, and whether a workshop stays with a family when
its owner dies. This note answers the first and finds that the second cannot be answered inside the game
as it runs, for a reason worth writing down.

## How this was measured

The economy was run for 120 years in the mode the game actually uses (nobody dies inside the economy;
deaths belong to the people living in the town outside it), seeds 5 and 13, once with the kingdom
unchanged and once with families allowed to sell ground back to the crown. A scratch copy of the economy
counted, at the end of every year: workshops with no owner, workshops per owning household, the age of
each owner, and two running totals, one for each time a workshop passed to an heir and one for each time
it was left with nobody. Nothing in the model was changed except those counters; the numbers are the
model's own.

## What it found

| year 120 | workshops | households owning one | owning 1 | owning 2 | owning 3 or more | median owner age | owners past 60 |
|---|---|---|---|---|---|---|---|
| seed 5 unchanged | 165 | 49 | 31 | 9 | 9 | 44 | 39 |
| seed 5, sale allowed | 240 | 65 | 38 | 12 | 15 | 40 | 57 |
| seed 13 unchanged | 110 | 48 | 32 | 7 | 9 | 42 | 19 |
| seed 13, sale allowed | 165 | 64 | 39 | 8 | 17 | 42 | 27 |

Three things follow.

**No workshop ever changes hands.** Both running totals stayed at zero for the whole 120 years, on every
run: no workshop was ever passed to an heir and none was ever left with nobody. That is not because the
rule is missing. The rule exists and is explicit: when an owner dies the workshop goes to the eldest
adult still in that household, and if there is no adult it is left ownerless. It never fires because
nobody dies inside the economy. Every workshop standing at year 120 is still held by the person who
opened it.

**Ownership arrives only one way: by opening a workshop.** Every owner in the table met the cash bar and
the skill bar and opened their own. The number of owning households rises from 1 at year 30 to 49 at year
120 on seed 5, and from 0 to 48 on seed 13, and every one of those is a founding.

**The owners are a concentrated group already.** Between a third and a half of owning households hold
more than one workshop (18 of 49 and 16 of 48 unchanged; 27 of 65 and 25 of 64 with the door open), and
the typical owner is in his forties. So the door does not spread ownership out thinly; it produces a
layer of households that each hold several.

## What this means, and what it does not

It means the game cannot yet show whether a workshop stays in a family across generations. The question
is not answered by these runs; it is out of reach of the game as it is wired. Deaths happen to the people
in the town, the economy's shadow stops at 120 years, and the handover rule sits inside the shadow. That
is a third face of the same 120-year limit already reported: it does not only hide the long swings, it
hides the one rule that would decide whether the owning class is hereditary.

The concentration figures above are a design consequence, not a measured balance result: workshops can
only be opened by someone who already has the coin, and one household can hold several. Whether that is
the intended shape is a choice, and it is the owner's, not mine. Nothing here was tuned.

The counters for heirs and for ownerless workshops are zero because nobody died, not because the rule is
untested. They will read non-zero the first year the economy is run with real deaths in it.
