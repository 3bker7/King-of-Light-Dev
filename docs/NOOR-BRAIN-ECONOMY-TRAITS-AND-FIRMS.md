# The traits and the five hundred firms

New files only: nothing in the kingdom layer was edited. The firm layer is an overlay. It reads the kingdom's world each
year and never writes back into it.

| what | where |
|---|---|
| the fourteen traits | `src/ai/noor-brain/economy/EconomyTraits.ts` |
| every number the firm layer adds, with its source | `src/ai/noor-brain/economy/EconomyFirmParams.ts` |
| the firm layer: founding, books, decisions, succession, closing | `src/ai/noor-brain/economy/EconomyFirms.ts` |
| the dossiers, the index and the summary | `src/ai/noor-brain/economy/EconomyFirmReport.ts` |
| recording a thousand years of the kingdom for the firms to read | `src/ai/noor-brain/economy/EconomyWorldTape.ts` |
| the traits checks | `tests/noor-brain-economy-traits-test.ts` |
| the firm checks | `tests/noor-brain-economy-firms-test.ts` |
| recording a long tape in chunks | `tests/noor-brain-economy-firms-tape.ts` |

## 1. The traits

A man's traits are made from three things and nothing else: what the world made of him (the engine's own thrift, risk,
industry and ability, the class and town he was born into, his schooling, how hungry his boyhood was, the trade his
father followed), whose son he is (the engine's own `inherit_trait`, 0.55), and his temperament, a fixed number per
person that is the same every time the model runs.

Nothing in a decision is random. Two men in the same seat differ only because their traits differ, and the checks show
it by changing one trait and nothing else.

**The hash had to be built, not translated.** The reference fixes a person's temperament with
`hashlib.blake2b(data, digest_size=8)`. Node's own hash cannot produce it: a truncated blake2b-512 is a different
function from blake2b-64, because the digest length sits inside the hash's parameter block. So blake2b-64 is implemented
here, and it is checked against values the reference itself printed - five keys of `unit()`, the temperament of one man
on all fourteen traits, and the inverse normal at seven probabilities, including both tails. They come back identical
to the last bit, not close.

**The formation table** is 22 lines, each tagged with its source. Four are the engine's own values (thrift to patience,
risk to risk, industry to conscientiousness, ability to ability). Eighteen are authored, and every one of them names
the simulation that would settle it; the reference left fourteen of them without a test, and those fourteen have one
here. The figures the research does fix are used as the research gives them and named as such: earnings per standard
deviation of the Big Five (Vella 2024), patience and saving (Falk et al. 2018), perceived against actual intelligence in
emerging as a leader (0.60 against 0.27), power not rewiring a man (Many Labs 3), and the trust game's 60% sent and 34%
returned.

**What the checks say** (17 of them, all green):

- the hash, the temperament, the inverse normal and three formed people, one of them a son, are the reference's own
  numbers to the bit;
- the same key forms the same man; two people of one origin differ;
- origin moves traits: over two hundred people each, the schooled town-born average 0.84 of openness against 0.09 for
  the unschooled of the land;
- a son carries about half his father's greed: father -0.19, mean son -0.09, expected about -0.10;
- temperament is standard normal: mean 0.02, spread 1.02 over four thousand people;
- power does not rewire a man: no code path changes a trait because of a seat, and `at(age)` depends on age only;
- maturation moves exactly the three traits the research names (conscientiousness, neuroticism, power) between 20 and
  40, and nothing else;
- the three research transfers the firm layer leans on hold: a more conscientious man runs a firm slightly better, a
  board sees forcefulness as well as ability, and patience raises the odds of having saved (0.307 against the 0.267
  baseline).

## 2. The firm layer

Five hundred firms over a thousand years. Founders are townsmen the kingdom itself produced; leaders are made by the
traits module out of the same world.

