# A household that was actually formed

`src/ai/noor-brain/Courtship.ts`. Reads what a man actually has (Life.ts: his trade, what it brings, his skill, his village) and what his
house stands for. Writes the record of a household formed and the bridewealth agreed between two houses, as a claim. Moves no gold. New
file, nothing existing touched.

## Why it exists

In Life.ts, marriage was a flag set by a coin, and the child decision sat on top of that flag. The owner's rule: a household that was
actually formed is worth more than a birth out of a flag.

## The sequence, in his own shape

1. **The ask.** The man goes to the girl's household to ask for her, and he goes with his father and his mother only, nobody else. It is a
   visit to a house. It costs him standing whether the answer is good or bad, and more when it is bad, because a refusal is known in a town.
   Her household answers on what he brings and what his house stands for; she answers for herself.
2. **The papers.** After a yes, a marriage permit from the police office and from the population registry. The police office is the
   owner's own naming and is in the world because he said it; nothing beyond it was added.
3. **The household.** Then the two of them carry on with their ordinary life. No ceremony, no separate wedding event.

Before any of it, he has to be in a position to ask: his own house, a living that carries a wife as well as himself, and the years for it.

## Measured: 150 men and 150 women, 15 years, seed 515

| | |
| --- | --- |
| asks made | 536 |
| answered yes at the house | 59 |
| cleared the papers | 58 |
| men married | 58 of 150 |
| refused because his house could not promise the bridewealth | 437 |
| refused by her people | 24 |
| refused by her | 16 |
| refused at the papers | 1 |
| weddings that took the wife out of her village | 26 of 58 |
| bridewealth, median | 324 silver |
| the men who married, and whether they can carry a household | 58 of 58 can |

- **The ones who marry are the ones who can carry it.** Every married man's trade brings at least what a household of two costs, and no
  man who could not carry one got as far as a wedding.
- **A refusal says which of the three said no**: his house could not promise the bridewealth, her people did not think he brought enough,
  or she did not want him.
- **A wedding moves people between villages**: 26 of 58 brides left their own village, because where his trade is carried decides where the
  household lives.
- **The ask has a price.** Standing falls with every visit, and a man does not ask a house every year: three years pass before he is seen
  asking again. Over fifteen years the median standing of the men of the town ends at 0.37.
- Three seeds: 536 / 503 / 528 asks, 58 / 66 / 54 weddings, 1 / 3 / 1 refused at the papers.

## What is measured and what is chosen

- **Measured:** every number above; that no gold moves; that only men who can carry a household marry; that the papers can refuse; that
  some brides move village and some stay.
- **Chosen, not measured:** what a wife costs a month (8 silver, the same as a mouth in Life.ts); the weights in what her people weigh and
  what she weighs; the bridewealth base of 120 silver and its multipliers; that a house will not promise more than half a year of what it
  brings; that a man waits three years between asks; that the police refuse a man with no face left or an open feud, and that the registry
  wants an address and a trade that carries a household.

Research: marriage is a two-sided bargain over a household, and its terms include a transfer between the households (Becker, "A Theory of
Marriage: Part I", 1973). In an agrarian society that transfer is bridewealth, and its size follows the standing of the two houses rather
than a fixed sum (Goody and Tambiah, "Bridewealth and Dowry", 1973). The ask is made by the family, not by the man alone, because a
marriage joins two houses (Radcliffe-Brown, "African Systems of Kinship and Marriage", 1950). Where a couple lives after it follows the
common residence rule of settled farming societies, and it is what moves women between villages (Murdock, "Social Structure", 1949).

## Failures measured on the way, kept

1. **Every man asked every year.** Without a wait between asks, 150 men made 2,100 asks in fifteen years and their standing drained to
   nothing, so the police refused almost everyone and one man in the town married. A refusal is known, so a man waits three years.
2. **She never refused.** The first weighing of what she thinks of him had a floor above the line at which she says no, so her own answer
   could not come out as no: 1,250 of the refusals were hers in name only. The floor is now below the line, and she refuses when she means
   it.
3. **Grown men with no standing.** The town was built out of newborn records, so every grown man carried the standing of a newborn, and the
   police office refused nine yeses in ten. A grown man with a trade has standing of his own; that is a fault in how the test built the
   town, not in the gate.

## What it does not do yet

- The police office and the population registry exist only here, as gates. The game's own offices (housing, labour, marriage) are not
  consulted, and the paper the game actually prints is not the paper this layer asks for.
- A household is not a thing yet: there is no household record with a head, a roof and a shared purse, so what a wedding forms is still two
  records that both say married.
- Divorce, a second wife, and a widow remarrying are all absent.
- Nothing yet happens to the bridewealth after it is agreed: no instalments, no default, and no return if the household fails.

## Wiring

| hook | what it does | status |
| --- | --- | --- |
| `readyToCourt(rec, m, wives)` | whether he is in a position to go and ask | stack-only: no live caller |
| `askForHer(suitor, sm, father, mother, bride, bm, closeness, seed)` | the visit, and what her house and she answer | stack-only: no live caller |
| `papersFor(suitor, sm)` | the police office and the population registry | stack-only: no live caller |
| `homeAfterWedding(suitor, bride)` | where the couple lives | stack-only: no live caller |
| `bridewealthFor(suitor, sm, bride, bm)` | what the two houses agree, as a claim for the game's transferGold | stack-only: no live caller |
