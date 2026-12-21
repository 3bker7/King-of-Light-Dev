/**
 * V3.86 — visit truth: published / inferred / unpublished, never
 * invented. Old counts-only publishes must not spiral into fake
 * original positions; the 28-person performance cap must be
 * declared; incomplete old land/clothes/faces/bridges must say so;
 * new publishes and saves must preserve exact positions, land,
 * real clothes/faces and bridges; visitor bridge movement obeys
 * deck queue + deck height and never walks the sea.
 */
import { readFileSync } from 'node:fs';
import {
  buildKingdomShape,
  hasPublishedKingdomShapeData,
  kingdomShapeWire,
  MAX_PUBLISHED_APPEARANCES,
  pickNewerKingdomShape,
  sanitizeKingdomShape,
  shapeBuildingSummaryAr,
  shapeFromGenesisKingdom,
  shapeFromPublishedCounts,
  visitDisplayedPeopleCount,
  visitTruth,
} from '../src/game/kingdomShape';
import {
  applyVisitedKingdomUpdate,
  mergeWorldKingdoms,
  parseWorldKingdomSummary,
  upsertWorldKingdomShape,
} from '../src/net/worldMap';
import { neighbourPlacements } from '../src/game/openWorld';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import {
  createNeighbourWalkers,
  makeNeighbourStreetPlanner,
  stepNeighbourWalkers,
} from '../src/world3d/neighbourPeopleWalk';
import { cellToWorldCenter, worldToCell } from '../src/world3d/worldMath';
import type { Bridge } from '../src/game/bridges';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const hasNotice = (notices: string[], text: string) =>
  notices.some((n) => n.includes(text));

// --- Old counts-only publish: counts are truth, positions are not.
const countsOnly = sanitizeKingdomShape({
  cells: [],
  counts: {
    palace: 1, house: 9, clinic: 1, sea: 3,
    _pkg: 1, _pop: 42,
  },
  updatedAt: 1000,
});
const countsOut = shapeFromPublishedCounts(countsOnly);
check('counts-only old publish creates zero generated cells',
  countsOut.cells.length === 0);
check('counts-only published counts preserved separately',
  countsOut.publishedCounts?.house === 9
  && countsOut.publishedCounts?.palace === 1);
const countsTruth = visitTruth(countsOnly, {
  registryPopulation: 42, registryUpdatedAt: 900,
});
check('counts-only buildings published, positions unpublished',
  countsTruth.buildings === 'published'
  && countsTruth.buildingPositions === 'unpublished');
check('counts-only land unpublished, not invented',
  countsTruth.land === 'unpublished');
check('counts-only people not placed on invented ring/land',
  countsTruth.displayedPeople === 0
  && visitDisplayedPeopleCount(countsOnly, 42) === 0);
check('counts-only banner declares positions unpublished + no spiral',
  hasNotice(countsTruth.noticesAr, 'مواقعها الأصلية غير منشورة')
  && hasNotice(countsTruth.noticesAr, 'لا تُرسم في أماكن مولّدة'));
check('counts-only summary labels counts without positions',
  shapeBuildingSummaryAr(countsOnly).startsWith('أعداد منشورة بلا مواقع:'));
check('counts-only clothes/faces/bridges unpublished',
  countsTruth.clothes === 'unpublished'
  && countsTruth.faces === 'unpublished'
  && countsTruth.bridges === 'unpublished');
check('movement always declared inferred simulation',
  countsTruth.movement === 'inferred'
  && hasNotice(countsTruth.noticesAr, 'حركة السكان محاكاة زيارة'));

// Counts-only WITH complete published land: movement may use that
// land, buildings still do not appear at generated positions.
const landCountsRaw: Record<string, number> = {
  house: 4, _pop: 40, _pat: 3,
};
for (let r = 0; r < 12; r++) {
  landCountsRaw[`_o${r}`] = r >= 9 ? 7 << 9 : 0;
  landCountsRaw[`_s${r}`] = 0;
  landCountsRaw[`_f${r}`] = 0;
}
const countsWithLand = sanitizeKingdomShape({
  cells: [], counts: landCountsRaw, updatedAt: 1100,
});
const countsLandTruth = visitTruth(countsWithLand, {
  registryPopulation: 40, registryUpdatedAt: 1000,
  patternPublished: true,
});
check('counts+land: land published, building positions unpublished',
  countsLandTruth.land === 'published'
  && countsLandTruth.buildingPositions === 'unpublished'
  && countsWithLand.cells.length === 0);