- **Founding.** Each year the tape offers the townsmen who could have opened a workshop. Each is scored: trait pulls
  (risk, need for achievement, openness, locus, extraversion, patience), his own stake against the entry cost, the market
  he sees, and a windfall term when his inheritance is at least twice an entry cost. Above the threshold he opens, and
  the log keeps the terms that decided it.
- **The kind of venture.** The reference computes situation terms for each kind and then filters them out, leaving the
  trait sum plus the engine's own rule (a townsman with skill and cash opens a trading house, one with little skill a
  service house, everyone else a workshop). That is reproduced as it stands, and said here rather than tidied away.
- **Every year.** A leader may take up a better method, buy a patron, sell abroad, hide half his tax or pay it, and the
  crown takes its levy, extorts where property is not held, and the man gives to the poor by his piety. Each decision
  is a score whose three largest terms are written into the log with the decision. Production is the engine's own form,
  with the man at the head shifting output by the earnings-per-standard-deviation figures.
- **Luck is keyed, never drawn at decision time.** Fire, a lost cargo, a leader's death, a caught tax cheat, a grown son
  existing: each is a hash of (seed, firm key, year, kind). Two firms given the same key meet the same luck, which is
  how two men can be put in one seat.
- **Succession.** On death or retirement the firm goes to a grown son or to the best of three outside candidates, chosen
  by the old leader's piety, agreeableness and hunger for power, with the son's selection score against the best
  outsider's. A death passes the firm to the son with no choice in it, as the reference has it.
- **Closing.** Insolvency under 0.3 of capital, or as many losing years as the leader's patience, locus and neuroticism
  allow (one to five).
- **The ceiling.** The tracked firms may hold at most half the capital of all the kingdom's firms in a year; what the
  market cannot absorb stays as cash in the firm and equity is unchanged.

## 3. The same numbers, on the reference's own world

The reference's own thousand-year tape is in the repository as a fixture (the B3 soil world: soil depletion 0.03,
recovery 0.005), together with its own index of the five hundred firms. Running this port on that tape reproduces the
reference's index **cell for cell: all 500 firms, all fifteen columns, no differences**. Everything the brief asked to
match matches:

| | reference | this port |
|---|---|---|
| firms founded, and the last founding year | 500, year 591 | 500, year 591 |
| survival at 1, 5, 10, 25, 50, 100 years | 96.4, 72.6, 53.0, 10.6, 1.8, 0.0% | the same |
| successions, and how many to a son | 229, 77 | 229, 77 |
| years the capital ceiling bound | 248 | 248 |
| workshops, trading houses, service houses | 100, 385, 15 | 100, 385, 15 |
| founders from nothing, from family money | 215, 285 | 215, 285 |
| outcomes: lost, grew, surpassed itself | 260, 165, 75 | 260, 165, 75 |
| biggest house | F352, peak capital 17,213 | F352, 17,213.11 |
| its best leader | Intef 1fb, 4.97 points a year above his trade | the same |
| recorded acts | 10,105 | 10,105 |
| firm-years measured | 6,604 | 6,604 |
| the man's share of the spread | 37.8% firm, 9.8% leader beyond it | the same |

**What "the share of the spread" means**, since the number is quoted in several places and was not defined before now.
For every leader-year, take the return on equity, clip it to plus or minus one, and subtract the benchmark for that
firm's sector and that year: what is left is the leader's excess return. The spread is the variance of that excess. It is
then split two ways - between firms, and between leaders - and each share is corrected for the number of groups it is
estimated from, because a group with few members explains more variance by accident than it deserves. "Firm" is the
corrected share of the spread that firm identity explains. "Leader beyond it" is the corrected leader share minus the firm
share: the extra a particular man explains over his own firm's average. Both are shares of one variance, so they need not
sum to one, and a negative number would mean the grouping explains less than chance.

