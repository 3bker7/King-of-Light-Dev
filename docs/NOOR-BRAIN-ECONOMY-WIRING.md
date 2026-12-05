# The kingdom economy layer: what was added and what does not fit yet

> **Status, later:** this note describes the layer as a Python folder the game would have to reach from outside. It has
> since been ported into the model in TypeScript (`src/ai/noor-brain/economy/`, see `docs/NOOR-BRAIN-ECONOMY-PORT.md`),
> which settles item 1 below and item 2 (the layer's own release fixed the year-zero snapshot). Items 3 and 4 stand:
> the economy still carries prices of its own, and the join to the model's silver and to its own people is not built.

Added as NEW FILES only. No existing file touched, no existing behaviour changed.
- `economy/kingdom_economy/` : the layer exactly as delivered (Python, its own INTERFACE.md, 12 + 10 tests). Both suites pass here (`python3 tests/test_api.py`, `python3 tests/test_engine.py` from inside the folder).
- `src/ai/noor-brain/EconomyPort.ts` : the game-side mirror of the layer's contract (types, a reader that refuses malformed data, and the port a caller would hold). Imports nothing. STACK-ONLY: no live caller.
- `tests/noor-brain-economy-port-test.ts` and `tests/fixtures/kingdom-economy-seed7-year12.json` : 8 checks that the TypeScript side reads a real snapshot the layer wrote (seed 7, year 12) and refuses a missing field, a null, shares that do not sum to one, a missing price and an unknown class.

## Where the interface does not fit how the game runs (not reshaped; for the owner to decide)
1. **Different runtimes.** The layer is Python. The game is a React and Vite browser app (with a small Express server in its dependencies). The game cannot import `api.py`. Something outside the browser has to host it (a service the game's server calls, or a worker), or the layer is ported, or snapshots are precomputed. The port in `EconomyPort.ts` is async for that reason. I have not picked one.
2. **`snapshot()` fails before the first year.** Verified: a fresh `Economy(seed=7).snapshot()` raises `KeyError: 'h'`. A caller must `advance(1)` first, or the layer must be fixed. I did not patch the layer.
3. **Start and scale.** The economy starts from 3 founders (5 people in year 1) and takes about 294 years to reach 100,000. It cannot be started from a kingdom's existing people or villages. `run_to_population(n)` runs it up to a size, but that economy's people are not the game's people. The model's own towns run 30 to 10,000 men over 20 years, so one year per call lines up with the model's clock and the sizes and ages do not.
4. **Two sources of income for the same man.** The model's Life layer pays a man in silver a month from his trade; the economy gives a household an income as a ratio to essentials, with prices of its own. There is no bridge. `class_of()` can class an income on the layer's declared bands, but turning a Life livelihood into its units is a design decision I have not made.
5. **No identity link.** A `Citizen` has an index and a household number; the model's men have their own ids, villages and trades. Nothing joins them.
6. **Gold.** The model's rule is that gold moves only through the game's transfer. The layer has its own treasury and taxes. Wired read-only (the model reads its snapshot) this is no conflict. If anything in the economy is ever allowed to move a man's money, it must go through that transfer, which is a game decision.
7. **The seams** (`culture`, `authority`, `freedom` in `society.py`) are mirrored as types only. Their defaults reproduce the plain economy; several fields are marked reserved by the layer and are not read by its engine yet.

## The layer's own known defects, carried as written and not hidden
The ordinary band (1 to 2 times essentials) empties as the kingdom grows (65% at 100 people, 3.4% at 1,000, 1.4% at 5,000, 0.3% at 100,000); shares swing for about 200 years before settling; inheritance nets to zero by design choice; class is read from income, not wealth; no population cap. Its measured split at 100,000 people (seed 20261205) is 12.3% poor, 0.3% ordinary, 25.0% middle, 62.4% rich, against the 15/20/35/30 target; it does not reach it and no number was moved. The model does not smooth any of this over: the model's own wealth Gini (about 0.31 to 0.36, Kingdom gate) is a separate measure from the layer's (0.39 wealth, 0.42 income) and the two are not claimed to agree.