check('counts+land: declared 28 of 40 performance sample',
  countsLandTruth.displayedPeople === MAX_PUBLISHED_APPEARANCES
  && hasNotice(countsLandTruth.noticesAr, 'يظهر 28 مواطنًا من 40 مواطنًا')
  && hasNotice(countsLandTruth.noticesAr, 'لحد أداء الزيارة'));

// --- Old exact cells without slot/package/land/people/bridges.
const oldCells = sanitizeKingdomShape({
  cells: [
    { r: 10, c: 10, theme: 'palace' },
    { r: 10, c: 11, theme: 'house' },
    { r: 10, c: 11, theme: 'shop' },
  ],
  counts: { palace: 1, house: 2, shop: 1, _pop: 12 },
  updatedAt: 1200,
});
const oldCellsTruth = visitTruth(oldCells, {
  registryPopulation: 12, registryUpdatedAt: 1100,
  patternPublished: false,
});
check('old cells keep exact published cubes',
  oldCells.cells.map((c) => `${c.r},${c.c}`).join('|')
    === '10,10|10,11|10,11');
check('old cells missing slot = partial positions, declared',
  oldCellsTruth.buildingPositions === 'partial'
  && hasNotice(oldCellsTruth.noticesAr, 'الموضع الدقيق داخل القطعة غير منشور'));
check('published surplus building is unpositioned, not drawn',
  oldCellsTruth.unpositionedBuildings === 1
  && hasNotice(oldCellsTruth.noticesAr, 'بلا موقع أصلي منشور فلا يُرسم'));
check('old cells missing package declared',
  hasNotice(oldCellsTruth.noticesAr, 'جلد 3 مبانٍ غير منشور'));
check('old cells land + pattern not presented as published',
  oldCellsTruth.land === 'unpublished'
  && hasNotice(oldCellsTruth.noticesAr, 'الأرض الكاملة غير منشورة')
  && hasNotice(oldCellsTruth.noticesAr, 'نمط التضاريس مستنتج'));

// --- Incomplete old land masks: missing rows are unknown.
const partialLand = sanitizeKingdomShape({
  cells: [{ r: 10, c: 10, theme: 'palace', s: 0, p: 'base' }],
  counts: { _o10: 1 << 10, _pop: 5 },
  updatedAt: 1300,
});
check('partial land masks parsed as incomplete',
  partialLand.land?.complete === false
  && partialLand.land?.partial === true);
check('partial land declared incomplete in truth',
  visitTruth(partialLand).land === 'partial'
  && hasNotice(visitTruth(partialLand).noticesAr, 'أخبار الأرض المنشورة ناقصة'));

// --- Genesis fallback is inference, never current published fact.
const genesis = shapeFromGenesisKingdom(17);
const genesisTruth = visitTruth(genesis, {
  registryPopulation: 17, registryUpdatedAt: 5000,
});
check('genesis provenance inferred',
  genesis.provenance === 'genesis-inferred'
  && genesisTruth.provenance === 'genesis-inferred');
check('genesis buildings/land inferred, clothes unpublished',
  genesisTruth.buildings === 'inferred'
  && genesisTruth.land === 'inferred'
  && genesisTruth.clothes === 'unpublished');
check('genesis summary + banner label inference',
  shapeBuildingSummaryAr(genesis).startsWith('تأسيس مستنتج:')
  && hasNotice(genesisTruth.noticesAr, 'تأسيسية مستنتجة'));
check('genesis is not published shape data',
  !hasPublishedKingdomShapeData(genesis));

