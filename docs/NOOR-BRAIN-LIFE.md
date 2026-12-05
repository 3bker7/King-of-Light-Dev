# A life for each man: movement, birth, work

`src/ai/noor-brain/Life.ts`. Reads the six villages and the trades the game already has, and gives each man a birth, a trade, a want of
his own, a reason to move or stay, and years that change what he does. New file. Nothing existing touched.

## Why it exists

The owner's complaint: men walk behind each other, imitate each other, and end up doing the same thing. The town layer could say where a
man goes, but every man in it was born grown with a want drawn from his state alone, so the town settled into one or two shapes.

## What a man has now

- **A birth.** He is born into a family in one of the six villages the game has (الواحة، النخيل، الرمال، العين، الغدير، الصفا). His
  disposition is part inherited from his two parents and part his own: 0.45 of the parents' average (Turkheimer 2000 puts heritability of
  personality at about 0.4 to 0.5; the exact blend is a design choice).
- **A trade**, from the ones the game's own buildings and surnames name: fifteen of them, from farm hand and shepherd to smith, jeweller,
  porter and scribe. Half the sons of a trade take it up; the rest are drawn by what their village carries and by what they are.
- **A livelihood** that follows from the trade, his skill, how well his village carries it, and his strength. It is a claim, not a payment:
  no gold moves in this layer.
- **A want of his own**, formed from his trade, his family and his village first, from what he is second, and cut back by how many men of
  his village already chase the same thing.
- **A move**, only when his own life gives a reason: work, family, trouble, or a want he cannot reach where he stands. A move costs him
  what he built, so five years must pass before he uproots again.
- **A love of exploration**, of his own and in a few men only: when what he wants cannot be had where he stands, boredom builds in him, and
  a curious man goes to look somewhere else. A journey is not a move: he goes, and he comes back.
- **Years.** He learns his trade, his strength goes after fifty, he brings in less after sixty-five, and he dies.

## The two rules that answer the complaint

1. **A want forms where a life is lived.** What a man wants is read off what his family and his village actually do, not off a table of
   seven equally likely wishes (Krumboltz, Mitchell and Jones, "A social learning theory of career decision making", 1979: aspiration
   comes from what a person has seen done and been rewarded for).
