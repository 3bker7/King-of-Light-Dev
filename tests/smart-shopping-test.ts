// Noor Al-Shaab — R4 SMART SHOPPING + R14 SHOPPING DESTINATION
// (owner rulings: decision 102, 2026-12-05 21:38; decision 120, 2026-12-05 22:17)
// Run: bun tests/smart-shopping-test.ts
// Proves: a hungry citizen's basket is food only until fed (never
// clothes, never theater/hotel); a purchase goes to the NEAREST
// stocked place for that need (shop/hotel/workshop alike); at equal
// distance the better reputation + trust wins, then the cheaper —
// the king's place or a citizen's, with no favouritism.
// Failing-first: T1, T2, T4, T5, T6, T7 FAIL on pre-fix code;
// T3 and T8 PASS there (they document the already-correct legs).
import { createInitialPrices } from '../repo/src/game/constants';
import { createFreshGameState } from '../repo/src/game/gameState';
import { makeSlotKey } from '../repo/src/game/production';
import {
  runCitizenSpending,
  type CitizenSpendingResult,
} from '../repo/src/game/spending';
import { currentOutfit, currentShoes } from '../repo/src/game/wardrobe';
import type {
  BuildingStore,
  Citizen,
  CitizenTraits,
  Cube,
  GameState,
  PriceMap,
  ThemeId,
} from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const TM = 400; // totalMonths for fixtures: birthMonth math below
const PRICES: PriceMap = createInitialPrices();
let nextTestId = 9000;
const BALANCED: CitizenTraits = {
  generosity: 'balanced',
  sociability: 'balanced',
  ambition: 'balanced',
  honesty: 'balanced',
  piety: 'balanced',
};
// Fresh-game house cube (the citizens' home): id 131, row 10, col 11.
// Empty player cubes around it: 117 (9,9) 119 (9,11)
// 129 (10,9) 141 (11,9) 142 (11,10) 143 (11,11). (Cube 118 (9,10)
// holds the genesis Diamond & Designs Store since fix round 2,
// 2026-12-06, so it no longer appears in this empty-cube list.)
const HOME_CUBE_ID = 131;

function storeWith(over: Partial<BuildingStore>): BuildingStore {
  return {
    wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
    clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0,
    drink: 0, fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0, ...over,
  };
}

function mkCitizen(state: GameState, over: Partial<Citizen>): Citizen {
  const template = state.citizens[0];
  return {
    ...template,
    id: nextTestId++,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: HOME_CUBE_ID,
    householdId: 9000 + nextTestId,
    wealth: 0,
    memories: [],
    opinionOfKing: 0,
    mood: undefined,
    preferredVenueCubeId: null,
    cvFiled: false,
    cvFiledMonth: null,
    housingRequestMonth: null,
    marriedMonth: null,
    birthMonth: TM - 30, // age 30 in the engine's age units (ageYears)
    traits: { ...BALANCED },
    ...over,
  } as Citizen;
}

/** Place a theme on a chosen empty cube (by id, not by order). */
function placeOnCube(state: GameState, cubeId: number, theme: ThemeId): Cube {
  const cube = state.cubes.find((c) => c.id === cubeId)!;
  cube.themeId = theme;
  cube.builtAt = 1;
  return cube;
}

function withStores(
  state: GameState,
  entries: Array<[number, number, Partial<BuildingStore>]>
): GameState {
  const stores: Record<string, BuildingStore> = { ...state.chains.stores };
  for (const [cubeId, slot, over] of entries) {
    stores[makeSlotKey(cubeId, slot as never)] = storeWith(over);
  }
  return { ...state, chains: { ...state.chains, stores } };
}

function staffedFor(cubeIds: number[]): Set<string> {
  return new Set(cubeIds.map((id) => makeSlotKey(id, 0 as never)));
}

