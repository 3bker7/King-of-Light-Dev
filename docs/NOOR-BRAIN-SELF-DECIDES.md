# What he carries, and what happened to him, changing what he decides

Two layers, both in `src/ai/noor-brain/Self.ts`, both reading records that already exist and writing none of them. Nothing here is
wired into the game's dialogue step; the wiring hooks are listed at the end with their status.

## 1. The dream meets the decision

`decide(d, s)` scores five acts (refuse, ask, agree, plead, warn) as the mean of their terms. `decideWithSelf(d, s, pull)` scores the
same five acts with the same terms, and changes two inputs to them:

- `gain`, what he gets by agreeing, is raised by the pull: an ask that serves his dream is worth more to him.
- `patience`, inside the asking term only, is raised by the pull: waiting for something he wants is easier. It is not raised for
  anything else, so a dream does not make him patient about the world.

`pull` is a `SelfPull`: how much this situation touches the dream he carries (`dreamFit`), how much it touches the step of it he is on
now (`taskFit`), and how hard the want pulls today (`dreamStrength`, which falls as he gets closer). `fitOf` builds it from the dream,
his own tasks and the subject in front of him. A dream about land does not fit a conversation about a debt.

### Size

The whole pull is capped at **0.15**. That is the design material's own number: *"Hope influence cap | 15 decision points"* (D06,
private hopes). Splitting that budget 0.6 for the dream and 0.4 for the step he is on is an **authored choice, not a measured
result**; the same table gives no separate cap for a goal.

### Measured

10,000 situations drawn from the same seeded generator, a man at the middle of every disposition, a dream about land at 10% progress
(so the want is at full strength), compared with the same man carrying nothing:

| act | carrying nothing | a dream that fits |
| --- | --- | --- |
| plead | 4,021 | 2,902 |
| refuse | 2,930 | 1,937 |
| warn | 848 | 705 |
| ask | 1,014 | 2,828 |
| agree | 1,187 | 1,628 |

- **2,291 of 10,000 decisions change**, and every one of them moves towards agreeing or asking. None moves away.
- **A dream that does not fit the situation changes 0 of 10,000.** The decision is byte-identical to the plain one.
- Two men carrying different dreams decide differently in 2,291 of 10,000.
- All five acts are still in use with the pull at full strength, so fear and insult have not lost their meaning to buy this.

### Two mistakes, measured, kept here as warnings

Both looked reasonable when written.

1. **The pull as extra terms in the mean.** Adding `dream * 0.15` and `step * 0.2` as two more terms changed **1,170 of 2,000**
   decisions for a dream that did not fit at all. A zero term still lowers an average, so a cause that does not apply left a trace.
   A cause that does not apply must leave none, which is why the pull now enters the terms that already exist.
2. **The pull as an absolute bonus on the score.** Adding 0.15 for the dream plus 0.20 for the step to the agree and ask scores made
   the want decide by itself: agreeing and asking took **every one** of 2,000 situations, and he never refused, pleaded or warned. That
   is exactly the failure the source's cap exists to prevent, and it showed that the cap has to be spent inside the terms, not on top of
   the score.

## 2. Traits moving through events

`afterEvent(d, ev)` applies one event to the six dispositions and returns the new man plus a written record of the change.
`throughEvents(d, events)` applies a run of them in order. The event table is the design material's own six rows (D06, traits section),
all marked PROPOSED in the source, so these are authored numbers taken from the design and not measured results:

| event | disposition | points |
| --- | --- | --- |
| a trusted ally betrayed him | loyalty | -3 |
| he protected someone and it held | fear | -2 |
| publicly humiliated | pride | +2 |
| real, unresolved provocation | anger | +2 |
| waiting produced a benefit | patience | +2 |
| unexpected wealth he valued | greed | +1 |

Those six all move one way, which was the finding below. Six more rows were added so that every disposition can also be moved back, at
the same five-point cap and with the same written record. Their sizes are the size of the row they answer, which is the design's own
magnitude for that trait:

| event | disposition | points | where the size comes from |
| --- | --- | --- | --- |
| someone kept faith with him, or trusted him again | loyalty | +3 | the design's own magnitude for loyalty (it uses 3 for betrayal) |
| harm came close | fear | +2 | the design's own magnitude for fear (it uses 2) |
| a run of losses wears him down | pride | -2 | the design's own magnitude for pride (it uses 2) |
| a public apology, or honour done to him | anger | -2 | the design's own magnitude for anger (it uses 2) |
| waiting cost him the thing he waited for | patience | -2 | the design's own magnitude for patience (it uses 2) |
| something precious lost | greed | -1 | the design's own magnitude for greed (it uses 1) |

Two of those need saying plainly. The design has "public humiliation -> pride +2", and a run of losses is a different thing on a
different day: one humiliation hardens a man and a run of them wears him down, and if both were the same event the two rows would cancel
each other and pride would never move. And fear needed a row that raises it: the design's own row for protection lowers it, and a rule
that added a "safe stretch" would lower it again rather than move it back.

