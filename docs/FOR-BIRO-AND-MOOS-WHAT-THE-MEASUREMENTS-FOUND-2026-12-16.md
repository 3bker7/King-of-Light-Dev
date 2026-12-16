# For Biro and Moos: what tonight's measurements found about the game's own rules

Written 16 December 2026 by Instinct, for Biro (who owns the game's files) and Moos. **Nothing in the game's files was
touched.** Everything below is a measurement taken in the model's own town simulation, plus what it implies for the game's
rules. The growth rule itself was already reported in `docs/FOR-BIRO-WHAT-STOPS-THE-KINGDOM-FROM-GROWING.md`; this file
does not repeat it, it continues from it.

## The chain, in the order it was measured

1. **The game's growth rule is the ceiling.** `processDayRolloverPeople` adds two people a day and only when satisfaction is
   at least 60, housing capacity exceeds population, and employed adults are fewer than job seats. Every construction we
   measured settled between fourteen and fifty-five people. The paid seat, not the food or the housing, was the binding
   condition.
2. **A birth rule alone does not fix it.** We built a per-person fertility rate and a kingdom-level authorisation (food,
   housing, water, and work expected fifteen years ahead). On the model's own town it refused almost nothing - the gate was
   not what stopped growth.
3. **The town holds people and very few couples.** Forty years in, one seed stood at thirty-one people with three
   households, one wife of child-bearing age, and twenty-five people living in no household at all. Another: sixty people,
   twelve households, four couples, twenty outside households.
4. **A quarter of man-years are spent in a village with no unmarried girl**, and letting a man look one village over only
   moved the block: the "no girl here" count collapsed from 294 to 2 man-years, and the "his own rule found no reason"
   count rose from 227 to 515.
5. **The man's own rule is the block, and its largest term is money.** Of every refusal, half to three quarters were "his
   month's income is under what a household of two needs" - twenty-four silver a month, which is the model's own
   subsistence figure, not a new one.
6. **That income is set by crowding.** Every man under the line cleared it when the crowding was removed from his trade;
   skill alone saved almost none of them. The crowding term is the model's own `1/(1 + 2 x share)`, where share is the
   portion of his village in his own trade, and it cuts pay by forty to sixty per cent.
7. **The crowding is what a village of five men is.** Six villages, twenty-eight men between them, one to four trades each,
   and one trade taking half to all of the men in almost every village. At five hundred people the villages carry four or
   five trades and one still takes 53 to 58 per cent of the men.

## What this implies for the game's files

**The 24-silver line.** The model's household rule needs a man's month to clear twenty-four silver before he takes a wife.
The game's own citizens do not have this rule; they have the daily two-person counter. If the game's citizens are ever to
form households the way the model's do, the same threshold applies, and it is worth checking what a game citizen's month
actually pays against it - the model's trades pay 40 to 110 silver a month at full skill, and the crowding term is what
takes a tradesman under the line.

**Settlement size.** A village of five to forty men cannot carry enough trades to keep its men above the line, and this is
not a rule that can be fixed inside the village. In the game the equivalent is the six neutral villages on the grid and the
crown's own cubes: the question is how many distinct trades a settlement of a given size can support before one trade
carries most of its men.

**Crowding and inherited trade.** A man's trade in the model is inherited from his family or learned from a mentor, and the
rest is drawn by what his ground suits. That is what puts half a village into one trade. In the game, the equivalent is how
`citizens.ts` gives a citizen a job: if it is inherited or assigned by family, the same concentration will appear as a
kingdom grows.

## Three things we tried that did not work, so nobody repeats them

1. **Listing more trades in a village.** The largest trade stayed at half the men.
2. **Making the crowding response ten times stronger.** The largest trade moved from 53 to 56 per cent and the kingdom
   ended smaller.
3. **Letting a village carry trades its ground does not suit.** The largest trade fell from 53 to 45 per cent and the
   kingdom ended smaller again.

The model had already recorded a fourth failure before tonight: letting a man take up the least crowded trade his village
carries made him switch 1,679 times in twenty years.

## One more number, and it is the one that matters most

The model was running thirteen to fifteen births and seventeen deaths per thousand people a year. A pre-industrial society
runs thirty-five to forty births and thirty to thirty-five deaths. The model was quietly dying at every size, and every
number measured before tonight inherited that. It is now set to the pre-industrial band in our own layer, and it holds at
two hundred and five hundred people. **The game's own two-people-a-day counter is a different mechanism and is unaffected
by that setting** - it is in `people.ts`, and it is Biro's.

## The question we cannot answer from here

**Will settlements grow in the real game, or is there a market and a road that lets a man work a trade his own ground does
not carry?** Every measurement above says a settlement of a few dozen people cannot keep its men above the household line by
its own trades. If the game has markets, roads, trade offices or a crown that can build them, a settlement could carry more
work than its ground supports, and the ceiling moves. If it does not, the ceiling is settlement size, and no rule about
births will move it.

That is the question for Biro and Moos, and it is the one that decides what the next version of the model should be.

## A third question, added 16 December after the politics measurement

In our own politics layer a challenge to the throne needs two things at once: the great houses' loyalty under 0.45, and
the powerful holding more than 45 per cent of the land, held for three years running. Measured over sixty years on twelve
seeds, loyalty does fall - as low as 0.32 - but the land never concentrates at the same time, so **no crown is challenged
in sixty years, on any seed**. We did not speed up land concentration in our layer to make the test pass; that would be
tuning to the result, and land is in the game's files anyway.

So, for Biro and Moos: **does land concentrate in the real game fast enough that a challenge to the throne is possible
inside one king's lifetime?** If it does, our politics layer is waiting on a fact the game already has. If it does not, then
either the challenge needs a condition other than land, or the horizon over which a throne is lost is longer than the sixty
years we measured.