function spend(
  state: GameState,
  citizens: Citizen[],
  staffed: Set<string>,
  rng?: () => number
): CitizenSpendingResult {
  return runCitizenSpending({
    cubes: state.cubes,
    warehouse: state.warehouse,
    gold: 1000,
    population: citizens.length,
    inflationIndex: 100,
    prices: PRICES,
    citizens,
    totalMonths: TM,
    lastSpentMonth: TM - 1,
    palaceOfPeople: state.palaceOfPeople,
    staffedSlots: staffed,
    chains: state.chains,
    ...(rng ? { rng } : {}),
  });
}

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState();
  check('anchor: fresh satisfaction is exactly 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
}

// ---------- T1. Hungry basket = food only (R4) ----------
{
  let s = createFreshGameState();
  placeOnCube(s, 117, 'shop');
  placeOnCube(s, 118, 'clothing_shop');
  s = withStores(s, [
    [117, 0, { crops: 1 }], // one food unit only, for a household of 2
    [118, 0, { clothes: 1, shoes: 1 }],
  ]);
  const head = mkCitizen(s, { wealth: 500, householdId: 4242 });
  const wife = mkCitizen(s, {
    wealth: 0, householdId: 4242, gender: 'f' as never, spouseId: head.id,
  });
  head.spouseId = wife.id;
  const res = spend(s, [head, wife], staffedFor([117, 118]));
  const headAfter = res.citizens.find((c) => c.id === head.id)!;
  check('T1: the hungry household goes unmet by exactly one unit', res.lastMonthStats.unmetFood === 1, `unmet=${res.lastMonthStats.unmetFood}`);
  check('T1: the basket holds food only (1 unit bought)', (res.foodTrips?.[0]?.units ?? 0) === 1, JSON.stringify(res.foodTrips));
  check('T1: no outfit is bought while the household is hungry', (res.chains?.totals.clothesSoldToCitizens ?? 0) === 0, `sold=${res.chains?.totals.clothesSoldToCitizens}`);
  check('T1: no shoes are bought while the household is hungry', (res.chains?.totals.shoesSoldToCitizens ?? 0) === 0, `sold=${res.chains?.totals.shoesSoldToCitizens}`);
  check('T1: the hungry head stays naked (no outfit gained)', currentOutfit(headAfter) === null);
  check('T1: the hungry head stays barefoot (no shoes gained)', currentShoes(headAfter) === null);
  check('T1: only the food was paid for (5 silver)', (headAfter.wealth * 100 + (headAfter.wageSilver ?? 0)) === 49995, `wealth=${headAfter.wealth}`);
}

// ---------- T2. Hungry skips theater AND hotel (R4) ----------
{
  let s = createFreshGameState();
  placeOnCube(s, 117, 'shop'); // staffed, but its shelf is EMPTY
  placeOnCube(s, 118, 'theater');
  placeOnCube(s, 119, 'hotel');
  s = withStores(s, [[117, 0, {}]]);
  // Wealth 400: rich class — theater gate 20, hotel gate 150, both
  // reachable; rng 0.01 means the 5% hotel roll WOULD fire if reached.
  const solo = mkCitizen(s, { wealth: 400, householdId: 5151 });
  const res = spend(s, [solo], staffedFor([117, 118, 119]), () => 0.01);
  const soloAfter = res.citizens.find((c) => c.id === solo.id)!;
  check('T2: the household is hungry (empty shelves)', res.lastMonthStats.unmetFood === 1, `unmet=${res.lastMonthStats.unmetFood}`);
  check('T2: a hungry citizen spends NOTHING this month', res.totalCitizenSpent === 0, `spent=${res.totalCitizenSpent}`);
  check('T2: no theater spend (wealth untouched)', soloAfter.wealth === 400, `wealth=${soloAfter.wealth}`);
  check('T2: no leisure sink at all (no theater, no hotel)', res.lastMonthStats.leisureSink === 0, `sink=${res.lastMonthStats.leisureSink}`);
}

