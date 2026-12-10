# The workshops are the town class, and the door to a workshop is shut to seven in ten who could open one

Follow-up to `docs/NOOR-BRAIN-OPEN-DOOR-2026-12-10.md`. If demand sets the town class, what sets demand?

## What the code does (read, not inferred)
- The hands the workshops want is firm capital times a constant: `labor_demand_firms = firmCap * firm_labor_per_capital` (`KingdomEconomy.ts` line 499), with the constant at 0.3 hands per unit of capital.
- Firm capital is built by founders. A founder must be an adult who carries the town flag, hold more than the entry saving, have skill above 0.95, and pass the entry cap of five in a hundred of the town-flagged people per year (`KingdomEconomy.ts` lines 442 to 450).

## Measured (seeds 7, 5, 13, year 400)
| Seed | Firms | Firm capital | Hands wanted | Adults who meet the entry bar | Of those, town-flagged | Of those, not flagged |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 476 | 16,743 | 5,108 | 3,856 | 861 | 2,995 (78%) |
| 5 | 579 | 4,721 | 1,629 | 11,048 | 2,639 | 8,409 (76%) |
| 13 | 555 | 6,882 | 2,375 | 7,418 | 2,361 | 5,057 (68%) |

## Reading
- The chain is: firm capital sets the hands wanted, the hands wanted set the town class, and firm capital is built only by founders who carry the town flag.
- Seven in ten of the adults who have the savings and the skill to start a workshop cannot, because they were born outside the town flag or moved back to the land. So the town class is not held down by the towns' appetite or by the double count in the labour books: it is held down by who is allowed to open a workshop.
- This is the same one-way flag as before, now seen from the founding side rather than the hiring side. One stale label limits hiring, founding, and through both the political townsmen.
- The entry cap is not the binding constraint: five in a hundred of 2,687 town-flagged adults allows 134 entries a year, and there are 476 firms after 400 years.

## What a real town class needs, revised
1. The founding door opens for anyone with the savings and the skill, not only for the flagged: that is the change with the most room behind it.
2. The hiring door opens to anyone the workshops want, whatever their birth label.
3. One job per adult in the books.

All three are in the owner's file, and all three are one subject: the town flag is doing the work of a class, and it should be doing the work of a place.

## Limits
Year 400 only, three seeds, one runner; the entry bar is read from the kingdom's own config at that year, not from the code's constants at every year.
