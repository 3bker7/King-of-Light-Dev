# Where the six candidates stand

One page for the six improvements the outside pass ranked, each with the gate it was given before it ran, what the gate
returned, and the one thing about it that is still unproven. Every test count is from a run of that file today.

| # | candidate | gate, written before the run | result | verdict |
|---|---|---|---|---|
| 1 | a balance sheet per household | two kingdoms with the same total wealth and different distributions should behave differently | run since: two kingdoms 1.9% apart in total net wealth (579 and 591 coin) collected tax 10.2x apart over forty years (35.10 and 3.43) while nearly equal in the fortieth year (4.03 and 3.74); the pass itself measured the tax base instead (cash 0.6 against net wealth 94.0 coin at year forty) | **adopted; its gate passes on the record, not the year** |
| 2 | political decisions leave a permanent mark | matched kingdoms, and the year each variable first diverges | passes: the concession moves the effective rate 0.1800 to 0.1350, treasury at year two or six, prices at three or seven, poverty at thirty-one or fifty-nine | **adopted; its first "before" was wrong and is corrected** |
| 3 | a household welfare reading instead of one poverty number | two kingdoms the headline calls the same must be different societies | passes: 1.19 points apart on the headline, 8.3 points apart in chronic poverty, 4.7 in hunger | **adopted** |
| 4 | a memory for each social group | two groups identical today, different records | passes: same two landless households today, 14 against 16 years of need and 5 against 8 in the longest run | **adopted** |
| 5 | a real public finance system | equal revenue, unequal steadiness; the bills bite; one instrument cannot be tested | passes 5 of 5 seeds on both gates, but the spread is arithmetic: a grain share falls exactly as far as the harvest | **adopted, the gate is weak** |
| 6 | class mobility beyond birth, death and land | movement exists; the wealth ordering is not handed on; children against parents | first two pass 5 of 5; the third cannot be asked, because nothing links a child to a parent | **adopted for what it can read** |

| # | what landed | commit | tests |
|---|---|---|---|
| 1 | `EconomyHouseholdBalanceSheet.ts` | 50c66ae | 18 |
| 2 | `EconomyDivergenceTrace.ts` | 4143e3b | 19 |
| 3 | `EconomyHouseholdWelfare.ts` | ecd2301 | 36 |
| 4 | `EconomyGroupMemory.ts` | 3c08044 | 38 |
| 5 | `EconomyPublicFinance.ts` | 7b9a0f5 | 30 |
| 6 | `EconomyClassMobility.ts` | 81db9cb | 24 |

Plus the poverty fix itself, measured again on the current model: `EconomyMeasuredRelief.ts`, 27 tests, and on a fresh
copy of the current source it takes the poverty median from 19.2% with no line to 0.0% at years forty, eighty and a
hundred and twenty, with one seed of ten at 18.5% at year forty because the line hit its spending cap.

## The one thing unproven in each

1. **The balance sheet's gate passes on the record, not the year.** Two kingdoms 1.9% apart in total wealth collected
   tax 10.2x apart over forty years and are nearly equal in the fortieth; why one taxed steadily and the other barely
   taxed at all is not diagnosed yet.
2. **The trace is a reading, not a cause.** It says which variable moved first; it does not say the concession caused it,
   and its first "before" came from a stale copy and was corrected.
3. **The asset-poor category counts nobody** in this model: zero households in every seed at year forty.
4. **The influence field is a stand-in** (the group's share of adults), and no concession or promise exists in the model
   to exercise those parts of the account.
5. **The instruments are not wired**, and the shocks are the caller's percentages, not the model's own bad harvest.
6. **Apprenticeship, schooling opening a trade, marriage across class: none of it exists.** The pass measured the
   movement that exists; it did not add a way to move.

## What none of the six did

None of them is wired into the model, because the standing rule is new files only. Each is a module with tests and a
measured before-and-after, ready for the day a change to the working copy is authorised. The three decisions that would
let the model use any of it are the same three that have been waiting: the wage share, the game's batch speed, and the
tax.