Rules, from the same table: **no single event moves a disposition by more than 5 points** (the cap is applied to the move, so a man at
the ceiling stops rather than wrapping round), **nothing decays on its own** (0 points per month, so a man nothing happened to is
exactly the man he was), and every change carries trait, old value, new value, event id, reason and month.

Design choice, not a measured result: only those six events move a disposition. A good harvest does not make a man braver, because the
source has no row for it, and inventing a row would be inventing evidence.

### Measured

The same 10,000 situations, a man at the middle of every disposition, and a run of "waiting produced a benefit" events three months
apart:

| events | patience | decisions changed | of them became asking |
| --- | --- | --- | --- |
| 1 | 0.500 -> 0.520 | 372 of 10,000 | 304 |
| 3 | 0.560 | 1,152 | 973 |
| 10 | 0.700 | 3,751 | 3,286 |

- Each of the six events moves its own disposition by its own points and leaves the other five untouched.
- A run of 40 events never moves a man more than 2 points in one step, and never past 1.
- An empty run returns exactly the man he was.

So "a man becomes more patient after patience pays off" is true here in the narrow, checkable sense: the disposition moves by the
design's own amount, the move is written down with its cause, and it shows in what he decides.

## 3. More than one hope

`hopesOf` gives a man the dream he was given plus up to two more drawn from his state, each with a strength, an urgency and a
feasibility, and applies the design material's four rules (D06, private hopes; PROPOSED there, carried here as authored numbers):

| rule | value | what it does |
| --- | --- | --- |
| minimum strength | 20 of 100 | a weaker hope goes quiet instead of pulling weakly forever |
| maximum active | 3 | a man acts on at most three wants at once |
| urgency threshold | 60 of 100 | when the situation threatens him, only an urgent hope may count |
| reconsideration interval | 3 months | he returns to the same hope at most once every three months |

`pullFromHopes` picks the strongest hope that fits the subject, that is not on its three-month rest, and (in a survival situation) that
is urgent enough, and returns the same `SelfPull` shape, so the same 15-point cap applies: **three hopes at once are not three times
the pull.**

Measured, 200 men at one seed: 1,198 hopes carried, 600 active, never more than three active for one man, and never an active hope
below the floor. One man of them carries land (strength 53, urgency 56), trade (53, 74) and learning (43, 60), with three more quiet.
On 10,000 situations, the strongest of three hopes changes 1,710 decisions and every one of them moves towards agreeing or asking.
A hope with urgency 40 returns no pull at all when survival is at stake; the same hope at 80 does. A hope he came back to this month
returns nothing until three months have passed.

## 4. The record of what moved him

`throughEventsInto(book, d, events)` writes every change into a `TraitBook` as it applies it, and `changesOf(book, trait)` answers why a
disposition is where it is. The game owns the book the way it owns the memory of deeds; this layer fills it and reads it and nothing
else writes it. Measured: four "waiting paid off" events leave four entries, all with the event and the reason, the book says nothing
about a disposition nothing happened to, and its last entry agrees with the man.

## 5. A town of three hundred over a year

`tests/noor-brain-self-town.ts` puts the three layers together at the size the game will actually use them: 300 men, 12 months, four
situations a month for each man, all drawn from one seeded generator. What comes of a decision is drawn too, from the same generator and
never adjusted to make the town look good: agreeing to something that serves a hope advances the dream when his belief that it can be
done holds; asking for time pays off about a third of the time; an unanswered insult that was strong enough to refuse becomes a
provocation; pleading under a bad insult sometimes becomes a humiliation; a warning that went wrong becomes a betrayal; standing between
someone and harm becomes a protection. Those rates are authored for this measurement, not taken from the design material, and they are
the town's weather, not a result.

What held:

| check | result |
| --- | --- |
| every act still used in month 12 | yes, all five |
| no single act taking the town | largest is 30% of the last month's decisions |
| the town not becoming one man | patience spread 0.091 -> 0.150, pride spread 0.255 -> 0.248 |
| no gold made or lost | 144.44 before and after, unchanged to the last decimal |
| every change written down | 2,554 changes across the town, every one with its event and reason |
| a man nothing happened to unchanged | yes, exactly |
| dreams carried to the end | 120 of 300 men finished one |

What did not hold, and is the real finding:

- **The town drifts one way.** Patience rose 0.093 on average over the year and its spread widened, while pride barely moved. The
  cause is in the event counts: waiting paying off happened **1,402** times, provocation 761, humiliation 171, protection 107, an
  unexpected gain 90, betrayal **23**. The six kinds of event are not balanced against each other, and the design's rule of no passive
  drift means nothing pulls a man back, so a year of this town's weather makes it more patient. 16 of the 300 men ended at the ceiling
  of something and 43 ended within 0.05 of an edge. This is not a fault in the arithmetic; it is what the rules say will happen when one
  kind of event is sixty times more common than another. It needs either a world that produces the rare events more often or a rule
  that pulls a man back towards himself, and that second one is a design decision, not a measurement.
