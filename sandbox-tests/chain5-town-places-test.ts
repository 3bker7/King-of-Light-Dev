// Noor Al-Shaab — Chain Step 5, NB-057 (E20): the want→place
// map (NoorBrain Town.ts PLACE_OF_WANT + roundOf + gather,
// commit bdfdedd).
// COPIED the map + the chooser + the gather VERBATIM in shape
// (attributed, NB-057 cited); ADAPTED the INPUT, recorded:
//   - The source reads a man's HOPES (active, by strength)
//     and his DREAM's kind. OUR Citizen carries NEITHER — no
//     hope field and no dream field exist on Citizen today
//     (verified: no 'hope'/'dream' in types.ts, citizens.ts,
//     localModel/, modelWiring.ts). So roundOf/gather take an
//     explicit WantCarrier (wants + dream) — the pure mechanism,
//     usable the day the hopes mechanic exists, with no field
//     invented on Citizen and no silent default.
//   - The LIVE input today is the snapshot's NEEDS (the
//     strongest unmet need is what a man wants right now, and
//     the place it points at is where his life takes him to
//     meet it). placeOfNeeds is that adapter — the mechanism
//     is untouched, only the input is ours. The mapping
//     need→want-kind: food/money/work/clothing→trade (market —
//     he buys or seeks work there); housing/shelter/family→
//     household (well); health/water→health (well); prayer→
//     faith (mosque). Rest/leisure map to NOTHING (they are
//     states, not errands) — the strongest need, if unmapped,
//     falls through to the source's own 'road' fallback, exactly
//     as the source's code does for a foreign kind.
//   - The five places are the commission's five (market /
//     mosque / well / road / palace) — the game's places in
//     the source's design. Our game also has houses; no sixth
//     place is added here (that would deviate from the
//     commissioned map — a 'home' place is a design decision
//     for the D4 wiring, not this link).
//   - The source's measured shape (300 citizens/month: market
//     157, road 101, well 23, mosque 16, palace 3) is THEIRS
//     with their hopes — the suite asserts OUR mechanism's
//     shape, never their numbers.
// Run: bun sandbox-tests/chain5-town-places-test.ts

import {
  gather,
  PLACE_OF_WANT,
  placeOfNeeds,
  roundOf,
  type Place,
  type WantCarrier,
} from '../src/game/localModel/townPlaces';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

function carrier(over: Partial<WantCarrier> & { id: number }): WantCarrier {
  return {
    wealth: 0,
    wants: [],
    dream: { kind: 'trade' },
    ...over,
  };
}

{
  // The map itself, verbatim: seven wants onto five places.
  check('NB-057: the map sends trade to the market', PLACE_OF_WANT.trade === 'market');
  check('NB-057: the map sends land to the road', PLACE_OF_WANT.land === 'road');
  check('NB-057: the map sends learning and faith to the mosque', PLACE_OF_WANT.learning === 'mosque' && PLACE_OF_WANT.faith === 'mosque');
  check('NB-057: the map sends standing to the palace', PLACE_OF_WANT.standing === 'palace');
  check('NB-057: the map sends household and health to the well', PLACE_OF_WANT.household === 'well' && PLACE_OF_WANT.health === 'well');
  check('NB-057: the map has exactly the seven wants, no more', Object.keys(PLACE_OF_WANT).length === 7);
}

