# Opening the door: the town class is limited by demand, not by the flag

Follow-up to `docs/NOOR-BRAIN-TOWN-CLASS-2026-12-10.md`, which put the door first. This tests it: the town flag is set every year to follow landlessness, so every landless adult may be hired in town and nobody with land may, and nothing carries over from birth.

## Measured (seeds 7, 5, 13, year 400, against the same seeds as the game is)
| Seed | People as the game is | People with the door open | Adults hired in town | Townsmen share | Share of years in voice |
| --- | --- | --- | --- | --- | --- |
| 7 | 86,116 | 104,453 (+21%) | 1,712 to 2,159 | 3.9% to 4.1% | 12% to 0% |
| 5 | 73,676 | 116,886 (+59%) | 1,579 to 3,227 | 4.1% to 5.3% | 56% to 0% |
| 13 | 43,982 | 46,061 (+5%) | 2,361 to 1,144 | 9.8% to 4.6% | 20% to 8% |

## Reading
- The kingdom grows when the door opens, by five to fifty-nine percent, and the towns hire more on two seeds out of three. So the door does matter to the kingdom.
- But the town class does not grow: it stays between four and five adults in a hundred on all three seeds, and on seed 13 it falls. Hiring is capped by how many hands the workshops ask for, and that is a much smaller number than the people who could now apply.
- So I had the priority wrong in the last note. The door is not what makes a town class; the workshops are. Opening the door changes who can be a townsman, not how many there are.
- The voice channel follows the same fact: with the door open it disappears on seeds 7 and 5 and drops from 20 to 8 percent on seed 13, because voice fires on the townsmen share and the share stays under the two-in-a-hundred line in most years.

## Limits
Year 400 only; the flag is set from the previous year's land, so a household that gains or loses land is a year late; three seeds; one runner.

## Decision taken (design choice, not a measured result)
The next unit looks at what sets the workshops' demand for hands, because that, not the door and not the double count, is what a town class is limited by.
