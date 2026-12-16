# Adding trades to a village does not spread its men, and that corrects the last note

16 December 2026. Corrects the implication of `docs/NOOR-BRAIN-CROWDING-2026-12-16.md`, which said every man under the
household line would clear it if his trade were not full. That is true of the arithmetic and false as a plan, and the
measurement here says why.

## What was built

`economy/EconomyVillageCapacity.ts` reads a village and answers how many trades it should carry - a floor of four, then one
more for every three working men, bounded by what its ground suits - and what a man's month would be if his village carried
them. It changes nothing in the town; it exists so the question can be asked before anyone changes the model.

The first version of the rule, one trade per four men, was too thin and the test caught it: two trades in a village of five
still halves a tradesman's pay, because the crowding term `1/(1 + 2 x share)` only leaves him his line once the largest
trade holds a quarter of the men. The rule is now a floor of four.

## What it measured

`runKingdom`, a hundred years, seed 3, counting the men under the line and how many would clear it if their village carried
the trades the rule asks for:

| starting people | villages | men under the line | would clear it | still under |
|---|---|---|---|---|
| 40 | 6 | 1 | 1 | 0 |
| 200 | 6 | 8 | 1 | 7 |
| 500 | 6 | 27 | 8 | 19 |

And the villages at five hundred people:

| village | men | trades now | trades wanted | ground suits | largest trade |
|---|---|---|---|---|---|
| waha | 19 | 4 | 4 | 4 | 58% |
| nakhil | 16 | 4 | 4 | 4 | 38% |
| rimmal | 36 | 5 | 5 | 3 | 53% |
| ayn | 16 | 3 | 3 | 3 | 56% |
| ghadir | 15 | 3 | 3 | 3 | 33% |
| safa | 41 | 5 | 5 | 4 | 29% |

## The correction

At five hundred people the villages already carry about as many trades as their ground suits, and one trade still holds
half or more of the men in four of the six. Adding trades does not spread them: the men are clustered in one trade
regardless of how many the village carries.

The clustering is not an accident of this measurement. `Life.ts` records that the model already tried the obvious
alternative - letting a man take up the least crowded trade his village carries - and removed it, because it made him
switch 1,679 times in twenty years and pushed every village harder into one trade. A man's trade is inherited from his
family, and the inheritance is what puts half a village into the same work.

So the earlier sentence needs its correction: the crowding is real and it is the block, but it cannot be undone by giving a
village more trades, and the model has already recorded that the cheap way of spreading men does not work either. What is
left is the harder question - apprenticeship, schooling, or a man taking up a trade his family does not hold - and it is a
change to how the model raises people, not to how many trades a village lists.

## Where this leaves the build

The chain is complete and every link is measured. The next change is in how a man comes to his trade, and it has to be
measured against the model's own recorded failure, or it will reproduce the thrash that got the last attempt removed.
