# Villages too thin, and a birth rate at a third of what a real society runs

16 December 2026. Fifth and sixth measurements in the chain from `docs/NOOR-BRAIN-FORMATION-2026-12-16.md`. The fourth
(`docs/NOOR-BRAIN-CROWDING-2026-12-16.md`) found that every man under the household line would clear it if his trade were
not full. These two ask why the trades are full, and whether a bigger kingdom would fix it.

## The villages are a handful of men each

`runKingdom`, forty people, a hundred years, seed 3 and seed 7, counting the trades each village actually carries:

| village (40y, seed 3) | men | trades | largest trade |
|---|---|---|---|
| waha | 5 | 3 | herb, 3 of 5 (60%) |
| nakhil | 4 | 2 | bake, 2 of 4 (50%) |
| rimmal | 5 | 2 | porter, 4 of 5 (80%) |
| ayn | 1 | 1 | bake, all of it |
| ghadir | 7 | 2 | fish, 5 of 7 (71%) |
| safa | 6 | 4 | jewel, 2 of 6 (33%) |

Six villages, twenty-eight men between them, one to four trades each, and one trade taking half to all of the men in
almost every village. The crowding that cuts a man's pay by half is not a modelling accident; it is what a village of five
men is.

## A bigger kingdom does not escape it, but it does carry more households

Same seed, same hundred years, three starting sizes:

| starting people | end | births | marriages | households | couples with a wife of child-bearing age |
|---|---|---|---|---|---|
| 40 | 30 | 66 | 18 | 4 | 3 |
| 200 | 114 | 280 | 89 | 19 | 9 |
| 500 | 334 | 727 | 221 | 55 | 32 |

Marriages and households scale with the kingdom, and the crowding falls - at five hundred people only twenty of
eighty-eight men of marrying age are under the line, against all three of three at forty. But every size still shrinks over
the century.

## The reason every size shrinks: the birth rate is a third of what a real society runs

| starting people | crude births per thousand per year | crude deaths per thousand per year |
|---|---|---|
| 40 | 14.5 | 16.7 |
| 200 | 13.0 | 17.0 |
| 500 | 13.7 | 16.9 |

A pre-industrial society runs about thirty-five to forty births and thirty to thirty-five deaths per thousand. The model
runs thirteen to fifteen births and seventeen deaths, at every size, so it loses people steadily: deaths exceed births by
about a fifth everywhere, and no arrangement of villages, trades or marriages changes that, because both rates are set by
the demographic layer itself.

## What this means for the next version

Two separate corrections, and they are not the same correction:

1. **The birth rate is too low by a factor of about two and a half.** That is the fertility rule's baseline and the
   marriage funnel together. The marriage work has removed the obvious blocks - income, crowding, geography - and the rate
   is still far under a real society's, which points at the baseline itself and at how few years a woman spends in a
   marriage that could produce a child.
2. **The death rate is too low by about half.** Seventeen per thousand is a society with modern survival and pre-modern
   births, and that combination cannot grow. Either mortality is raised toward a real pre-industrial level, or the model is
   describing a world that is not this one.

The two have to be set together, or a kingdom will either explode or fade for reasons that have nothing to do with its
king, its economy or its politics. That is the next piece of work, and it is a calibration decision rather than a
mechanism: what world is this, and what do people die of in it.