- **Two of the five decisions have no counterpart in the game's own list of acts.** The game can agree, refuse and warn; it has no act
  for asking for time and none for pleading. `toDialogueAct` maps both to petitioning, which is the nearest thing it has, and that
  mapping is a stopgap, not a fit.

### Is the drift the weather or the table?

The same town, the same seeds, three different mixes of what happens to people. In the balanced weather every kind of event is equally
likely; in the harsh one the hard kinds are five times as likely and the kindly ones a fifth as likely. The rules that apply an event
are identical in all three.

With only the design's six rows, the drift was one way whatever the weather, because every row moves its disposition in one direction
and no row anywhere could undo another:

| weather | waiting paid off | provoked | betrayed | patience drift | anger drift | loyalty drift |
| --- | --- | --- | --- | --- | --- | --- |
| natural | 1,646 | 654 | 31 | +0.110 | +0.044 | -0.003 |
| balanced | 1,395 | 413 | 422 | +0.093 | +0.028 | -0.042 |
| harsher | 296 | 1,588 | 151 | +0.020 | +0.106 | -0.015 |

That is what the six paired rows above are for. With them in, the same three towns, same seeds:

| weather | largest drift | patience | anger | pride | loyalty | men at an edge |
| --- | --- | --- | --- | --- | --- | --- |
| natural | 0.033 | +0.032 | +0.033 | -0.012 | +0.019 | 11 of 300 |
| balanced | 0.053 | +0.028 | +0.006 | -0.018 | +0.053 | 17 of 300 |
| harsher | 0.123 | -0.059 | +0.123 | -0.034 | -0.007 | 7 of 300 |

What that says:

- **The natural town flattens by more than three times**: its largest drift of any disposition falls from 0.110 to 0.033, and patience
  from +0.110 to +0.032. Men at a ceiling fall from 15 to 11 of 300, and the town keeps its spread (patience spread 0.120 against 0.148
  before).
- **The direction now follows what happens**, not the table: in the harsh weather patience falls (-0.059) because waiting mostly costs
  him, and anger rises to +0.123 because provocation happens 1,854 times against 9 honours. That is a town worn down by its own weather,
  which is the point of having the rows.
- **The harsh weather is still lopsided**, and honestly so: an event mix of two hundred provocations for every honour will move anger a
  long way in a year. Nothing here hides it.
- **No single event can move a man more than five points** in either direction; the largest row is loyalty at 3.

What this measurement does not do: the men do not meet each other. Each faces drawn situations, not another man, so nothing here tests
what happens when two people want the same field, or when a betrayal has a name attached to it. There is no world state behind the
events either: a provocation comes from a drawn insult, not from a particular man's words.

## What is authored and what is measured

- Measured: every number in the two tables above, the counts of changed decisions, the zero for a non-fitting dream, the cap and the
  no-decay rules as checks, and the fact that all five acts survive.
- Authored, not measured: the six rows that move each disposition back, and the reading that one humiliation hardens a man while a run
  of losses wears him down; the town's rates (how often waiting pays off, how often a betrayal happens), the 0.6/0.4 split of the 15-point budget, the decision that only the six listed events move a disposition,
  the map from a dream to a subject he can speak to, the rule that his strongest hope is the one his given dream is about, and the way
  strength, urgency and feasibility are computed from his state and his seed.
- Taken from the design material, which marks them PROPOSED: the 15-point hope cap, the 5-point event cap, the zero passive decay,
  the six event rows and their point values.

## What this does not do yet

- Nothing calls it from the game's own dialogue step, which is off-limits without the owner's word. The layers are built, measured and
  ready to be wired.
- The change records are returned, not stored: there is no in-game ledger of what moved a man, only the structure to write one.
- Urgency is computed, not felt: nothing yet makes a hope urgent because of what is happening in the world, only because of the man.
- The three-month rest is counted from the month he last acted on a hope, and nothing measures yet whether three months is the right
  length in play.
- The town measurement is men against drawn situations, not men against each other: no two of them ever want the same thing at once.

## Wiring hooks

| hook | what it does | status |
| --- | --- | --- |
| `decideWithSelf(d, s, pull)` | the decision with what he carries | stack-only: no live caller |
| `fitOf(dream, agenda, topic)` | builds the pull from records that exist | stack-only: no live caller |
| `afterEvent(d, ev)` | one event, one disposition, one written change | stack-only: no live caller |
| `throughEvents(d, events)` | a run of events in order | stack-only: no live caller |
| `hopesOf(m, seed, month)` | the hopes he carries, at most three active | stack-only: no live caller |
| `pullFromHopes(hopes, agenda, topic, month, survival)` | the strongest hope that fits, under the cap | stack-only: no live caller |
| `reconsider(hopes, id, month)` | whether he may come back to a hope now | stack-only: no live caller |
| `throughEventsInto(book, d, events)` | the run, writing every change into the book | stack-only: no live caller |
| `toDialogueAct(a)` | turns a decision into one of the game's own acts | stack-only: no live caller, and two of the five have no true counterpart |

`decide`, `dispositionsOf`, `dreamOf`, `agendaOf`, `stanceFor` and the rest of the file are unchanged and still live.