The checks behind that table, 23 of them, all green: the same man in the same seat meets the same history, trait for
trait; two opposite men in that seat part (sixteen recorded decisions against fifteen); eleven of the thirteen traits
the check varies move something in that seat over a hundred and twenty years, and the two that do not - trust and locus -
are named rather than left out. The fourteenth trait, ability, is not varied there because it is the seat's own skill
rather than a character trait: the check that varies character holds ability fixed on purpose. no firm's know-how ever passes the kingdom's tech, on all 6,604 firm-years; every firm's books
close to a part in ten billion; every firm's file runs from its founding to its closing or the end; every recorded act
names who, why and what; the run is deterministic; the placebo, with every leader the average man, is checked beside
the real one; and the index matches the reference's own file cell for cell.

One difference in the rendering, stated rather than smoothed: the dossiers print a decision's numbers as compact JSON
where the reference prints them with spaces, and a whole-number float prints as 0 where the reference prints 0.0. The
numbers themselves are the same; only the spacing differs. The index, which is the machine-readable record, matches
exactly.

## 4. Our own kingdom's tape

The recorder runs this repository's own kingdom - brakes on, culture and schooling emerging, the line of rulers on, the
B3 soil settings - and records, year by year, the world a firm meets plus a trait-blind sample of forty townsmen who
could have opened a workshop. It is resumable: a snapshot every five years means a recording cut short by the machine's
time limit costs five years, and years already in the file are never recorded twice. **The thousand years are recorded
in full**, and the numbers below are the firms' run on that whole world.

That world is not the reference's. The two kingdoms part company at about year 45 (see the brakes document), so the
firms founded on our tape are not the reference's five hundred. On our thousand years:

| | our tape, 1,000 years |
|---|---|
| firms founded, last founding year | 500, year 615 |
| survival at 1, 5, 10, 25, 50, 100 years | 98.0, 75.4, 50.4, 11.4, 2.4, 0.0% |
| successions, of which to a son | 242, 70 |
| years the capital ceiling bound | 275 |
| alive at the end | 0 |
| founders from nothing | 195 |
| firm-years measured | 6,822 |
| the man's share of the spread | 31.1% firm, 9.6% leader beyond it |

The shape is the reference's: firms die young, the few that live grow large, most of the spread is the firm rather than
the man, and the men still add about a tenth beyond it. The levels differ because the world differs. One difference
worth naming: this kingdom's people rise to 458,291 by year 575 and fall back to 337,773 by year 1,000, so the last
firms found their markets in a shrinking country, and the firms that survived the end of the run are none.

## 5. Sweeping the authored numbers

Eight runs on the reference's tape, moving one authored choice at a time. The point is not to find a setting that looks
good; it is to show how much of the result rests on each choice and in which direction.

| variant | firms | last founded | alive at the end | survival at 10 y | at 25 y | years at the capital ceiling | from nothing | successions | firm share of the spread | leader beyond it |
|---|---|---|---|---|---|---|---|---|---|---|
| base, every number as registered | 500 | 591 | 0 | 53.0% | 10.6% | 248 | 215 | 229 | 37.8% | 9.8% |
| trait pull 0.15 (weak character) | 500 | 590 | 0 | 50.4% | 10.0% | 228 | 225 | 224 | | |
| trait pull 0.70 (strong character) | 500 | 595 | 0 | 53.2% | 9.6% | 217 | 217 | 222 | | |
| founders endowed at a quarter | 500 | 589 | 0 | 50.8% | 7.2% | 170 | 172 | 200 | | |
| no world market | 500 | 591 | 0 | 48.2% | 7.0% | 172 | 215 | 193 | | |
| labour choice on | 500 | 591 | 39 | 92.6% | 84.8% | 970 | 215 | 5,017 | | |
| placebo: every leader the average man | 500 | 582 | 0 | 40.4% | 0.6% | 59 | 443 | 161 | 10.3% | 3.6% |
| cohort capped at 250 firms | 250 | 341 | 0 | 55.6% | 13.6% | 220 | 84 | 114 | | |

