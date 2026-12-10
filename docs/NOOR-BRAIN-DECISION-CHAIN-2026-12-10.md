# Political-decision-mark candidate, first step: when does a decision first show up, and in what order?

The outside pass's second improvement (`docs/NOOR-BRAIN-COMPILED-OUTSIDE-2026-12-07.md`, item 2) asks that a political decision leave a permanent mark, with the test: run matched experiments and record the year each underlying variable first diverges. This is that test on the seven fixed sweep pairs (old side against concession side, `fx-` runs with the age fix). Measurement of what the model already does; nothing built. Nothing from the outside pass counts until measured here; this is the measurement of its test, not a verdict on its proposal.

A variable counts as diverged in the first year the two sides' logged values differ by more than one billionth.

| Seed | First townsmen crisis, old / concession | Order in which variables first differ (variable@year) |
| --- | --- | --- |
| 7 | 474 / 112 | charge, towns' weight, standing, elite loyalty, opinion @113; treasury @119; hunger, landed, landless, people @210; price @211; towns @212; base rate @475 |
| 13 | none / 118 | charge, towns' weight, standing, elite, opinion @119; treasury @133; hunger, landed, landless, people @688; towns @689; price @699 |
| 17 | 675 / 114 | charge etc. @115; treasury @145; base rate, hunger, landed, people @676; landless @677; price @677; towns @678 |
| 5 | none / 101 | charge etc. @102; treasury @117; hunger, landless, people @354; landed, towns @355; price @357 |
| 777 | 713 / 91 | charge etc. @92; treasury @106; hunger, landed, landless, people @644; price @647; towns @648; base rate @714 |
| 4242 | 462 / 82 | charge etc. @83; treasury @97; base rate, people @463; hunger, landed, landless @464; towns @465; price @470 |
| 20261205 | 612 / 899 | everything @613 (the old side's crisis at 612 comes first here) |

## What this shows
- In every seed where the concession side answers first, the chain runs in the same order: the charge the towns read, and with it standing, elite loyalty and opinion, change the very next year; the crown's treasury differs 7 to 31 years after the decision (7 on seed 7, 15 on 13, 31 on 17, 16 on 5, 15 on 777, 15 on 4242); the people, hunger and land-holding picture differs only much later (year 210 on seed 7, 354 on seed 5, 644 on seed 777, 688 on seed 13).
- On seeds 17, 777 and 4242 the later split lines up with the old side's own first crisis (676, 644 to 714, 463), where it halves the base rate; on those seeds the household picture diverges at the old side's crisis, not at the concession. On seeds 7, 13 and 5 the household split comes with neither crisis (seed 7: 210; 13: 688; 5: 354); the cause is not identified here.
- Reading limits: seven seeds, one run per arm. "Diverged" is any difference, so a later split can be a small knock-on of an earlier one.

## What it does not show
Nothing here says the model needs a permanent mark built in. It shows the decision does leave a trace in the fiscal chain within a year (charge, standing) and in the treasury within a few decades, and that the household picture splits much later and, on three seeds, with no crisis near it. Whether to build the mark is left open; the next step if wanted is to trace the splits at 210 (seed 7), 354 (seed 5) and 688 (seed 13) back to the first variable that moves.

Correction: the first version of this file gave the treasury lag as 6 to 34 years in a muddled parenthetical; the figures above are counted from the table (decision year to first treasury difference).