// Registry parse: counts-only publish must not be replaced by genesis.
const parsedCounts = parseWorldKingdomSummary('bro', {
  uid: 'bro', nameAr: 'مملكة', rulerName: 'ملك', wx: 1, wy: 0,
  reputation: 50, population: 42, provincesCount: 1,
  goldBand: 'mid', updatedAt: 1000,
  shape: {
    cells: [], counts: { house: 9, _pop: 42 }, updatedAt: 1000,
  },
});
check('registry counts-only shape preserved, no genesis substitution',
  parsedCounts?.shape?.cells.length === 0
  && parsedCounts?.shape?.publishedCounts?.house === 9
  && parsedCounts?.shape?.provenance === 'published');
const parsedGenesis = parseWorldKingdomSummary('bro2', {
  uid: 'bro2', nameAr: 'مملكة', rulerName: 'ملك', wx: 1, wy: 0,
  reputation: 50, population: 17, provincesCount: 1,
  goldBand: 'mid', updatedAt: 1000,
});
check('registry without shape = labelled genesis only',
  parsedGenesis?.shape?.provenance === 'genesis-inferred');

// --- Newest publish wins without presenting stale positions.
const olderExact = sanitizeKingdomShape({
  cells: [{ r: 2, c: 3, theme: 'house', s: 1, p: 'base' }],
  counts: { house: 1, _pop: 10 }, updatedAt: 100,
});
const newerCounts = sanitizeKingdomShape({
  cells: [], counts: { house: 5, _pop: 20 }, updatedAt: 200,
});
check('newer counts-only replaces older exact positions',
  pickNewerKingdomShape(olderExact, newerCounts)?.cells.length === 0
  && pickNewerKingdomShape(olderExact, newerCounts)
    ?.publishedCounts?.house === 5);
check('newer exact replaces older counts-only',
  pickNewerKingdomShape(newerCounts, {
    ...olderExact, updatedAt: 300,
  })?.cells[0]?.r === 2);
check('published shape always beats genesis inference',
  pickNewerKingdomShape(genesis, olderExact)?.provenance === 'published'
  && pickNewerKingdomShape(olderExact, genesis)?.provenance === 'published');

// Merge/refresh/upsert/live update preserve counts-only truth.
const kingdom = {
  uid: 'bro', nameAr: 'مملكة', rulerName: 'ملك', wx: 1, wy: 0,
  reputation: 50, population: 42, provincesCount: 1,
  goldBand: 'mid' as const, updatedAt: 1000, shape: countsOnly,
};
const refreshedGenesis = {
  ...kingdom, population: 43, updatedAt: 2000,
  shape: shapeFromGenesisKingdom(43),
};
check('minute refresh genesis never wipes counts-only publish',
  mergeWorldKingdoms([kingdom], [refreshedGenesis])[0]
    .shape?.publishedCounts?.house === 9);
check('visit upsert keeps counts-only publish',
  upsertWorldKingdomShape([], kingdom, countsOnly)[0]
    .shape?.cells.length === 0);
check('live update newer counts-only heard instantly',
  applyVisitedKingdomUpdate(
    [{ ...kingdom, shape: olderExact, updatedAt: 100 }],
    { ...kingdom, shape: newerCounts, updatedAt: 200 },
  )[0].shape?.publishedCounts?.house === 5);

// --- New publish: exact everything + declared appearance cap.
const state = createFreshGameState(123456);
state.population = 40;
const citizens = Array.from({ length: 40 }, (_, i) => ({
  ...state.citizens[i % state.citizens.length],
  id: 1000 + i,
  birthMonth: -360,
  wealthClass: 'middle' as const,
  wardrobe: {
    outfits: [{ palette: i % 5, style: i % 3, band: 1 as const, wear: 0, boughtMonth: 0 }],
    current: 0,
    shoes: { band: 1 as const, wear: 0, boughtMonth: 0 },
  },
}));
state.citizens = citizens as never;
const bridge: Bridge = { id: 1, kind: 'wooden', row: 8, col: 10, dir: 'E' };
const seaCube = state.cubes.find((c) => c.row === 8 && c.col === 10)!;
seaCube.owner = 'player';
seaCube.themeId = 'sea';
seaCube.secondThemeId = null;
const newShape = buildKingdomShape(state.cubes, 5000, {
  population: 40,
  citizens: state.citizens,
  totalMonths: state.totalMonths,
  bridges: [bridge],
  terrainSeed: 12345,
});
const wire = kingdomShapeWire(newShape);
check('new publish wire remains rules-safe keys only',
  Object.keys(wire).sort().join(',') === 'cells,counts,updatedAt');
