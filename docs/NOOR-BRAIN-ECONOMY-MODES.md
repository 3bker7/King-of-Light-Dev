# The economy's two modes: parity and live

NEW FILE. What the economy does now, what it still does not, and the numbers behind both.

## 1. Why two modes

The port has two jobs that pull against each other.

- **Be checked against the layer.** The Python layer is the reference. The only way to know the port is the same
  model is to run the same seed and the same settings and compare the numbers, year by year. A port that reads the
  game's prices cannot be compared to a layer that never heard of them.
- **Run the game.** Live, the economy must use the model's prices, tie every person to a model man by id, and move
  every coin through the game's one gold transfer. None of that exists in the layer.

So a kingdom is declared **parity** or **live** when it is made, and never switched later. Switching mid-run would mix
two arithmetic histories and produce numbers that belong to neither.

| | parity | live |
| --- | --- | --- |
| prices | the layer's own, computed by the layer | the model's, taken before each year (section 3) |
| purse writes | direct, exactly as the layer writes them | one door, recorded as movements (section 5) |
| people | the layer's three founders, or household counts | the kingdom's own people, each with the game's id (section 4) |
| what it is for | checking the port against the layer | running the game |

Declaration, in code:

    new Economy({ seed }, undefined, undefined, { mode: 'live', prices, people })
    new Economy({ seed })                                  // parity, the default

## 2. Parity is intact

Touching twenty money writes is exactly the kind of change that moves a number without anybody noticing. So it was
measured before anything else.

- The layer comparison still passes all **23** checks, and after one year every person field is still **bit identical**
  to the reference's own state.
- Live mode with **no model prices** produces the layer's forty-year history **exactly** - the same JSON, field for
  field. That is the proof that the gold door and the ledger change no arithmetic by themselves; what they add is
  bookkeeping beside the arithmetic, not inside it.

## 3. Prices: one price system (decision 3, done)

Before each year is worked, live mode asks the model for five prices and uses them:

| the economy's price | the model's |
| --- | --- |
| food price | the model's food price |
| land price | the model's land price |
| town wage | the model's wage |
| farm wage | the model's farm wage |
| what a family's essentials cost (the basket) | the model's basket |

A field the model does not give is left at the layer's own value **for that year** and is named in a report every year:

    eco.priceReport()  ->  { mapped: [...], missing: [...], usedInstead: {...} }

**What is still a second price system, honestly.** On the game as it stands the model has not handed the economy any
prices yet, so the report names all five as missing and all five are the layer's. That is a second price system for
every man until the game's prices are wired in. The report is the instrument that says when that stops being true; it
is not a claim that it has.

**What the join costs, measured.** Same seed (20261205), forty years, the model's food price held flat at the layer's
own opening price of 1.0, essentials at 1.2, against the layer's own moving price:

| | parity (the layer) | live, flat food price |
| --- | --- | --- |
| people at year 40 | 114 | 146 |
| poor | 26.9% | 50.0% |
| median living standard | 1.73 | 1.03 |
| food price at year 40 | 0.800 | 1.000 |

The layer's food price rises when the harvest is short and falls when it is plentiful, and that feedback is one of the
reasons its kingdoms swing. In live mode that feedback is gone unless the model itself carries it. A model with a flat
food price therefore gives a poorer, hungrier kingdom than the layer. That is the real cost of one price system, and
it is a cost of the model's price, not a defect of the port.

Also unchanged: the layer's own price formation still runs inside the year (it is part of the engine's arithmetic and
cannot be removed without ceasing to be the layer). Its answer is then overwritten. The prices that drive behaviour
are the model's; the layer's own answer is discarded, not used.

## 4. Identity: one man, one id (decision 4, done)

The game hands its people in with their own ids:

    { manId, age, sex, household, cash, land, capital, urban, ability, skill, health, thrift, risk, industry }

That replaces the layer's household counts for a kingdom that already exists, because a count of "three adults" has no
names in it and cannot carry an id. The layer's own starting paths (three founders, household records) are untouched
and are what parity uses.

The id lives **in the engine, beside the person**, not in a map keyed by position. A map keyed by position breaks the
first time somebody dies: the layer compacts the population, so position 41 is a different man afterwards. The id array
is compacted by the same pass, in the same order, as the people, so an id cannot slide onto another man.

- A man handed in is tied from the first year. 60 people handed in, 60 tied, 0 doubled.
- The people the economy makes itself - births and settlers - are born **untied** (id -1) and reported:

      eco.untied()          // [{ index, age, sex, household, year }, ...]
      eco.adopt(index, id)
      eco.adoptAll(name)    // the game names each newcomer

