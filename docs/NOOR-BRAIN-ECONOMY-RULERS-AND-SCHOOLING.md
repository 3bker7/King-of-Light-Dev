# The education seam and the line of rulers, ported

NEW FILE. What moved from the reference (release v3) into the repo, what the numbers say, and what did not move.

## 1. What was ported

| from the reference | into the repo | new or revised |
| --- | --- | --- |
| `society.Education` (13 fields) | `EconomyEducation.ts` | new |
| `society.Society` gains education | `EconomySociety.ts` | revised (my own file) |
| the schooling step in `engine.py` | `KingdomEconomy.ts` | revised (my own file) |
| `rulers.py` (5 characters, succession, spending, reign log) | `EconomyRulers.ts` | new |
| `school_years` on a person | `EconomyWorld.ts` | revised (my own file) |
| the ruler hook and the education columns | `Economy.ts` | revised (my own file) |

The culture and authority seams were already in the repo from the economy port (`EconomySociety.ts`), and the reference's
`society.py` is unchanged between releases except for the education block, so what that item needed was the education
seam attaching to the same `Society` object. Every one of the seventeen culture, authority and freedom fields, and all
thirteen education fields, is now read somewhere in the engine.

## 2. The education seam, measured

The reference was run for fourteen education settings over forty years on seed 20261205, and the port was run the same
way. Every row of every run is in `tests/fixtures/kingdom-rulers-education.json`, written by the reference itself.

- **The same people, year for year, in all fourteen settings.** No population differs in any year of any run.
- **The same number of children in school, year for year.** No count differs.
- **The same share of adults who ever went to school, and the same years behind them.** Exact.
- **The living standard agrees to 3.5 parts in a hundred million**, which is the port's known last-bit drift in `exp`
  and `pow` (the port document measures it), not the seam.

What the settings did, forty years, from the reference:

| setting | child-years of school | share of adults ever schooled at year 40 |
| --- | --- | --- |
| neutral (the family pays) | 330 | 0.417 |
| the crown pays | 104 | 0.367 |
| shared, half and half | 134 | 0.383 |
| boys only | 163 | 0.200 |
| a dear school (0.4 a child-year) | 320 | 0.417 |
| a free school | 335 | 0.417 |
| school starts at ten | 153 | 0.350 |
| a harder bar (2.4) | 93 | 0.117 |
| better teaching | 347 | 0.455 |
| a workshop needs six years of school | 356 | 0.527 |
| ability from school | 355 | 0.455 |
| no school at all | 0 | 0.000 |

Two of those are worth reading twice. **The crown paying sends fewer children to school than the family paying** (104
against 330): the crown's purse runs out, and the reference sends the children it cannot pay for home, keeping the first
ones in index order. And **a workshop that requires school sends more children**, because the gate changes who opens a
workshop and therefore what a family expects the years to be worth.

## 3. The line of rulers, measured

A hundred and twenty years on seed 20261205, the reference's line and the port's, side by side:

    Horemheb the just (0-19, son); Iufaa the just (19-38, son); Siptah the just (38-46, son);
    Rahotep the just (46-69, son); Intef the just (69-93, son); Ptahshepses the just (93-114, son);
    Rahotep the just (114-120, end)

- **The same king sits on the throne in every one of the 120 years.** Names, characters, heirs and reign years all match.
- **Every reign that ends before the households drift changed the population by exactly the reference's number.**
- **The households agree for the first 75 years**, then the port's known last-bit drift moves a birth and the counts part.
  The plain run (no kings) holds for 85 to 106 years; with kings the crown is paying school fees and relief, so there are
  more transcendental calls and the drift lands at year 76. Same cause, no new defect.

The rulers draw from their own generator, seeded `seed + 7717`, exactly as the reference does, which is why the line of
men is right even where the households have drifted: the succession does not depend on the economy's random stream.

## 4. The characters are authored, not measured

The five kings (`just`, `greedy`, `weak`, `warlike`, `builder`) are five readings of a king written by hand in the
reference, with the reference's own one-line promise for each. They are carried unchanged and marked as authored in the
code. They are not a typology, and nothing in this port claims they are how kings were. The point of them is the same as
in the reference: to see whether a man's choices move an economy at all.

A ruler reaches the economy **only through seams that already existed** - tax, relief, property rights, favouritism,
movement, permits, which trades are open, who pays for school, whether girls go - plus the crown purse for war, building
and the court. He never touches a price or a decision directly, which is why the port needed no new arithmetic.

## 5. Two distinctions that must survive, and do

1. **The world's brakes sit behind `limits_enabled`, off by default.** Famine, crowding, tired land and a technology
   frontier are in the reference and are **not ported here**: they are engine arithmetic, and they are off in the
   reference's validated run. Turning them on is a separate job with its own parity story, and nothing in this port
   pretends they are present.
2. **The emergence floors are authored, not a finding.** The emergence module is **not ported here** either. Its floors
   are hand-chosen numbers in the reference, and if they are ever ported they must carry that label, the way the five
   kings do.

Also not ported, and named so nobody assumes otherwise: `longrun.py` (the long-run driver) and `confirm.py`.

## 6. Where the port differs from the reference on purpose

- `KingdomEconomy.ts` keeps the live/parity modes from the previous wave. Parity is what the numbers above were checked
  in, and parity is the layer to the bit.
- The ruler acts at the start of the year, before the households are read, exactly as the reference calls it; a reign
  ends at the start of a year, and the old man governs that last year.
- The education block is the reference's, including the crown's budget rule: when the purse cannot pay for every child,
  the first ones in index order stay in school and the rest go home.

## 7. Checks

    npx tsx tests/noor-brain-economy-education-test.ts    # 14 checks: the education seam and the line of rulers
    npx tsx tests/noor-brain-economy-parity-test.ts        # 23 checks: the port against the layer, still exact
    npx tsx tests/noor-brain-economy-modes-test.ts         # 29 checks: parity and live modes

All pass. `npx tsc --noEmit` shows no errors in the economy files.
