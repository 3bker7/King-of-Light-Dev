# The flight write, and the fourth weakness it found: there is no way back from the town to the land

Two things in this note: what the long riot probe reads past year 400, and what happens when the flight channel writes.

## The riot probe at the horizon it reached
The probe was meant to run to year 1000. It reached year 573 (seed 7, small write) and 683 (seed 13, small write) before the run's time ran out; the runs resume from their saved points.

| Seed | Common year | People, no write | People, small write | Change |
| --- | --- | --- | --- | --- |
| 7 | 573 | 106,674 | 104,598 | -1.9% |
| 13 | 683 | 135,451 | 99,934 | -26.2% |

Seed 7 was +19.4 percent at year 400 and is -1.9 percent at 573. So the difference does not settle and does not keep its sign: it wanders as the two kingdoms pass through different years of their own cycles. That strengthens the earlier conclusion rather than changing it.

## The flight write
Design choice: a flight year turns the landless people into town dwellers, which is the only state in this model that is off the land. Two sizes: every landless person, and one in twenty of them per flight year. Seeds 7, 5, 13, year 400.

| Seed | People, no write | All landless move | A twentieth moves |
| --- | --- | --- | --- |
| 7 | 75,273 | 10,719 (-85.8%) | 23,763 (-68.4%) |
| 5 | 67,396 | 7,340 (-89.1%) | 27,944 (-58.5%) |
| 13 | 43,982 | 8,994 (-79.6%) | 16,049 (-63.5%) |

## Why it collapses, and what that means
- In this economy the landless adults are the farm labour force, and the towns have a limited number of posts. Moving them into the towns takes the hands off the fields and puts them where there is no work, so the kingdom loses its harvest and its people within two centuries.
- Worse, the move is one way: nothing in the model sends a townsman back to the land. Read in the code: `KingdomEconomy.ts` line 582 is the only place that sets a person's town flag to one, and no file sets it back to zero. So every flight year is a ratchet, and over the hundred and fifty-odd flight years in a run it empties the countryside whatever the size.
- So the flight channel cannot be built on the urban flag. It needs either a return path from the town to the land, or a different meaning: households leaving the kingdom altogether, which this model has no way to do today.

## Decision taken (design choice, not a measured result)
No patch for flight. The riot patch stands as the one channel with a write. Before flight can write, the model needs a way back from the town to the land, and that is a change to the game, not to the politics layer, so it goes to the owner as a finding with the measurement above rather than as a patch.

## Limits
Three seeds, 400 years, one runner, all in my own space; the flight write moves a person's town flag and nothing else.