2. **A crowded trade pays less.** The weight of a trade or a want falls as more men of his village are already in it (Smith, "The Wealth
   of Nations", 1776, Book I ch. 9). Nothing says "be different": the second man to chase a thing in the same place simply finds less of
   it.

## Measured: 200 men, 20 years, seed 11 (355 people at the end)

| | |
| --- | --- |
| people in the town after 20 years | 355 |
| different trades in the town | 15 of 15 |
| different wants in the town | 7 of 7 |
| largest trade's share of the town, year 1 → year 20 | 12% → 12% |
| largest want's share of the town, year 1 → year 20 | 19% → 18% |
| the commonest kind of life (trade, want, village) | 12 men, 3% of the town |
| unequal lives: gini of what a life has earned | 0.428 (richest 1,321, poorest 21) |
| moves in 20 years | 439: 224 for work, 174 for trouble, 30 for family, 11 for a want |
| births | 159 |
| sons who took their father's trade | 50.5% of 109, against 6.7% by chance |
| men curious enough to go and look | 35 of 355 |
| journeys in 20 years | 208 |

**The town does not herd.** All fifteen trades and all seven wants are present, the largest of each holds about a tenth to a fifth of the
town, and neither share rises over twenty years. The commonest kind of life in the town is twelve men out of 355.

**And men do not copy the men they know.** Men who know each other share a trade 8.1% of the time against 8.5% for two strangers, a want
16.5% against 16.1%, and a village 20.1% against 19.4%. Resemblance is at chance or below it. The one thing that is passed on is a trade
from a father, and that is passed on by half the sons against a chance of one in fifteen.

**Three seeds, three towns.** 439 / 432 / 414 moves, 159 / 159 / 165 births, largest trade 12% / 16% / 14%. The same rules make a
different town each time.

## The love of exploration

A man whose want cannot be had where he stands builds boredom, and boredom is what sends him to look elsewhere. It is a drive of its own,
not a decision to move for work or family.

- **It is a trait, and it differs between men.** Curiosity is drawn once per man from what he is (a fearful man stays, a greedy or
  ambitious one goes) and squared, so the settled majority really is a majority: 35 of 355 men are the curious kind.
- **Boredom builds from his own life, not from a rate.** While his want is out of reach it rises 0.06 a month; while it is in reach it
  falls 0.04. Of 111 men whose want cannot be had where they stand, 98 are settled and 13 are curious.
- **A bored man who is not curious stays where he is.** Every journey in the run was taken by a curious man; no settled man left his
  village once.
- **The curious do not follow each other.** What a place is worth looking at is what he hopes to find there divided by how many men have
  already gone to look. Measured before that division: 154 of 201 journeys went to the one village that carries a scribe and a jeweller.
  After it: 80 of 208, and the rest spread across the other villages.

## Where it does converge, measured and kept

In the sand village, 65% of the men are in one trade: porters. That is the honest shape of a real mechanism, not a bug to be tuned away.
Porters can only work where there is a road, the sand village is the only place the world gives one, and a porter living anywhere else
moves there.

What was done about it, with nothing added to the world: a trade already crowded where he stands now earns him less (the same crowding
term, in his livelihood), and a village already full of one trade refuses to take more men of it. The sand village went from 71% porters
to 65%. What keeps it high after that is sons taking their father's trade, which is a real thing and not a herd. Every other village's
largest trade is between 35% and 56%.

## Failures measured on the way, kept

1. **Everybody walked.** With the conditions loose (a man's standing alone, a fresh random village each year), 200 men made 2,400 moves in
   12 years: ten each, a town where nobody belongs anywhere. The conditions now each remove themselves once acted on, and a move costs
   five years.
2. **Nobody was born.** With a mouth costing 25 silver a month, no household could ever carry one and the town had zero births in twelve
   years. The cost of a mouth is now 8 silver, which is a design choice, and it is the number that decides who has children.
3. **Letting a man change trade to escape a crowded one made it worse.** Handing each man the least crowded trade his village carried
   instead of moving made men switch 1,679 times in twenty years and pushed every village harder into one trade (74% to 76%), because the
   least crowded trade is the same trade for every man in the village at once. Removed; a man keeps his trade for life now.
4. **The first measurement of copying was the wrong question.** Asking whether every man's life is unique failed for a trivial reason: two
   men can live the same shape of life honestly. The question that matters is whether men are clones, so the measurement is now the largest
   group of identical lives (3% of the town) and the resemblance of men who know each other against chance.

## A child is a decision, not a rate

The owner's rule: having a child is a step a man weighs on what he has, not an event that happens in the background.

He weighs, in this order: whether he has a household of his own; whether he is in the years he would take the step (17 to 48); whether his
strength can promise the years; whether his trade is carried where he lives; and then whether what his trade brings covers another mouth.
A mouth costs 8 silver a month, and a household will not take the step on less than 1.3 times the cost of its mouths. Past that line he
may, and the chance rises with the room he has.

Measured over 20 years: the step was weighed 1,251 times. **Men who could not carry another mouth took it 0.0% of the time; men who could,
21.1% of the time.** 159 children were born.

Research: children are chosen under a budget like any long commitment, so the number a household carries falls as the cost of one rises
against its income (Becker, "An Economic Analysis of Fertility", 1960), and the step is taken when the intention is there and the man
believes he can carry it (Ajzen, "The theory of planned behavior", 1991). Work is found through people rather than lists (Granovetter,
"Getting a Job", 1974), which is why a boy can learn a trade from a man his family knows.

## What is measured and what is chosen

- **Measured:** every number above; that no gold moves; that the town keeps all fifteen trades and all seven wants over twenty years; that
  resemblance between men who know each other is at chance; that half of sons take their father's trade.
- **Chosen, not measured:** which trades each village carries (read off the village's name and its water); the pay of each trade and the
  order of them; a mouth costing 8 silver and the 1.3 line; the ages a man takes up a trade (14) and stops working (65); the five years
  between moves; the shape of the death chance past fifty-five; the 0.45 share of a parent's disposition.

## What it does not do yet

- Marriage is a flag, not a decision: nobody courts, and the marriage office the game has is not consulted.
- A man's standing does not move with his life: it is set at birth and only the quarrel and reputation layers touch it, so the "trouble"
  reason to move fires off a number that nothing in this layer feeds.
- Inheritance of goods is not here: a father's death passes nothing to his sons yet, though the game has inheritance as a real event.
- A child does not yet follow his father's standing or his household's wealth, only his father's trade.
- Skill is not lost when a man changes trade, because a man does not change trade yet.

## Wiring

| hook | what it does | status |
| --- | --- | --- |
| `VILLAGES`, `TRADES` | the six villages and the fifteen trades the game has | stack-only: no live caller |
| `newborn(id, seed, year, village, father, mother)` | a birth, with an inherited disposition | stack-only: no live caller |
| `takeUpTrade(rec, m, seed, fatherTrade, mentorTrade, crowd, townsmen)` | the trade a boy takes at fourteen | stack-only: no live caller |
| `livelihoodOf(rec)` | what his trade can bring in a month, a claim, not gold | stack-only: no live caller |
| `wantFor(rec, m, seed, crowd, townsmen)` | the want he carries | stack-only: no live caller |
| `reasonToMove(rec, m)` | why he would leave, or nothing | stack-only: no live caller |
| `mayHaveChild(rec, m, year)` | whether he takes the step of another child, and why | stack-only: no live caller |
| `curiosityOf(m, seed)` | how far he will go to see what is over the next hill | stack-only: no live caller |
| `boredomTick(rec, months)` | what builds in him while his want is out of reach | stack-only: no live caller |
| `lookElsewhere(rec, visits)` | a journey to look, and where he goes | stack-only: no live caller |
| `yearOf(rec, m, year, rnd)` | one year of his life | stack-only: no live caller |
