# Kingdom economy layer: interface

An economy a game model can carry. The game asks for a year, gets a plain snapshot back, and
never sees an array or an internal object. The layer never imports the game.

## Files (all new, nothing existing is touched)

| file | what it is |
|---|---|
| `__init__.py` | the public names |
| `api.py` | `Economy`, `Snapshot`, `Citizen`, `Prices`, `simulate` — the whole contract |
| `params.py` | every hand-chosen number, plus `AUTHORED`, the registry that marks each one |
| `society.py` | the seams: `Culture`, `Authority`, `Freedom`, `Society` |
| `engine.py` | the yearly engine (work, firms, prices, tax, shocks, births, deaths, class) |
| `state.py` | people, households and firms as arrays |
| `classes.py` | the class bands, shares, mobility, Gini |
| `_runs.py` | ledger by class, mobility, sensitivity — used by the API, not by the game |
| `example.py` | a worked example of a caller |
| `tests/test_api.py` | 12 tests on the contract |
| `tests/test_engine.py` | 10 invariants on the engine |

## The contract

```python
from kingdom_economy import Economy, Society, Culture, Authority, Freedom

eco = Economy(seed=7)                     # or Economy(config=Config(...), **overrides)
eco.advance(years=1)      -> Snapshot     # one year per call; the game keeps the clock
eco.run_to_population(100_000) -> Snapshot
eco.snapshot()            -> Snapshot     # the current year, without advancing
eco.class_of(income_per_adult_equivalent, basket_cost=None) -> "poor"|"ordinary"|"middle"|"rich"
eco.citizens(limit=None, offset=0) -> list[Citizen]
eco.ledger_by_class()     -> dict          # where each class's money came from
eco.mobility()            -> dict          # born-into vs now, and yearly flows
eco.history()             -> list[dict]    # one row per year already run
eco.society               -> Society
eco.set_society(society)                   # change the rules mid-game
eco.save(path); Economy.load(path)         # a game save continues identically
simulate(years=50, seed=1) -> Snapshot     # one-liner
```

### Snapshot

`year, population, households, classes{poor,ordinary,middle,rich}, median_income_ratio,
mean_income_ratio, gini_income, gini_wealth, prices{food,land,wage_town,wage_farm,basket},
firms, unemployment, urban_share, treasury`

All plain Python. `to_dict()` and `to_json()` give the same data as text. Frozen: a stored
snapshot never changes under the game's feet.

### Citizen

`index, age, sex, class_name, income, wealth, urban, skill, health, household`

## The seams: culture, authority, freedom

Defaults in `Society.neutral()` reproduce the plain economy exactly (a test checks it). Each
field is read at one place in the engine, so a rule from research can be dropped in without
touching the model.

| seam | field | what it does in the engine | default |
|---|---|---|---|
| culture | `thrift_norm` | multiplies every man's own thrift before his saving share | 1.0 |
| culture | `schooling_norm` | divides the income a family wants before it pays for school | 1.0 |
| culture | `trust_strangers` | reserved for trade with strangers (not yet read) | 1.0 |
| culture | `trade_respect` | reserved for the pull of a trade (helper written, not yet read) | all 1.0 |
| authority | `tax_rate`, `tax_threshold` | the crown's tax on income above the threshold | the config's |
| authority | `relief_share` | share of the crown purse spent on the poor | the config's |
| authority | `protected{class}` | who the law protects (not yet read) | all 1.0 |
| authority | `property_rights`, `favouritism` | reserved (not yet read) | 1.0 / 0.0 |
| freedom | `may_move` | whether a family may leave the land for the town | True |
| freedom | `may_own_land` | whether a landless family may claim ground | True |
| freedom | `may_open_workshop` | whether a man may start his own trade | True |
| freedom | `permit_cost`, `forbidden_sectors` | reserved (not yet read) | 0.0 / () |

Fields marked reserved are declared so the research has a place to land, and are honestly not
wired yet.

## Wiring it in (for the builder)

1. Add the folder `kingdom_economy/` as it stands. It imports nothing from the game.
2. In the game, hold one `Economy` per kingdom. Call `advance(1)` when a game year passes.
3. Read `snapshot()` for the numbers the world shows, and `citizens()` for individuals.
4. When culture, politics or freedom rules arrive, fill `Society` and call `set_society`.
5. Do not import `engine`, `state` or `classes` from the game side; `api.py` is the only door.

## Numbers this layer produces (same as the standalone runs)

Seed 20261205: 100,015 people in 294 years. Poor 12.3%, ordinary 0.3%, middle 25.0%,
rich 62.4%. Median income 5.12x essentials, income Gini 0.42, wealth Gini 0.39.
Seed 7: 101,603 people in 324 years, poor 11.8%, ordinary 0.3%, middle 7.3%, rich 80.6%.

The user asked for 30% rich, 35% middle, 20% ordinary, 15% poor. **The layer does not reach
that, and no number was moved to make it.**

## Known defects, written down rather than hidden

1. **The ordinary band (1.0-2.0x essentials) stays near empty in every variant.** The income
   distribution is two-humped: families with enough ground to live well, and families with
   none. A broad class just above subsistence needs small farms, tenancy and a wage between the
   two, and this layer does not have that middle yet. This is the main reason the split misses
   the target. The band is not always empty: it holds 65% of people at a population of 100 and
   empties as the kingdom grows (3.4% at 1,000 people, 1.4% at 5,000, 0.3% at 100,000), while
   the rich band rises from 0% to 62%. The ordinary class in this model is a frontier stage, not
   a settled class.
2. **The shares swing violently for the first ~200 years** before settling: a boom-bust in food
   prices and workshop profits. It needs damping before the trajectory can be called realistic.
3. **Inheritance nets to zero** in the ledger, because estates are split at marriage and a share
   is taken at extinction. That is a design choice, not a measured finding.
4. **Class is read from income, not wealth.** A man with a large holding and a bad year drops a
   class. A wealth test would be steadier; the choice is declared in `params.py`.
5. **No population cap after the target.** `advance()` keeps growing the world; the game decides
   when to stop. `run_to_population()` stops at the target.

## Authored numbers

`params.AUTHORED` marks all 86 fields: `source` is `declared` for the four class bands (a
definition fixed before any run) and `authored` for everything else, with a one-line note saying
what the number does. `params.authored_report()` prints the table. Nothing in the layer claims
to be measured from the world.

## Tests

    python3 tests/test_api.py       # 12 pass: plain data, determinism, save/load, seams, authored
    python3 tests/test_engine.py    # 10 pass: identical founders, bands, no NaN, land, money

## Not in this layer

Culture rules, political rules and freedom rules beyond the seams above; war; a court or a
legal system; guilds; credit and banking; coin debasement. All of those attach at `society.py`
or as a new module beside it.