const roundTrip = sanitizeKingdomShape(JSON.parse(JSON.stringify(wire)));
check('new publish exact cells survive wire round trip',
  JSON.stringify(roundTrip.cells) === JSON.stringify(newShape.cells));
check('new publish land complete + pattern survives',
  roundTrip.land?.complete === true
  && roundTrip.land?.pattern === newShape.land?.pattern);
check('new publish bridges survive exactly',
  JSON.stringify(roundTrip.bridges) === JSON.stringify([bridge]));
check('appearance cap publishes total + limit, not silent sample',
  roundTrip.visual?.appearances?.length === MAX_PUBLISHED_APPEARANCES
  && roundTrip.visual?.appearanceTotal === 40
  && roundTrip.visual?.appearanceLimit === MAX_PUBLISHED_APPEARANCES);
const newTruth = visitTruth(roundTrip, {
  registryPopulation: 40, registryUpdatedAt: 4000,
  patternPublished: true,
});
check('new publish truth: positions/land/bridges published',
  newTruth.buildingPositions === 'published'
  && newTruth.land === 'published'
  && newTruth.bridges === 'published');
check('new publish clothes partial only by declared cap',
  newTruth.clothes === 'partial'
  && hasNotice(newTruth.noticesAr, 'اللبس الحقيقي منشور لـ28 مواطنًا من 40 مواطنًا')
  && hasNotice(newTruth.noticesAr, 'لحد أداء النشر والزيارة'));
check('new publish displayed people declared 28 of 40',
  newTruth.displayedPeople === 28
  && hasNotice(newTruth.noticesAr, 'يظهر 28 مواطنًا من 40 مواطنًا'));

// All citizens when population fits the declared cap.
const smallShape = sanitizeKingdomShape(kingdomShapeWire(
  buildKingdomShape(state.cubes, 5100, {
    population: 3,
    citizens: state.citizens.slice(0, 3),
    totalMonths: state.totalMonths,
    bridges: [],
    terrainSeed: 12345,
  }),
));
const smallTruth = visitTruth(smallShape, {
  registryPopulation: 3, registryUpdatedAt: 5000,
  patternPublished: true,
});
check('small kingdom publishes + shows all citizens/clothes/faces',
  smallTruth.displayedPeople === 3
  && smallTruth.clothes === 'published'
  && smallTruth.faces === 'published'
  && hasNotice(smallTruth.noticesAr, 'يظهر كل السكان'));
check('published empty bridges means none, not unpublished',
  smallTruth.bridges === 'published'
  && smallShape.bridges?.length === 0);

// Old appearances without faces / truncated records.
const oldAppearance = sanitizeKingdomShape({
  cells: [{ r: 10, c: 10, theme: 'palace', s: 0, p: 'base' }],
  counts: {
    _pop: 2, _an: 2,
    _a0: 0x123456 + 0x654321 * 16777216, _b0: 0,
    // second claimed record missing on purpose
  },
  updatedAt: 1400,
});
const oldAppearanceTruth = visitTruth(oldAppearance, {
  registryPopulation: 2, registryUpdatedAt: 1300,
});
check('truncated appearance publish keeps valid prefix + declares gap',
  oldAppearance.visual?.appearances?.length === 1
  && oldAppearance.visual?.appearanceExpected === 2
  && oldAppearanceTruth.clothes === 'partial');
check('old appearance without look declares faces unpublished',
  oldAppearanceTruth.faces === 'partial'
  && hasNotice(oldAppearanceTruth.noticesAr, 'ملامح بعض المواطنين غير منشورة'));