What the sweeps say, plainly:

- **The character numbers are not doing the work.** Taking the trait pull from 0.15 to 0.70 moves survival at ten years
  by less than three points and the ceiling years by a tenth. Anyone claiming the traits explain this world would be
  overclaiming; they tilt decisions, and the world decides.
- **The placebo is the honest baseline, and it is much weaker.** With every leader the average man, survival at ten
  years falls from 53.0% to 40.4% and at twenty-five from 10.6% to 0.6%; the firm's share of the spread falls from
  37.8% to 10.3% and the leader's beyond it from 9.8% to 3.6%. So the men do matter - about a quarter of the spread is
  the man rather than the house - but a real leader is worth more than an average one mostly by keeping the firm alive.
- **Founders' endowments and the world market are load-bearing.** Cutting the endowment to a quarter, or switching the
  foreign market off, costs about a third of the firms that would have reached twenty-five years. These are the two
  authored numbers with the most leverage, and they are named as authored.
- **Labour choice is not a knob, it is a different world.** With it on, firms stop closing (92.6% alive at ten years),
  the ceiling binds almost every year, and there are 5,017 successions against 229. That is not a better result; it says
  the closing rule and the hiring rule interact so strongly that they cannot be swept independently. The reference has
  the same option and does not use it; it is off by default here for that reason, and this is the measurement that says
  why.

## 6. What is authored, and what is not

Fifty-three numbers in the firm layer are registered with their source: research (a figure from the distilled research,
not source-checked by us), derived (arithmetic on one), engine (read from the kingdom layer at run time) or authored
(chosen by hand, with the test that would settle it). The registry prints in full at the end of every summary the layer
writes, so a reader never has to take a number on trust.

The largest authored choices, named: the trait pull (0.35 score units per standard deviation), the founding threshold,
the cap of 500 firms with at most one founding a year, the world-market index abroad (persistence 0.90, spread 0.10,
export premium 1.15), the cost and horizon of taking up a better method, the patron's price and gain, the chances of
being caught hiding tax under each kind of king, and the thresholds that sort a firm's story into lost, stayed, grew and
surpassed itself. Every one of them says which sweep would overturn it, and the sweeps above are those measurements.

The research figures are checks, not inputs: survival against the BLS establishment figures (the model's firms outlive
the research's at one, five and ten years and die faster from twenty-five), the 62% family-transfer figure (an outcome
here, not an input), and the CEO variance range (8.7% to 17.7%, one contested 38.5%). Nothing was moved toward any of
them.

## 7. What this does not say

- It does not say a real firm would do this. The world it reads is a model's world, and the mechanisms it uses are
  mechanisms, not measured history.
- It cannot give the founders a father's trade: the kingdom keeps no parentage for the men it makes, so a founder's
  family trade is recorded as unknown. Sons of firm leaders do carry their father's traits and trade.
- It has no named towns, one urban flag; firms sit "in town".
- It has no world market of its own: the demand index abroad is authored here.
- Its leaders are made from the world they were born into and the temperament they were given, and the checks can show
  that the traits move decisions, not that this is how a man's character really forms.
- The thousand-year recording of our own kingdom stands at 575 years. It resumes from its own snapshot and will be
  finished; until then the numbers in section 4 are a 575-year run and are labelled as one.

## 8. Making the run answerable

An outside analysis of this work asked for one thing above all: not more behaviour, but observability. For any firm the
model should be able to say why it survived, why it grew, why it failed, how much came from the leader, how much from the
starting position, and which constraint changed the answer. The diagnostics module does that on a finished run, and its
eleven checks are green. On the reference's thousand-year world:

- **Why firms die.** Of 500 closings, 9 ran out of capital and **491 ran out of patience**. The insolvency rule is
  almost never the thing that closes a firm; the losing-year tolerance, which the leader's own patience, locus and
  neuroticism set between one and five years, is what closes nearly all of them. That was not visible before, and it
  changes what the traits are doing: they are not mainly deciding how well a firm trades, they are deciding how long a
  man keeps a losing house open.
- **What the capital ceiling costs.** It bound in 248 of the thousand years, cut 2,582 firm-years, and moved **339,166
  of capital out of the tracked firms: 25.9% of all the firm capital the run ever recorded.** The worst single year was
  503, with 5,797.6 moved out of the firms in one year. A quarter of the tracked capital never reached the firm that
  earned it.
- **What the food price did.** It has not moved since year 485: 516 years at exactly 9.000, after a single jump of
  +3.413 in year 484. A market that clears does not sit on one number for five centuries to three decimals. This is a
  price being stopped at a maximum, and it is the first thing to fix in the kingdom layer.
- **What the people did.** The population peaked at 515,925 in year 585 and ended 34.2% lower, with 149 falling years,
  the worst a loss of 289,796 in a single year. While it was falling the food price sat at its maximum and only 3.9% were
  hungry. A kingdom losing a third of its people while nobody is hungry is not a famine; something else is going on, and
  the accounting now names it instead of guessing.
- **What a leader was worth, in the seat itself.** The same firm, the same world, an average man in the chair: the
  biggest house (Bintanath, firm 352) ended with 9,603 against 22.5, and 23 of its 24 recorded decisions were ones an
  average man would not have taken. A middle house ended with 3.3 against 27.4 for the average man - in that seat the
  average man did better. The smallest ended 1.7 against 1.8. So the leader is not worth a fixed amount: in one house he
  is the whole story, in another he is nothing, and in a third he is worse than nobody in particular. That is the honest
  answer to "how much came from the leader", and it is why the population-wide sweep looked flat while the placebo did
  not: the effect is in the tail, not in the average.

What this section changes in the document above: nothing is withdrawn, but two readings are corrected. The sweep's
flatness is not evidence that character does not matter; it is evidence that raising one coefficient across a whole
population moves the average little while moving the extremes enormously. And the capital ceiling is not a safety rail:
it is one of the most active economic rules in the model, and it is the first candidate for replacement by competition
that arises from prices and demand rather than from a share restriction.

## 9. Competition in place of the capital ceiling, and the price that stopped

An outside analysis of this work said the capital ceiling was too active to be a safety rail and that, if it stood for
competition, competition should come from the market. Both parts are now measured.

**Three rules, one world, the same founders.** The ceiling (the default) holds the tracked firms to half the kingdom's
firm capital. Competition by efficiency shares the tracked market out by each firm's know-how against the best firm's,
and a firm holding more custom than its efficiency earns has the excess turned into cash it cannot reinvest; nothing caps
the firms as a group, so a better firm may grow without limit. Neither rule does neither.

| | biggest house | top five share of peak capital | survival at 25 y | leader's return at the top tenth | years the rule bound | capital moved |
|---|---|---|---|---|---|---|
| the ceiling | 17,213 | 40.3% | 10.6% | 30.30% | 248 | 339,166 |
| competition by efficiency | 30,166 | 46.2% | 11.0% | 36.33% | 537 | 1,049,606 |
| neither rule | 15,691,523 | 98.6% | 9.8% | 39.46% | 0 | 0 |

Competition lets the good firm grow and pays the good leader more, and still stops the runaway that happens when no rule
is there at all. It is a more active rule than the one it replaces - it binds in 537 years against 248 - and that is
reported rather than smoothed: it intervenes more often, but on a reason that comes from the firms' own efficiency rather
than from a fixed share of the kingdom's capital. Its one authored number is the elasticity of a firm's share to its
relative know-how, and its note says so.

