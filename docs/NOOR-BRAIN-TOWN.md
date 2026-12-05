# Where the situations come from

`src/ai/noor-brain/Town.ts`. Reads what each man wants and is (Self.ts), the book of what passed between men (Memory.ts), how close they
are (Closeness.ts), the quarrel (Quarrel.ts) and the men who watched it (Reputation.ts). Writes nothing of its own and moves no gold. New
file.

## Why it exists

Every other layer fires from a situation handed to it. This is the place the situations are made: men of the town going where their own
lives take them, running into each other, and something or nothing coming of it.

## How it works

- **Where a man is** (`roundOf`) is read off the strongest want he carries, never drawn: a man chasing a trade is in the market, one whose
  want is faith or learning in the mosque, a household want at the well, land on the road, standing in the palace.
- **Who is where** (`gather`) is everybody sorted by that, month by month.
- **What a meeting becomes** (`meet`) is read off the two men before anything is drawn, in this order: an old wrong he still carries makes
  a quarrel; most men who pass only greet each other and go on; a man close to the other does him a kindness; a man far above another in
  standing passes him without a word; two men who want the same thing and neither far ahead are rivals, and the quarrel layer settles it;
  and when one is far enough ahead on that want to be asked, it is a request.
- **A month in the town** (`monthInTown`) pairs the men inside each place and runs every pair.

## Measured: 300 men, 12 months, three seeds

| | seed 11 | seed 12 | seed 13 |
| --- | --- | --- | --- |
| meetings in the year | 1,776 | 1,776 | 1,776 |
| nothing came of it | 1,316 | 1,344 | 1,363 |
| a request | 210 | 178 | 177 |
| a quarrel | 172 | 173 | 160 |
| a slight | 70 | 77 | 69 |
| a kindness | 8 | 4 | 7 |

- **Men meet about 148 times a month** in a town of 300, and **about three meetings in four come to nothing**, which is what a town is.
- **The same town on different seeds tells different stories**: the counts move from seed to seed, and every seed has every kind, so the
  shape holds while the story changes.
- **Where the town is in a month**: market 157, road 101, well 23, mosque 16, palace 3. That is the town's own shape, not a setting: most
  men in it are chasing trade or land.
- No gold moves anywhere: the town makes situations, and the layers that settle them say who holds a right, never who gets paid.

## Three mistakes measured on the way, kept as warnings

1. **Every meeting became a request.** With "or the other man is rich" counted as a match, 1,474 of 1,776 meetings were requests and
   nothing else ever happened. A request now needs the other man to want the same thing and be far enough ahead to be asked.
2. **Every meeting became a rivalry.** With a shared want counted as a rivalry on its own, 772 of 1,776 were quarrels, because a man goes
   to a place because of his want, so everyone in the market shares it.
3. **Nobody could walk to the well in peace.** Both of those come from the same cause, so most meetings are now drawn as a greeting that
   goes nowhere and only the rest are read off the two men. With that draw in, 74% of meetings are nothing.

## What is authored and what is measured

- Measured: every number above, and the fact that no gold moves.
- Authored, not measured: the five places and which want points at which; that most meetings pass (three in four); that a kindness needs
  closeness of 0.4; that a slight needs a standing gap of 0.45; that being "far ahead" on a want means twice the money or twice the
  progress; and that a quarrel in the market or the palace has witnesses.

## What it does not do yet

- A man is in one place a month, not one place a day, so he cannot be at the well in the morning and the market at noon.
- Nothing carries the result of a meeting into the next month except what the quarrel and reputation layers already write: a kindness does
  not become a debt, and a request does not become a promise.
- The men who pair off inside a place are drawn, because which two men are standing nearest is not something the model claims to know.

## Wiring

| hook | what it does | status |
| --- | --- | --- |
| `roundOf(claimant, month)` | where his own life takes him | stack-only: no live caller |
| `gather(people, month)` | who is where | stack-only: no live caller |
| `meet(a, b, place, book, month, seed, rnd)` | what a meeting becomes | stack-only: no live caller |
| `monthInTown(people, book, month, seed, rnd)` | a month of meetings | stack-only: no live caller |