{
  // roundOf: the strongest LIVING hope decides — not the dream
  // when a live want exists, not a dead one.
  const c = carrier({
    id: 1,
    wants: [
      { kind: 'faith', strength: 0.9, active: true },
      { kind: 'trade', strength: 0.4, active: true },
      { kind: 'standing', strength: 0.99, active: false },
    ],
    dream: { kind: 'standing' },
  });
  check('NB-057: the strongest live want decides (faith beats trade; the dead standing want does not count)', roundOf(c, 1) === 'mosque');
  // No live want at all: the dream decides.
  const d = carrier({
    id: 2,
    wants: [{ kind: 'trade', strength: 0.8, active: false }],
    dream: { kind: 'land' },
  });
  check('NB-057: with no live want, the dream decides', roundOf(d, 1) === 'road');
  // A kind the map does not know: the source's 'road' fallback.
  const e = carrier({ id: 3, wants: [], dream: { kind: 'wandering' } });
  check('NB-057: an unmapped kind falls back to the road (the source’s own fallback)', roundOf(e, 1) === 'road');
  // Determinism: the same man in the same month is in the same
  // place, every time. No random draw in the choice.
  check('NB-057: the choice is deterministic (no draw)', roundOf(c, 1) === roundOf(c, 1) && roundOf(c, 7) === roundOf(c, 1));
  // Equal strengths: the first listed wins (stable sort — the
  // source's sort, documented).
  const f = carrier({
    id: 4,
    wants: [
      { kind: 'trade', strength: 0.5, active: true },
      { kind: 'faith', strength: 0.5, active: true },
    ],
    dream: { kind: 'land' },
  });
  check('NB-057: equal strengths — the first listed wins', roundOf(f, 1) === 'market');
}

{
  // gather: who is where this month. Every place key is present
  // even when empty (the source's shape).
  const people = [
    carrier({ id: 1, wants: [{ kind: 'trade', strength: 0.9, active: true }], dream: { kind: 'trade' } }),
    carrier({ id: 2, wants: [{ kind: 'faith', strength: 0.9, active: true }], dream: { kind: 'faith' } }),
    carrier({ id: 3, wants: [{ kind: 'health', strength: 0.9, active: true }], dream: { kind: 'health' } }),
    carrier({ id: 4, wants: [], dream: { kind: 'standing' } }),
    carrier({ id: 5, wants: [], dream: { kind: 'land' } }),
  ];
  const byPlace = gather(people, 1);
  const places: Place[] = ['market', 'mosque', 'well', 'road', 'palace'];
  check('NB-057: gather returns all five places, even empty ones', places.every((p) => Array.isArray(byPlace[p])));
  check('NB-057: gather puts each man where his want points', byPlace.market.length === 1 && byPlace.market[0].id === 1 && byPlace.mosque[0].id === 2 && byPlace.well[0].id === 3 && byPlace.palace[0].id === 4 && byPlace.road[0].id === 5);
  check('NB-057: gather loses nobody and duplicates nobody', places.reduce((n, p) => n + byPlace[p].length, 0) === 5);
}

{
  // placeOfNeeds — the LIVE adapter (our needs in, the
  // source's map out). The strongest need decides.
  check('NB-057: a hungry man goes to the market (food→trade)', placeOfNeeds([{ key: 'food', level: 80 }, { key: 'health', level: 20 }]) === 'market');
  check('NB-057: a man needing money or work goes to the market', placeOfNeeds([{ key: 'money', level: 70 }]) === 'market' && placeOfNeeds([{ key: 'work', level: 70 }]) === 'market' && placeOfNeeds([{ key: 'clothing', level: 70 }]) === 'market');
  check('NB-057: a man needing a house or family goes to the well (household)', placeOfNeeds([{ key: 'housing', level: 70 }]) === 'well' && placeOfNeeds([{ key: 'family', level: 70 }]) === 'well' && placeOfNeeds([{ key: 'shelter', level: 70 }]) === 'well');
  check('NB-057: a sick or thirsty man goes to the well (health)', placeOfNeeds([{ key: 'health', level: 90 }]) === 'well' && placeOfNeeds([{ key: 'water', level: 90 }]) === 'well');
  check('NB-057: a man needing prayer goes to the mosque (faith)', placeOfNeeds([{ key: 'prayer', level: 60 }]) === 'mosque');
  check('NB-057: the strongest need wins, not the first listed', placeOfNeeds([{ key: 'prayer', level: 30 }, { key: 'food', level: 85 }]) === 'market');
  check('NB-057: rest/leisure alone fall back to the road (states, not errands — the source’s fallback)', placeOfNeeds([{ key: 'rest', level: 90 }]) === 'road' && placeOfNeeds([{ key: 'leisure', level: 90 }]) === 'road');
  check('NB-057: no needs at all is the road too', placeOfNeeds([]) === 'road');
}

console.log(`\n==== NB-057 TOWN PLACES RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
