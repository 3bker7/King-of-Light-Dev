# What a real town class would need, and a correction to what I said last time

## The correction first
I wrote that the townsmen's voice is built on a stale label rather than on people who work in towns. That was too strong, and the code says so. The political layer counts townsmen as the share of adults who are actually hired in town (`EconomyPolitics.ts`, `employedAdults / adults`), which is real work. What is stale is not the count but the door: only a person carrying the town flag can be hired in town (`KingdomEconomy.ts` line 526), and the flag is set once, when a family first moves, and never cleared.

## Measured (seeds 7, 5, 13, year 400, no other change)
| Seed | Adults | Town-flagged adults | Actually hired in town | Of those, in a household that holds land | Landless adults on the land | Hands the towns asked for | Townsmen share the politics reads |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | 43,713 | 2,687 | 1,712 | 1,583 (92%) | 3,337 | 5,108 | 3.9% |
| 5 | 38,401 | 5,105 | 1,579 | 1,475 (93%) | 2,766 | 1,629 | 4.1% |
| 13 | 24,042 | 3,687 | 2,361 | 2,218 (94%) | 1,216 | 2,375 | 9.8% |

## What that shows
- The town class is small but real: four to ten adults in a hundred are hired in town, and the voice channel fires from two in a hundred, so voice is mostly telling the truth about who works where.
- The door is the problem. On seed 7 the towns asked for 5,108 hands and only 2,687 adults were allowed to apply, because the other adults do not carry the flag. Meanwhile 3,337 landless adults stood on the land. So the towns are short of hands and the countryside is full of people who cannot take the work.
- Nine in ten of the people who do get town work belong to a household that holds land, and the farm's family labour counts every adult in the household (`fam[i] = min(h.n_adults[i], need[i])`), so those same people are counted as farm hands as well. The same adult is doing two jobs in the books.
- And because the flag never clears, the class cannot grow from the countryside: only people already inside the door can be hired. That is why clearing the flag emptied the towns entirely in the last measurement, and why the townsmen's crisis route, which needs four adults in ten, can never fire.

## What a real town class needs (design choices, named, not measured)
1. The door opens for anyone the towns want to hire, not only for the flagged: the town hiring pool should be adults who are not needed on a farm, whatever their birth label.
2. One job per adult in the books: a person hired in town should not also be counted as family labour on the farm.
3. The class should be counted by work, which the political layer already does, so the politics can stay as it is once the first two are fixed.

## Limits
Three seeds, year 400 only; one runner; the numbers are a single year's reading, not an average over years.

## Not done
Nothing built or patched. The three changes above are changes to the kingdom's labour market, which is the owner's file, so they go to him as a finding with these numbers.
