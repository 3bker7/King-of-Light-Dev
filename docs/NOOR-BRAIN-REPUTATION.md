# What the men who watched think afterwards

`src/ai/noor-brain/Reputation.ts`. Reads the record of a quarrel, the book of what passed and how close each witness is to each of the two
men. Writes no standing and moves no gold: it says what each witness would now think, and the game applies it. New file.

## Why it exists

The quarrel layer settles what happens between two men and what each carries away, but nobody else in the model knew it happened. A man
could lose ten public quarrels and be spoken to exactly as before. A witness is the smallest thing that makes a quarrel cost a man
something beyond the thing itself.

## How it works

- `witnessed(result, A, B, witnesses)` - each man standing there moves his view of the winner up and of the loser down, and every change
  says in words what he saw.
- `heardOf(result, A, B, listeners, teller)` - the same quarrel reaching men who were not there. A story is worth less than the sight of
  it, and it only counts when it comes from someone the listener is close to; a story from a stranger moves nothing.
- `standingAfter(changes)` - adds the changes up per pair of men.
- A quarrel nobody could see moves nobody, whatever men are standing near, and nothing about it carries: `QuarrelResult` now says whether
  there were witnesses.

## Measured

- A public quarrel between a man of standing 0.9 and a poor one: each of three onlookers moves 0.12 in favour of the winner and 0.12
  against the loser, six changes, each with what he saw.
- A man close to the loser is moved 0.048 against him where a stranger is moved 0.120: closeness defends rather than judges.
- A story from a friend moves a view by 0.040, a third of what seeing it does, and a story from a stranger moves nothing.
- A private quarrel moves nobody and no story of it carries.
- A thing left open moves nobody: there is nothing to have an opinion about.

## How far a story travels

`spreadStory(...)` walks the chain of tellings: a man tells the men he is close to (closeness above 0.3), each hop carries a third of the
last one, and it stops when a telling is worth less than 0.005 or after six hops.

Measured in a town of 300 men, each close to four drawn others: three men saw the quarrel, **65 more heard of it over 2 hops**, and it died
there. It reached a fifth of the town and stopped, and a quarrel nobody saw reached nobody. Every man who only heard it carries it in his
own words, naming who told him.

## What is authored and what is measured

- Measured: every number above.
- Authored, not measured: the weight of seeing something (0.12) against hearing of it (0.05), the share closeness takes off it (0.6), and
  the three numbers that decide how far a story goes (tell only to a man at closeness 0.3 or above, a third of the weight per hop, stop
  below 0.005).
  The design material has no numbers for this, and the two sources describe the shape of the effect, not its size.

## What it does not do yet

- No view is stored: the changes are returned for the game to apply to whatever scale it keeps, because standing is the game's value and
  not this layer's.
- A witness does not weigh what he saw against a settled opinion beyond a fixed closeness term: a man with a good opinion of someone is
  not modelled as harder to move than a man with none.
- A story spreads through closeness only. A market, a well or a street where men who are not close meet is not modelled, and those are
  where most news actually travels.

## Wiring

| hook | what it does | status |
| --- | --- | --- |
| `witnessed(result, A, B, witnesses)` | what the men who saw it now think | stack-only: no live caller |
| `heardOf(result, A, B, listeners, teller)` | what a story does to a man who was not there | stack-only: no live caller |
| `standingAfter(changes)` | the town's view, added up per pair | stack-only: no live caller |
| `spreadStory(...)` | the chain of tellings, hop by hop | stack-only: no live caller |