// ---------- T3. Nearest food destination (R14, already-correct leg) ----------
{
  let s = createFreshGameState();
  placeOnCube(s, 117, 'shop'); // dist 3 from home (10,11)
  placeOnCube(s, 118, 'shop'); // dist 2 — nearer
  s = withStores(s, [
    [117, 0, { crops: 10 }],
    [118, 0, { crops: 10 }],
  ]);
  const solo = mkCitizen(s, { wealth: 100, householdId: 6161 });
  const res = spend(s, [solo], staffedFor([117, 118]));
  check('T3: the household buys from the NEARER shop (cube 118)', res.foodTrips?.[0]?.venueCubeId === 118, `venue=${res.foodTrips?.[0]?.venueCubeId}`);
  check('T3: the household ate (fed, one unit)', res.lastMonthStats.unmetFood === 0 && (res.foodTrips?.[0]?.units ?? 0) === 1);
}

// ---------- T4. Nearest leisure venue (R14) ----------
{
  let s = createFreshGameState();
  placeOnCube(s, 117, 'cafe'); // dist 3 — but the LOWER cubeId
  placeOnCube(s, 119, 'cafe'); // dist 1 — nearer
  s = withStores(s, [
    [117, 0, { drink: 5 }],
    [119, 0, { drink: 5 }],
  ]);
  // Wealth 40 + social 30: unemployed class, cafe first at 4 gold.
  const solo = mkCitizen(s, {
    wealth: 40, householdId: 7171,
    attrs: { ...s.citizens[0].attrs, social: 30 },
  });
  const res = spend(s, [solo], staffedFor([117, 119]));
  const soloAfter = res.citizens.find((c) => c.id === solo.id)!;
  check('T4: the citizen visits the NEARER cafe (cube 119, not the lower id)', soloAfter.preferredVenueCubeId === 119, `visited=${soloAfter.preferredVenueCubeId}`);
  check('T4: the visit was paid (import food + cafe, silver)', Math.abs(res.totalCitizenSpent - 0.115) < 1e-9, `spent=${res.totalCitizenSpent}`);
}

// ---------- T5. Equidistant tiebreak: reputation + trust (R14) ----------
{
  let s = createFreshGameState();
  // Both cafes dist 2 from home (10,11): 118 (9,10) and 142 (11,10).
  const cafeB = placeOnCube(s, 118, 'cafe');
  const cafeA = placeOnCube(s, 142, 'cafe');
  s = withStores(s, [
    [118, 0, { drink: 5 }],
    [142, 0, { drink: 5 }],
  ]);
  const ownerA = mkCitizen(s, { wealth: 0, householdId: 8181 });
  const ownerB = mkCitizen(s, { wealth: 0, householdId: 8182 });
  cafeA.privateOwnerId = ownerA.id;
  cafeB.privateOwnerId = ownerB.id;
  const buyer = mkCitizen(s, {
    wealth: 40, householdId: 7171,
    attrs: { ...s.citizens[0].attrs, social: 30 },
    // The town regards A far better (80 + 50) than B (10 + 0),
    // and the buyer trusts A (0.9) far more than B (0.1).
    affinities: [
      { citizenId: ownerA.id, score: 80, closeness: 0.9 },
      { citizenId: ownerB.id, score: 10, closeness: 0.1 },
    ],
  });
  ownerA.affinities = [{ citizenId: ownerB.id, score: 0, closeness: 0.5 }];
  ownerB.affinities = [{ citizenId: ownerA.id, score: 50, closeness: 0.5 }];
  const res = spend(s, [buyer, ownerA, ownerB], staffedFor([118, 142]));
  const buyerAfter = res.citizens.find((c) => c.id === buyer.id)!;
  check('T5: equidistant cafes — the better reputation + trust wins (cube 142, owner A)', buyerAfter.preferredVenueCubeId === 142, `visited=${buyerAfter.preferredVenueCubeId}`);
}