// --- Save preservation: serialize -> hydrate -> publish same truth.
state.bridges = [bridge];
const beforeSave = buildKingdomShape(state.cubes, 6000, {
  population: state.population,
  citizens: state.citizens,
  totalMonths: state.totalMonths,
  bridges: state.bridges,
  terrainSeed: 12345,
});
const hydrated = hydrateGameState(
  JSON.parse(JSON.stringify(serializeGameState(state, 7000))),
);
const afterSave = buildKingdomShape(hydrated.cubes, 6000, {
  population: hydrated.population,
  citizens: hydrated.citizens,
  totalMonths: hydrated.totalMonths,
  bridges: hydrated.bridges ?? [],
  terrainSeed: 12345,
});
check('save round trip preserves exact building positions',
  JSON.stringify(afterSave.cells) === JSON.stringify(beforeSave.cells));
check('save round trip preserves land masks',
  JSON.stringify(afterSave.land) === JSON.stringify(beforeSave.land));
check('save round trip preserves citizens for real clothes',
  hydrated.citizens.length === state.citizens.length
  && JSON.stringify(afterSave.visual?.appearances)
    === JSON.stringify(beforeSave.visual?.appearances));
check('save round trip preserves bridges',
  JSON.stringify(afterSave.bridges) === JSON.stringify([bridge]));

// Old save without bridges still hydrates and publishes honestly.
const oldSave = JSON.parse(JSON.stringify(serializeGameState(state, 8000)));
delete oldSave.bridges;
const oldHydrated = hydrateGameState(oldSave);
const oldSaveShape = buildKingdomShape(oldHydrated.cubes, 8100, {
  population: oldHydrated.population,
  citizens: oldHydrated.citizens,
  totalMonths: oldHydrated.totalMonths,
  bridges: oldHydrated.bridges ?? [],
  terrainSeed: 12345,
});
check('old save hydrates; absent bridges publish as explicit none',
  Array.isArray(oldHydrated.cubes)
  && oldSaveShape.bridges?.length === 0
  && visitTruth(sanitizeKingdomShape(kingdomShapeWire(oldSaveShape)))
    .bridges === 'published');

// Placement carries registry time + pattern provenance.
const placement = neighbourPlacements(
  { wx: 0, wy: 0, uid: 'me' },
  [{ ...kingdom, shape: roundTrip, updatedAt: 4500 }],
  'bro',
)[0];
check('placement carries updatedAt + published pattern flag',
  placement.updatedAt === 4500 && placement.patternPublished === true);

// --- Visitor bridge movement: queue, deck height, never sea.
const fresh = createFreshGameState(7);
const seaCubes = fresh.cubes.map((c) => {
  const sea = c.col === 6;
  return {
    ...c,
    owner: 'player' as const,
    themeId: sea ? 'sea' as const : null,
    secondThemeId: null,
    naturalFeature: sea ? 'sea' as const : null,
  };
});
const seaCoords = seaCubes
  .filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const wooden: Bridge[] = [
  { id: 1, kind: 'wooden', row: 5, col: 6, dir: 'E' },
];
const planner = makeNeighbourStreetPlanner(
  seaCubes as never, seaCoords, wooden);
const west = cellToWorldCenter(5, 3);
const east = cellToWorldCenter(5, 9);
const deck = cellToWorldCenter(5, 6);
check('visitor planner deck height is deck top, ground elsewhere',
  planner.deckHeightAt?.(deck.x, deck.z) === 0.42
  && planner.deckHeightAt?.(west.x, west.z) === 0.06);
check('visitor planner dry point rejects sea beside deck',
  planner.dryPoint?.(deck.x, deck.z) === true
  && planner.dryPoint?.(deck.x, deck.z + 4) === false);

const queueWalkers = createNeighbourWalkers(
  'queue', 11, 5, [west, east], undefined, planner);