**The traits with the ceiling out of the way.** The ten-year survival spread between weak and strong character is 2.80
points with the ceiling and 3.20 points without it. The ceiling does flatten the traits, but it is not the whole
explanation; the effect stays small even with no ceiling at all, and the per-firm counterfactual in section 8 says why:
the average is the wrong place to look for character.

**The food price, and its exact cause.** The price is updated as the current price times (demand over supply) raised to a
price adjustment, and then clipped between 0.3 and 9.0. Demand stays above supply, so the price rides up and sits on the
9.0 clip from year 485 to the end of the run. There is a second consequence in the same place: the share of a household's
spending that goes to anything other than food is computed as 1.2 times (1 minus price over 1.05), clipped to between
zero and 0.85, which is negative at a price of 9 and therefore zero - so the kingdom stops buying anything but food for
five hundred years. Two effects, one cap. Fixing it means letting supply respond instead of stopping the price, and every
number measured on that world would then need re-measuring, which is why it is recorded here and not changed.

## 10. The corrected world: what happens when the price is allowed to speak

Everything above was measured on the world as it stands, with the price of food stopped at 9.0. This section re-measures
the same things on the world the stop removed, so that the food fix is not a change nobody checked.

**The corrected thousand-year recording.** The kingdom is seed 20261205 with the brakes on, culture and schooling
emerging, the line of rulers on, and the B3 soil settings - the same world as section 4, with the price rule of section 9
in place of the stop. It agrees with the earlier 520-year run exactly, year for year, up to year 520: price 9.515, people
205,931. Then it does not settle at a dearer price, it collapses.

| year | price of food | people |
|---|---|---|
| 500 | 0.820 | 151,853 |
| 510 | 1.007 | 162,950 |
| 520 | 9.515 | 205,931 |
| 531 | 768.89 | 180,604 |
| 600 | 0.603 | 127 |
| 1000 | 0.482 | 48,488 |

The stopped world reached 515,925 people at its peak in year 585. The corrected world never gets there, falls to a few
hundred by 600, and ends at 48,488 - a tenth of the peak, with food cheap because almost nobody is left to want it.

**Why it falls, year by year.** The food account and the ground say it plainly, and it is not a price effect and not a
labour shortage:

| year | people | cropped land | soil | soil multiplier | hands working the land | food grown | sold |
|---|---|---|---|---|---|---|---|
| 480 | 121,970 | 55,951 | 0.468 | 0.684 | 54,488 | 66,143 | 37,289 |
| 492 | 135,387 | 58,756 | 0.356 | 0.597 | 58,595 | 62,101 | 40,025 |
| 504 | 155,777 | 65,515 | 0.225 | 0.474 | 65,980 | 56,311 | 44,238 |
| 516 | 182,938 | 75,753 | 0.070 | 0.265 | 72,102 | 37,214 | 13,204 |
| 522 | 216,137 | 78,497 | 0.050 | 0.224 | 76,567 | 30,576 | 6,512 |

The ground has 140,000 of arable and the kingdom crops 56 per cent of it by year 522. Fertility falls 0.03 for every
share of ground cropped and recovers only 0.005 for every share left alone, so it slides from 0.468 to its floor of 0.050
and the multiplier on every harvest goes from 0.684 to 0.224. Food grown falls by more than half while cropped land rises
by 40 per cent and the hands working it rise by 40 per cent. The kingdom starves with more people, more fields and more
hands than it had when it was fed, because the fields are worn out.

**A reading I got wrong, and the measurement that corrected it.** I first read this as farms starved of labour - the
farms' stated need for hands ran at about twice the landless hands available - and I reported it that way. A rule that
lets ground a household cannot work out to households with hands was then built (EconomyLandTenancy) and measured on the
same history: the kingdom ended at exactly the same place, 127 people at year 600 with the same prices, year for year.
The reason is in the same table: 89,274 adults were available against 76,567 hands actually used, so the farms were
staffed and the landless-hands figure was measuring the wrong pool. The negative result stays here because it is the only
thing that settled the question.

