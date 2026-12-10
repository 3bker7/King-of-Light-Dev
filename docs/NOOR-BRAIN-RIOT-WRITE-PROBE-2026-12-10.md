# Giving the riot channel a write: first measurement

Follow-up to `docs/NOOR-BRAIN-POLITICS-WRITES-NOTHING-2026-12-10.md`. The question there was whether a channel that fires in almost every year can be inert. This note measures what happens when the riot channel does write, using a probe in my own scratch runner, not a change to the game.

## The probe (design choices, named, not measured results)
A riot year does three things, all in the runner after the political reading:
- the crown loses a tenth of its gold (`treasury * 0.90`);
- a twentieth of workshop capital is burned (`f_capital * 0.95` per firm);
- a twentieth of household capital is burned (`cap * 0.95` per household).
The sizes were chosen to be visible, not to be realistic. Two control arms were run: no write, and gold only.

## Measured (seeds 7, 5, 13, years 1 to 400, age fix on, same runner)
| Seed | Riot years (no write / write) | First year the paths differ | People at 400 (no write / write) | Change |
| --- | --- | --- | --- | --- |
| 7 | 177 / 147 | 2 | 75,273 / 79,439 | +5.5% |
| 5 | 198 / 173 | 2 | 67,396 / 56,853 | -15.6% |
| 13 | 146 / 138 | 1 | 43,982 / 25,454 | -42.1% |

Gold only against gold and capital, at year 400:
| Seed | People, no write | Gold only | Gold and capital |
| --- | --- | --- | --- |
| 7 | 75,273 | 79,507 (+5.6%) | 79,439 (+5.5%) |
| 13 | 43,982 | 38,329 (-12.9%) | 25,454 (-42.1%) |

## Reading
- The channel is not inert once it writes: the two paths differ from the first riot year, before any other difference has time to build, and the difference compounds into tens of percent of the population by year 400.
- The size and even the sign of the end difference depend on the seed and on which part of the write is on. Seed 7 ends with more people under the write and seed 13 with fewer than half. That is the same path sensitivity the decision-chain trace found, now driven from the political side.
- The gold part is weak where the kingdom is thin: the early treasury is near zero, so a tenth of it is nothing, and the capital burn is what bites. That is a fact about this economy, not a choice.
- A write that fires in 40 to 50 percent of years compounds fast. A twentieth of the capital burnt in half of all years is roughly a halving every fourteen riot years, which is far too strong to be a default. So the mechanism is settled and the number is not: the size has to be chosen against the outcome the owner wants, and named.
- Limits: three seeds, 400 years, one runner, one set of sizes; the probe lives in my own space and is not a patch to the game.

## Decision taken (design choice, not a measured result)
The write belongs in the politics layer, behind a switch that is on only for kingdoms the model runs (never the player's crown), and it must be small enough that a riot is a cost and not a catastrophe. The next unit measures the same probe with the capital burn at one hundredth a year and the gold at a twentieth, on the same three seeds, to find the size at which the channel costs something without deciding the kingdom. Nothing is proposed to the owner until that size is measured.
