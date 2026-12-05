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

The checks behind that table, 23 of them, all green: the same man in the same seat meets the same history, trait for
trait; two opposite men in that seat part (sixteen recorded decisions against fifteen); eleven of the thirteen traits
move something in that seat over a hundred and twenty years, and the two that do not - trust and locus - are named
rather than left out; no firm's know-how ever passes the kingdom's tech, on all 6,604 firm-years; every firm's books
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
could have opened a workshop. It is resumable: a snapshot every twenty years means a recording cut short by the
machine's time limit costs twenty years, and years already in the file are not recorded twice.

**Where it stands: 575 years of the thousand, and the recorder resumes.** That is a limit of the machine, not of the
model: this kingdom is far larger than the reference's (458,291 people at year 575 against the reference's 70,872 at
year 400), so one year now costs seconds and a thousand years does not fit in one sitting. The recording picks up from
its own snapshot; the numbers below are the firms' run on the years recorded so far.

That world is not the reference's. The two kingdoms part company at about year 45 (see the brakes document), so the
firms founded on our tape are not the reference's five hundred. On our 575 years:

| | our tape, 575 years |
|---|---|
| firms founded, last founding year | 460, year 575 (the cap of 500 was never reached, so founding was still going) |
| survival at 1, 5, 10, 25, 50 years | 98.0, 77.4, 53.6, 12.4, 2.0% |
| successions, to a son | 223, 63 |
| years the capital ceiling bound | 272 |
| alive at the end | 10 |
| founders from nothing | 155 |
| firm-years measured | 6,320 |
| the man's share of the spread | 30.2% firm, 8.2% leader beyond it |

The shape is the reference's: firms die young, the few that live grow large, and most of the spread is the firm rather
than the man. The levels differ because the world differs, and they are reported as they came out.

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