**The three answers, measured.** Three rules were built and measured on that same history, each an authored strength and
each marked so (EconomyFoodSupply): new ground cleared while food is dear, imports bought at half again the price out of
the treasury, and know-how raising what the same ground grows.

| rule | peak people | people at year 600 | treasure at 600 |
|---|---|---|---|
| new ground | 250,030 | 861 | 11,481 |
| know-how | 248,983 | 736 | 17,975 |
| no answer | 218,375 | 127 | -51,413 |
| buying abroad | 234,264 | 98 | 473 |

Every one of them ends in the same place: a quarter of a million people turned into a few hundred. What they change is
when the fall starts and who is left at the end. At year 520 the order was know-how first by a wide margin (price 1.35
against 9.52); at year 600 it is new ground first, because fields keep paying after the crash and know-how does not. Both
readings are in the file, because the ranking flips and a reader should see it flip rather than be told one number.

**The firm layer on the corrected world.** Five hundred firms founded on the corrected recording:

| | corrected world | the four seeds, world as it stands |
|---|---|---|
| survival at 10 years | 45.0% | 51.8 - 53.0% |
| survival at 25 years | 9.0% | 8.6 - 10.6% |
| firm share of the spread | 30.5% (24.6 adjusted) | 27.2 - 37.8% |
| leader beyond the firm | 8.7% (7.6 adjusted) | 7.2 - 10.4% |
| firms still trading at the end | 0 | not measured |

The shares land inside the old ranges. The one figure outside them is ten-year survival, down to 45.0 from a floor of
51.8. In plain words: fixing the food price changes how many people there are and when they die, and it does not change
what a house is worth or how much of a man's fate his own house explains. That is a good sign for the firm layer - it is
not leaning on the broken world.

**The sweeps, on the corrected world.** The same eight variants as section 5, on the corrected recording:

| variant | firms | alive at the end | survival at 10 y | survival at 25 y | years at the ceiling | from nothing | successions | firm share | leader beyond |
|---|---|---|---|---|---|---|---|---|---|
| base, every authored number as registered | 500 | 0 | 45.0% | 9.0% | 303 | 161 | 192 | 24.6% | 7.6% |
| trait pull 0.15 (weak character) | 500 | 0 | 42.8% | 5.6% | 291 | 160 | 183 | 27.2% | 5.7% |
| trait pull 0.70 (strong character) | 500 | 0 | 43.8% | 9.0% | 326 | 152 | 191 | 26.0% | 7.7% |
| founders endowed at a quarter | 500 | 0 | 43.8% | 8.0% | 315 | 129 | 183 | 19.3% | 4.2% |
| no world market | 500 | 0 | 40.6% | 4.6% | 238 | 161 | 168 | 42.7% | 5.4% |
| labour choice on | 500 | 3 | 78.4% | 66.0% | 900 | 161 | 1,729 | 2.1% | 5.7% |
| placebo: every leader the average man | 500 | 0 | 37.0% | 4.0% | 171 | 427 | 160 | 11.1% | 3.0% |
| cohort capped at 250 firms | 250 | 0 | 56.4% | 12.0% | 246 | 79 | 128 | 23.3% | 6.3% |

The directions are the same as on the world as it stands, which is the useful part: weak character still shortens a
house's life (25-year survival 5.6 against 9.0), the placebo still fails hardest (4.0), taking the world market away still
concentrates the spread on the firm itself (42.7 against 24.6), and letting a man choose his labour still changes
everything (66.0 against 9.0, with 1,729 successions against 192). Nothing here was tuned; the corrected world simply
gives the same answers about the layer as the old one did.

**The four seeds, on the corrected world.** The layer's own keyed luck run on four seeds over the corrected recording
(the same four seeds as section 4b):

