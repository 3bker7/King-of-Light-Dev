# Two men and one thing they both want

`src/ai/noor-brain/Quarrel.ts`. Reads two minds, their dispositions, their hopes and the book of what passed between them; writes none of
them and moves no gold. New file.

## Why it exists

Everything else in the model decides what one man does about a situation handed to him. Two men who want the same field are not two
separate situations, because what each does changes what the other is facing. This is the smallest thing that closes that loop: one
stake, two claims, one outcome, and what each carries away from it.

## How it works

1. **How hard each man holds out** (`holdOf`): what stands behind him (his standing, what he owns), how angry he is, and what he wants,
   against how close he is to the other man and how patient he is. Authored weights.
2. **What each decides** (`quarrel`): each man's situation is built from the other's hold, so neither decides in ignorance of the other.
   The five acts the self layer already decides between are read as quarrel acts, and the reading is written down once in `MEANING`:
   agreeing is giving the thing up, refusing is holding to it, asking is asking for time, pleading is asking for mercy, warning is a
   threat.
3. **The outcome**, read off the two acts and the two holds with no third decision on top: a claim carries unless the man behind it is far
   weaker than the man who did not bother to make one; two claims go to whoever threatened, or else to whoever had more behind him, or
   else to chance; two men who both ask for time leave the thing where it was.
4. **What each carries away**: humiliation for begging in public, a provocation for a thing taken from a man who would not give it up, and
   a betrayal when the man who took it had promised it to him before and he still holds that promise in memory.

## Measured

- 400 quarrels between a man with standing 0.9 and 900 gold and a man with standing 0.05 and 20 gold: the man with more behind him
  carried the thing **199** times, the poor man **49**, and **152** were left open.
- A man holds out less against someone close to him: 0.316 against a close friend, 0.666 against a stranger.
- Over 1,000 quarrels between drawn men: 527 refusals, 1,090 asks for time, 376 pleas for mercy, 7 threats, and **no free concession at
  all**. Holding, delaying and yielding all happen; giving the thing away for nothing does not, which is what a quarrel is.
- A loser of a public quarrel carries something away from it (51 humiliations and 202 provocations across 300 public quarrels), and a
  loser of a private one is not humiliated by it.
- A man who was promised the field by the other and then lost it to him carries a betrayal; a stranger in the same position does not.
- No gold moves anywhere: the model says who holds the right to the stake, and the game moves the money through its own transfer, which is
  the owner's law.

## What a quarrel leaves behind

`settle(book, A, B, result)` applies each man's events to his dispositions and writes every change into the book of what moved him, so
the quarrel is read off what the men are, and what it costs them changes what they are, which is what the next quarrel is read off.

Measured: a man of standing 0.05 and 20 gold loses twelve public quarrels in a row to a man of standing 0.95 and 900 gold. His anger
goes from 0.313 to 0.553, and every one of the twelve changes is written down with its cause. His pride does not move, because he never
begged for mercy in those twelve, so nothing in the table touched it. That is the loop working, and also its limit: only what the table
names has an effect.

## Two mistakes measured on the way, kept as warnings

1. **The strong man gave the field away.** With the stake's own value used as the gain of agreeing, the man with standing and means
   conceded in 110 of 400 quarrels, because agreeing scored well on the value of the very thing agreeing loses him. Giving way is now
   worth the peace it buys (a little, and more to a friend) and nothing else.
2. **A claim by a weaker man carried.** Before the resolution rule, the man with nothing pressing on him was relaxed and asked for time
   while the man who felt the other's weight refused, so the weaker man ended up the one claiming and the stronger lost 85 to 216. A
   claim now has to be backed by someone not far weaker than the man who did not make one.

## What is authored and what is measured

- Measured: every number above, and the fact that no gold moves.
- Authored, not measured: the weights inside `holdOf` (0.5 for standing, 0.25 for anger, 0.2 for what the stake is worth, -0.35 for
  closeness, -0.15 for patience), the value of peace at 0.15 plus 0.4 for closeness, the 0.15 margin a claim needs to carry, and the
  reading of the five acts as quarrel acts.

## What it does not do yet

- The stake never changes hands here. It says who holds the right; moving a field or a purse is the game's job, and this layer must not
  do it.
- The two men decide at the same time and cannot see each other's act, only the other's hold. A model where one man answers the other's
  move is a different piece of work.
- Nothing yet makes a quarrel spread: no third man hears of it and no witness carries the story, although the memory layer already knows
  how to hold what a witness saw.

## Wiring

| hook | what it does | status |
| --- | --- | --- |
| `claimantOf(m, seed, month)` | one man as a claimant | stack-only: no live caller |
| `holdOf(claimant, other, worth)` | how hard he holds out | stack-only: no live caller |
| `quarrel(A, B, stake, book, month, seed)` | the whole exchange and what each carries away | stack-only: no live caller |
| `settle(book, A, B, result)` | applies what it cost them and writes every change down | stack-only: no live caller |
