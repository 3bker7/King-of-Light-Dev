# The one-way town flag, on all three seeds, and what to do about it

Follow-up to `docs/NOOR-BRAIN-TOWN-FLAG-2026-12-10.md`, which measured seed 7 only. Same counterfactual on the other two seeds.

## Measured (clearing the town flag each year for anyone whose household holds land; year 400)
| Seed | People, as the game is | People, with the flag cleared | Change | Town-flagged people left | People cleared over the run |
| --- | --- | --- | --- | --- | --- |
| 7 | 75,273 | 239,710 | 3.2 times | 251 | 23,377 |
| 5 | 67,396 | 231,355 | 3.4 times | 202 | 29,026 |
| 13 | 43,982 | 206,457 | 4.7 times | 194 | 29,415 |

The same direction on all three seeds, and it is not small: the kingdom ends three to five times larger, with almost no towns left at all. So the one-way flag is not a labelling detail. It is what keeps the urban path in place, and clearing it turns every kingdom back into a country of farms.

## Plain words for the owner
- In the game, a family that moves from the land to a town is marked as a town family, and nothing ever unmarks it. If that family later gets land again, it still counts as a town family, and so do the children.
- By year 400, nine in ten people marked as town people live in a household that farms land. The towns' workforce is counted from that mark, so the towns are much smaller than the mark says.
- When I clear the mark for people who have land, the kingdom ends three to five times bigger on all three seeds I tried, with the towns nearly empty. So the mark is doing more work than it looks: it is the thing that keeps a kingdom from turning back into farms.
- That is why I have not patched it. It changes the balance, not just the bookkeeping, and the size is the owner's call.

## The one line, if he wants it
In the kingdom code, next to the migration that sets the flag (line 570 to 586 of `KingdomEconomy.ts`), after the year's land has been settled:

```
for (let p = 0; p < n; p++) if (w.urban[p] === 1) { const hi = h.inv[p]; if (hi >= 0 && h.land[hi] > 0) w.urban[p] = 0; }
```

Before: a town-flagged person in a household with land stays town-flagged for life, and passes it to his children.
After: the flag follows the land, so a family that goes back to the land counts as farm labour again.
What it does: the kingdom stays agrarian and grows three to five times larger by year 400 on the three seeds measured. Whether that is the world the owner wants is his decision.

## Limits
Three seeds, 400 years, the flag cleared once a year, no other change; the counterfactual is in my own runner, not the game.