queueWalkers.forEach((w, i) => {
  w.x = west.x + i * 0.2;
  w.z = west.z;
  w.toX = deck.x;
  w.toZ = deck.z;
  w.route = [east];
  w.pause = 0;
  w.speed = 2;
});
let maxOnDeck = 0;
let seaSamples = 0;
let crossed = false;
for (let t = 0; t < 240; t++) {
  stepNeighbourWalkers(queueWalkers, 0.1, [west, east], planner);
  const onDeck = queueWalkers.filter((w) =>
    planner.deckAt?.(w.x, w.z)?.bridgeId === 1).length;
  maxOnDeck = Math.max(maxOnDeck, onDeck);
  for (const w of queueWalkers) {
    const cell = worldToCell(w.x, w.z);
    if (cell?.col === 6 && cell.row !== 5) seaSamples++;
    if (cell?.col === 6 && cell.row === 5) crossed = true;
    if (cell?.col === 6 && !planner.deckAt?.(w.x, w.z)) seaSamples++;
  }
}
check('visitor wooden bridge queue never exceeds capacity 2',
  maxOnDeck <= 2, `maxOnDeck=${maxOnDeck}`);
check('visitor bridge movement crosses deck, never sea',
  crossed && seaSamples === 0, `seaSamples=${seaSamples}`);

// Bridge removed while visitor is on deck: exit to bank, no sea.
const plannerGone = makeNeighbourStreetPlanner(
  seaCubes as never, seaCoords, []);
const onDeckWalker = createNeighbourWalkers(
  'exit', 3, 1, [west, east], undefined, planner)[0];
onDeckWalker.x = deck.x;
onDeckWalker.z = deck.z;
onDeckWalker.toX = east.x;
onDeckWalker.toZ = east.z;
onDeckWalker.route = [];
onDeckWalker.pause = 0;
const exiting = createNeighbourWalkers(
  'exit', 3, 1, [west, east], [onDeckWalker], plannerGone);
let exitSea = false;
for (let t = 0; t < 160; t++) {
  stepNeighbourWalkers(exiting, 0.1, [west, east], plannerGone);
  const cell = worldToCell(exiting[0].x, exiting[0].z);
  if (cell?.col === 6 && cell.row !== 5) exitSea = true;
}
const endCell = worldToCell(exiting[0].x, exiting[0].z);
check('visitor exits removed bridge to bank without sea walking',
  !exitSea && !!endCell && endCell.col !== 6,
  JSON.stringify({ x: exiting[0].x, z: exiting[0].z }));

// --- Source wiring: no spiral/ring/silent caps remain.
const shapeSrc = readFileSync('src/game/kingdomShape.ts', 'utf8');
const engineSrc = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const appSrc = readFileSync('src/App.tsx', 'utf8');
const authSrc = readFileSync('src/net/worldAuth.ts', 'utf8');
check('source has no spiral building placement',
  !shapeSrc.includes('Spiral slots')
  && !shapeSrc.includes('positions[tail--]'));
check('engine has no invented people ring or silent 28 cap',
  !engineSrc.includes('Ring around his capital')
  && !engineSrc.includes('Math.min(pop, 28)'));
check('engine + banner share visitTruth displayed count',
  engineSrc.includes('truth.displayedPeople')
  && appSrc.includes('visitingView.linesAr'));
check('publish watches citizens + cubes, signature commits only after verify',
  appSrc.includes('state.citizens, state.totalMonths')
  && appSrc.includes('requestVisitorPublish')
  && !appSrc.includes('shapeSignatureRef.current = sig'));
check('publish read-back verifies whole sanitized shape',
  authSrc.includes('canonicalJson(actual) === canonicalJson(expected)'));
check('version stamped checkpoint V3.94+',
  /GAME_VERSION = 'V3\.(9[4-9]|\d{3,})'/.test(readFileSync('src/game/updateGuard.ts', 'utf8'))
  && (readFileSync('index.html', 'utf8').includes('إصدار __GAME_VERSION__')
    || /إصدار V3\.(9[4-9]|\d{3,})/.test(readFileSync('index.html', 'utf8'))));

console.log(`v386 visit truth: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