// ---------- T6. No owner favouritism: citizen beats crown on standing (R14) ----------
{
  let s = createFreshGameState();
  // Crown cafe at 118 (the LOWER cubeId — it wins on cube order
  // alone); citizen-owned cafe at 142, equidistant (both dist 2).
  placeOnCube(s, 118, 'cafe');
  const cafeO = placeOnCube(s, 142, 'cafe');
  s = withStores(s, [
    [118, 0, { drink: 5 }],
    [142, 0, { drink: 5 }],
  ]);
  const owner = mkCitizen(s, { wealth: 0, householdId: 8183 });
  cafeO.privateOwnerId = owner.id;
  const buyer = mkCitizen(s, {
    wealth: 40, householdId: 7171,
    attrs: { ...s.citizens[0].attrs, social: 30 },
    // The town regards the citizen owner well (50); the crown has
    // no owner (reputation 0, trust 0.5 neutral) — the citizen wins.
    affinities: [{ citizenId: owner.id, score: 50, closeness: 0.8 }],
  });
  const res = spend(s, [buyer, owner], staffedFor([118, 142]));
  const buyerAfter = res.citizens.find((c) => c.id === buyer.id)!;
  check('T6: equidistant — the citizen-owned place beats the crown on better reputation', buyerAfter.preferredVenueCubeId === 142, `visited=${buyerAfter.preferredVenueCubeId}`);
}

// ---------- T7. Nearest clothing shop (R14) ----------
{
  let s = createFreshGameState();
  placeOnCube(s, 118, 'shop'); // food, so the citizen is FED
  placeOnCube(s, 117, 'clothing_shop'); // dist 3 — but the LOWER cubeId
  placeOnCube(s, 119, 'clothing_shop'); // dist 1 — nearer
  s = withStores(s, [
    [118, 0, { crops: 5 }],
    [117, 0, { clothes: 1, shoes: 0 }],
    [119, 0, { clothes: 1, shoes: 0 }],
  ]);
  const solo = mkCitizen(s, { wealth: 500, householdId: 9191 });
  const res = spend(s, [solo], staffedFor([117, 118, 119]));
  const nearStore = res.chains!.stores[makeSlotKey(119, 0 as never)];
  const farStore = res.chains!.stores[makeSlotKey(117, 0 as never)];
  const soloAfter = res.citizens.find((c) => c.id === solo.id)!;
  check('T7: the household is fed (no over-gating confusion)', res.lastMonthStats.unmetFood === 0, `unmet=${res.lastMonthStats.unmetFood}`);
  check('T7: exactly one outfit is bought', (res.chains?.totals.clothesSoldToCitizens ?? 0) === 1, `sold=${res.chains?.totals.clothesSoldToCitizens}`);
  check('T7: the outfit came from the NEARER shop (cube 119 shelf emptied)', nearStore.clothes === 0 && farStore.clothes === 1, `near=${nearStore.clothes} far=${farStore.clothes}`);
  check('T7: the citizen is wearing the bought outfit', currentOutfit(soloAfter) !== null);
}

// ---------- T8. No over-gating: fed + naked DOES buy (R4 guard) ----------
{
  let s = createFreshGameState();
  placeOnCube(s, 117, 'shop');
  placeOnCube(s, 118, 'clothing_shop');
  s = withStores(s, [
    [117, 0, { crops: 5 }],
    [118, 0, { clothes: 1, shoes: 0 }],
  ]);
  const solo = mkCitizen(s, { wealth: 500, householdId: 9292 });
  const res = spend(s, [solo], staffedFor([117, 118]));
  const soloAfter = res.citizens.find((c) => c.id === solo.id)!;
  check('T8: the household is fed', res.lastMonthStats.unmetFood === 0, `unmet=${res.lastMonthStats.unmetFood}`);
  check('T8: the fed, naked citizen DOES buy the outfit (driving need)', (res.chains?.totals.clothesSoldToCitizens ?? 0) === 1, `sold=${res.chains?.totals.clothesSoldToCitizens}`);
  check('T8: the outfit is on his back', currentOutfit(soloAfter) !== null);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