| seed | survival at 10 y | survival at 25 y | survival at 50 y | firm share | leader beyond | alive at the end | from nothing |
|---|---|---|---|---|---|---|---|
| 20261205 | 45.0% | 9.0% | 1.6% | 24.6% | 7.6% | 0 | 161 |
| 1 | 45.0% | 8.6% | 1.6% | 25.5% | 7.9% | 0 | 161 |
| 2 | 45.4% | 9.2% | 2.0% | 22.6% | 4.6% | 0 | 161 |
| 3 | 44.4% | 8.6% | 2.4% | 19.0% | 7.0% | 0 | 161 |

Against the world as it stands (10-year survival 51.8 to 53.0, 25-year 8.6 to 10.6, firm share 27.2 to 37.8, leader 7.2 to
10.4), the corrected world is tight on survival (44.4 to 45.4 at ten years, 8.6 to 9.2 at twenty-five) and lower on both
shares: the firm explains 19.0 to 25.5 per cent of the spread instead of 27.2 to 37.8, and the leader 4.6 to 7.9 instead of
7.2 to 10.4. The honest reading is that in a kingdom that falls to a few hundred people, there is less of an economy for a
house to explain - so the shares fall with it. That is a real movement and it is reported as one, not smoothed: the firm
layer's arithmetic is the same, the world it is measured in is smaller.

**The firm diagnostics on the corrected world, and where they stop being readable.** The diagnostics were run on the
corrected recording, and the first result is real: of the five hundred houses, 87 close insolvent and 413 out of patience,
against 9 and 491 on the world as it stands. In a kingdom whose food price runs, a house dies of money nine times more
often.

Past the fall, the same diagnostics stop meaning anything, and that is reported rather than printed as a finding:
- the price of food reaches 931,914 and its largest single move is a drop of 394,915, because the price is unbounded and
  the kingdom is down to a few hundred people;
- the ceiling binds in 303 years and moves 957,567 of capital against a gross of -13,726,107,945, so the share moved
  comes out as 0.0 per cent - an artefact of money that has lost its meaning, not a result;
- the biggest house ends at 43,555 against 28,864 for the same house with an average man, which is not the same comparison
  as section 8 and must not be read as one.

The honest conclusion is a limit on the re-measure itself: the corrected world is a usable measurement world only until
the fall, around year 520. Beyond it the numbers are arithmetically valid and economically meaningless. So the firm layer
cannot be re-measured over a thousand years on this world until the ground is fixed; the figures above hold up to the fall,
and the documents say where they stop.

**The firm layer on the fixed world.** The world with the worked fallow and the ground limit - the first corrected world
that holds its thousand years (section 10 above, and the supply file) - recorded as a tape and run with the layer's own
keyed luck on four seeds:

| seed | survival at 10 y | survival at 25 y | survival at 50 y | firm share | leader beyond | from nothing |
|---|---|---|---|---|---|---|
| 20261205 | 56.2% | 15.6% | 6.6% | 19.5% | 9.1% | 126 |
| 1 | 56.4% | 15.8% | 6.0% | 19.4% | 8.4% | 126 |
| 2 | 57.0% | 17.0% | 7.0% | 19.1% | 9.5% | 126 |
| 3 | 55.2% | 16.4% | 6.0% | 21.4% | 6.0% | 126 |

Against the world as it stands (10-year 51.8 to 53.0, 25-year 8.6 to 10.6, 50-year 1.0 to 1.8, firm share 27.2 to 37.8,
leader 7.2 to 10.4), firms on the fixed world live markedly longer - 15.6 to 17.0 per cent reach twenty-five years against
8.6 to 10.6 - while the firm's share of the spread falls to 19.1 to 21.4. Both movements are real and both are reported:
a kingdom that grows steadily and swings rather than collapses keeps its houses alive longer, and a smaller economy leaves
less for a house to explain. The traits' direction is unchanged on every seed.

This is the world the firm layer should be measured in from now on: it is the only one of the three that neither lies in
the price nor eats its ground.
