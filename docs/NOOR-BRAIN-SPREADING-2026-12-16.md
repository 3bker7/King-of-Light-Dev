# Three ways to spread a village's men, and none of them works

16 December 2026. Follows `docs/NOOR-BRAIN-VILLAGE-CAPACITY-NOTE-2026-12-16.md`, which found that adding trades to a
village does not stop one trade taking half its men. This tries the other two levers and records both as negative.

## What was tried

`docs/NOOR-BRAIN-SPREADING-HOOKS-2026-12-16.patch` adds two measurement hooks, both off by default:

- `crowdWeight`, how hard a full trade pushes the next boy away from it when he takes up a trade at fourteen. The model's
  own value is 2.5.
- `setFitFloor`, the fit an unsuited trade gets in a village. The model's own value is 0.35, which is what makes a village
  concentrate in the three or four trades its ground suits.

## What it measured

`runKingdom`, a hundred years, seed 3, counting the average share of the largest trade in a village and the men of marrying
age under the household line:

| change | starting people | people at the end | trades per village | largest trade | men under the line |
|---|---|---|---|---|---|
| none (crowd weight 2.5, fit floor 0.35) | 500 | 312-334 | 3.8 | 53% | 34 of 86 |
| crowd weight 6 | 500 | 284 | - | 53% | 30 of 72 |
| crowd weight 12 | 500 | 275 | - | 51% | 35 of 77 |
| crowd weight 25 | 500 | 256 | - | 56% | 44 of 79 |
| fit floor 0.6 | 500 | 265 | 4.0 | 47% | 24 of 66 |
| fit floor 0.8 | 500 | 255 | 4.0 | 45% | 18 of 60 |

## What it means

**Neither lever spreads the men.** Strengthening the crowding response tenfold moves the largest trade from fifty-three to
fifty-six per cent - nothing, and it costs people. Raising the fit floor, which is the knob that decides how many trades a
village can carry at all, moves the largest trade from fifty-three to forty-five per cent and the trades per village from
3.8 to 4.0 - a little, and the kingdom ends smaller.

**The concentration is structural.** A village's ground suits three or four trades, the men take up the trades their ground
suits, and every lever available inside the trade-assignment rule either does nothing or costs more than it gains. That is
three separate attempts now - more trades listed, a harder crowding response, a flatter fit table - and all three are
recorded here as failures, which is worth more than the attempts themselves.

**What that leaves.** The concentration cannot be fixed inside a village of twenty or forty men whose ground suits four
trades. It can only be fixed by making the settlement bigger in a way that brings trades with it, or by giving a man a
trade his ground does not suit but a market does - which is what a town, a road or a trade office is for in the game's own
economy. That is the economy the game actually runs, not the town simulation this chain has been measuring, and it is where
the next version's capacity work belongs.

The chain, complete: the birth rule was wrong and is corrected; the town holds few couples; the block is a man's income;
the income is set by crowding; the crowding is a village of five men; adding trades does not spread them; strengthening the
crowding response does not spread them; flattening the fit table does not spread them. The next version has to be built on
settlements that carry enough work, not on a rule that tells men to spread out.
