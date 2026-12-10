# The town flag is a one-way label, and it is carrying more weight than it looks

Found while trying to give the flight channel a write. Question: who does the model think is a townsman?

## What the code does (read, not inferred)
- `KingdomEconomy.ts` line 570 to 586: a landless family "follows the better wage" into the towns, but only when the towns are short of hands (demand above supply), the town wage beats the farm wage by `migrate_pull`, and the kingdom's freedom allows moving. The move sets the town flag on every person in the household.
- That is the only place in the whole economy that sets the town flag (line 582), and no file ever clears it. A household that later buys land keeps its town flag, and so do its children.

## Measured (seeds 7, 5, 13, year 400, no politics write)
| Seed | People | Town-flagged people | Of those, in a household that holds land | Adults the game's own migration moved over 400 years |
| --- | --- | --- | --- | --- |
| 7 | 86,116 | 4,448 | 4,135 (93%) | 0 |
| 5 | 73,676 | 8,691 | 7,979 (92%) | 4,162 |
| 13 | 43,982 | 6,107 | 5,581 (91%) | 5,805 |

So nine in ten town-flagged people live in a household that farms land. The flag is inherited at birth and never corrected.

## Why it matters
- The town labour supply is counted from this flag (`KingdomEconomy.ts` line 516, `516` and `526`), so the towns' workforce includes people whose household farms. The town sector is smaller than it looks and the flag is not a record of who works where.
- It also means the flight channel cannot be built on this flag, and the flight measurement in `docs/NOOR-BRAIN-FLIGHT-WRITE-2026-12-10.md` measured the effect of forcing the flag, not of the game's own migration.

## Counterfactual: a return path, seed 7 only
Clearing the flag every year for anyone whose household holds land, to year 400: 239,710 people against 75,273 with no clearing; 251 town-flagged people left at the end; 23,377 people cleared over the run. The kingdom stays agrarian and grows far larger, because the towns' labour supply collapses and the hands stay on the fields.
So the one-way flag is not a small bookkeeping detail: it is holding the whole urban path in place. Changing it is a balance change, not a bug fix.

## Correction to the flight note
That note said the flight write collapses the kingdom because there is no way back from the town to the land. The measurement stands, but the reason is narrower: forcing the flag moves people into a town sector that cannot hold them, and the flag never comes back off. The game's own migration, with its gate, is a different thing and was not measured here.

## Not done
The return-path counterfactual on seeds 5 and 13 (the runs did not finish in the time available). The size of the change on those seeds is unknown.

## Decision taken (design choice, not a measured result)
This goes to the owner as a finding, not a patch: it changes the kingdom's balance by a factor of three on the one seed measured, so it is his call, and it is his file. The patch I would write, if he wants it, is one line next to the migration: clear the town flag when a household's land rises above zero.