- The economy **refuses** to give one id to two men rather than merging them, and refuses an id that is not a whole
  non-negative number. A starting list that uses one id twice keeps the first man and reports the rest as refused.
- Forty years of live running with every death and 293 newcomers named: **no id ever held by two men**.
- A save carries the ids, and a loaded kingdom continues with the same men in the same places.

**What is not done, and is a decision for the owner: the game's own deaths.** The layer kills by its own rules (age,
health, the household's living standard, an epidemic year) and the game kills by its own. Two death models on one
population will disagree about who is alive. The bridge does not pretend otherwise: `ties().retire(manId)` records a
man the game says is gone, and `ties().disagreements()` counts the men the game has retired that the economy still
holds. Closing it properly means **one** death model, which is the owner's decision, not a line of code here.

## 5. Gold: every coin through one door (decision 5, done inside the economy)

The layer moves money by writing a purse directly, in about twenty places. Every one of those writes now goes through
one door, `World.pay(index, delta, cause, party)`.

- **parity**: the door writes the purse and records nothing. The arithmetic is the layer's, to the last bit.
- **live**: the door writes the purse and records a `GoldMovement` - which man, how much, why, and to whom.

The game applies the year's movements through its own single transfer:

    eco.movements()                     // the movements since the game last applied them
    eco.settleMovements((m) => { ... })  // hand each one to the game's transfer, once

Fifteen causes, one per kind of money write in the layer: `farm_sale`, `wage`, `profit`, `tax`, `relief`,
`distress_land`, `buy_land`, `spend`, `food`, `illness`, `schooling`, `permit`, `firm_entry`, `reinvest`,
`firm_windup`, `estate`, `inheritance`, `died`.

**And it is checked, not claimed.** After every year the economy compares the coins that actually moved with the coins
the ledger says moved:

    purse after - purse before - (movements this year) - (coins settlers brought in from outside) = 0

Forty live years, seed 20261205: **worst gap 7.1e-14**, i.e. zero at double precision. A write that escaped the door
would show up as a gap. That is the point of the check: it caught two of my own mistakes (section 7).

**Where live mode still cannot avoid a one-sided move.** The layer leaves the payer implicit everywhere, so the ledger
names the nearest party the layer implies - the crown, the market, the employers, the man's own workshop, the farmers,
or one named man. Two causes have **no** payee at all in the layer, and live mode marks both as leaving the economy's
books (`party: 'world'`):

- `illness` - the coin goes to a healer the layer does not model;
- `died` - the purse a dead man still held leaves the books with him.

The game must name a sink for those two, or refuse them. They are named, counted and visible per year, not hidden.

**One thing that is not verified here:** whether the game's single transfer can move silver between a citizen and the
crown, or to a sink. The game's transfer is not in this working copy, so the ledger names the party and the game has to
answer for it. The crown's own purse (`treasury`) is a single account, not a man's, and its changes still happen where
the layer makes them.

## 6. What a game does each year, live

    const eco = fromMen(kingdomPeople, seed, society, {}, { mode: 'live', prices: (year) => game.pricesAt(year) });
    // one game year
    eco.advance(1);
    eco.settleMovements((m) => game.transferGold(m));   // the one gold transfer
    for (const p of eco.untied()) game.createCitizen(p); // the game names every newcomer
    const s = eco.snapshot();
    const st = eco.status();   // mode, tied, untied, doubled, movements, gold gap, price report

## 7. My own mistakes, kept

1. The ledger first compared **one year's** purse change against **every movement ever recorded**, so it re-counted last
   year's coins and reported a gap of 4.5 in year 24 of 40. Fixed by comparing against the movement total at the start
   of the year.
2. The record of a dead man's purse was written **after** the population had been shifted down, so it read whatever
   money had moved into that slot - the wrong man's coins. Fixed by recording before the shift. Both were found by the
   check in section 5, which is why the check exists.

## 8. Checks, and how to run them

    npx tsx tests/noor-brain-economy-parity-test.ts   # 23 checks, the port against the layer
    npx tsx tests/noor-brain-economy-modes-test.ts    # 20 checks, the two modes

Both pass. `npx tsc --noEmit` shows no errors in the economy files.

## 9. Still open

- The game's prices are not handed to the economy yet: the price report names all five as missing.
- One death model for the game and the economy is the owner's decision; until then the disagreement is counted.
- Whether the game's transfer can pay the crown or a sink is a game-side check, not done here.
- The economy's own price formation still runs inside each live year and is discarded. Removing it outright would mean
  rewriting the engine, which is a different job from porting it.
