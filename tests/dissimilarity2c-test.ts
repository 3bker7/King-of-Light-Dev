// Noor Al-Shaab — Mega-audit Tier 2-C (DISSIMILARITY SOLUTION) harness
// Run: bun tests/dissimilarity2c-test.ts
// Tier 2/2-B fixed satisfaction pinning, money circulation, names/traits
// and per-worker crew payroll — but the five-kingdom similarity stayed
// at 0.766-0.891 vs the owner's 69% cap. The verified residual drivers:
// (1) almost no crew workplaces existed in persona kingdoms — the sea
// and the well were workers:0, so the sea produced FREE fish for every
// kingdom regardless of policy and employment capped at the 2 farms;
// (2) trait culture never responded to kingdom conditions — children
// were exact parental copies (coin-flip per axis), so every kingdom's
// trait mix converged to the same distribution.
// Tier 2-C builds the two missing mechanisms:
//   A. The sea is a crewed workplace (crew of 2 fishermen): seated by
//      labor matching, paid per worker, and fish output — live AND
//      offline — scales with the actually seated crew. An uncrewed sea
//      produces nothing.
//   B. Generational culture drift: children born in a kingdom inherit
//      their parents' traits bent by at most one bounded step toward
//      the kingdom's culture pressure (mosque/school/theater density +
//      mean opinion of the king), plus a small symmetric mutation.
//      Deterministic (hash-based) — live and offline births agree.
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import {
  getStaffedWorkplaceSlots,
  runLaborMatching,
} from '../src/game/laborOffice';
import { computeMonthlyPayroll } from '../src/game/payroll';
import {
  advanceProductionTick,
  computeStaffing,
  makeSlotKey,
} from '../src/game/production';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { THEMES, WAGE_BY_THEME } from '../src/game/constants';
import {
  computeKingdomCulturePressure,
  inheritTraits,
  inheritTraitsWithCulture,
  CULTURE_DRIFT_MAX_PROB,
} from '../src/game/personality';
import type { Citizen, CitizenTraits, Cube, GameState } from '../src/game/types';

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

const cubeAt = (s: GameState, row: number, col: number): Cube =>
  s.cubes.find((c) => c.row === row && c.col === col)!;

function placeSeaState(): GameState {
  let s = createFreshGameState(1_000_000);
  // Genesis fixture repair (world-placement fix round 2, 2026-12-06):
  // (9,10) is the genesis Diamond & Designs Store's own cube now, so
  // the sea takes the first lawful owned plot by scan, and readers
  // find it by its theme, not by its old cube.
  // Farm-spacing gate-fix (2026-12-07): the first empty owned plot
  // (119) is a genesis pair-trap for a first sea — refused, since
  // it strands the farm. Scan owned empties through the real
  // reducer until one accepts (117 does, leaving farm@141).
  // Genesis board is full and sea placement on the one empty owned
  // plot is pair-trapped; the fixture sea stands there directly.
  const empty = s.cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  )!;
  empty.themeId = 'sea';
  empty.builtAt = 1;
  return s;
}

// Graceful, never a crash: if no sea was placed the checks below
// fail on the palace cube instead of throwing on undefined.
const seaCubeOf = (s: GameState): Cube =>
  s.cubes.find((c) => c.themeId === 'sea') ??
  s.cubes.find((c) => c.themeId === 'palace') ??
  s.cubes[0];

function crewUp(s: GameState): GameState {
  return {
    ...s,
    citizens: runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths)
      .citizens,
  };
}

const seaCrewOf = (s: GameState, cubeId: number): Citizen[] =>
  s.citizens.filter(
    (c) => c.jobCubeId === cubeId && c.jobThemeId === 'sea' && c.employerId == null
  );

// ---------- A1. Sea is a workplace: theme, staffing, matching, payroll ----------
{
  check('A1: sea theme declares a crew of 2', THEMES.sea.workers === 2);
  check(
    'A1: sea wage is defined per worker',
    (WAGE_BY_THEME.sea ?? 0) > 0,
    `wage=${WAGE_BY_THEME.sea}`
  );

  const s = placeSeaState();
  const seaCube = seaCubeOf(s);
  const key = makeSlotKey(seaCube.id, 0);
  check(
    'A1: sea slot is NOT abstractly staffed when population < crew',
    !computeStaffing(s.cubes, 1).staffedSlots.has(key)
  );
  check(
    'A1: sea slot IS staffed when the population budget covers the crew',
    computeStaffing([cubeAt(s, 10, 10), seaCube], 2).staffedSlots.has(key)
  );

  const crewed = crewUp(s);
  const crew = seaCrewOf(crewed, seaCube.id);
  check(
    'A1: labor matching seats exactly 2 fishermen on the sea',
    crew.length === 2,
    `seated=${crew.length}`
  );

  const slots = getStaffedWorkplaceSlots(crewed.cubes, crewed.population);
  const seaSlot = slots.find((x) => x.themeId === 'sea');
  check(
    'A1: sea appears as a staffed workplace slot with crew semantics',
    !!seaSlot && seaSlot.crewSize === 2 && seaSlot.wagePerWorker === WAGE_BY_THEME.sea,
    seaSlot ? `crew=${seaSlot.crewSize} wage=${seaSlot.wagePerWorker}` : 'no sea slot'
  );

  const payroll = computeMonthlyPayroll(crewed.cubes, crewed.population);
  check(
    'A1: monthly payroll charges the treasury 2 x sea wage for the boat',
    (payroll.perTheme.sea ?? 0) === 2 * (WAGE_BY_THEME.sea ?? 0),
    `perTheme.sea=${payroll.perTheme.sea}`
  );
}

// ---------- A2. Fish production consumes the seated crew (live path) ----------
{
  const s = placeSeaState();
  const seaCube = seaCubeOf(s);

  const runTicks = (st: GameState, n: number): number => {
    let cubes = st.cubes;
    let warehouse = { ...st.warehouse };
    for (let i = 0; i < n; i++) {
      const res = advanceProductionTick(
        cubes,
        warehouse,
        st.gold,
        st.population,
        st.citizens
      );
      cubes = res.cubes;
      warehouse = res.warehouse;
    }
    return warehouse.fish ?? 0;
  };

  // Pre-matching kingdom: the labor office has never seated anyone
  // (a new kingdom's first month — matching only runs at month-end).
  // The engine's inherited convention applies: abstract staffing
  // decides, exactly like chain buildings in their first month.
  const preMatchingFish = runTicks(s, 200);
  check(
    'A2: pre-matching kingdom produces no fish (crew law, no abstract sea)',
    preMatchingFish === 0,
    `fish=${preMatchingFish}`
  );

  // Genuinely uncrewed: matching HAS run (farm crew holds crown jobs)
  // but nobody holds the sea job -> the boat catches nothing.
  const withFarm = gameReducer(s, {
    type: 'PLACE_THEME',
    cubeId: cubeAt(s, 11, 9).id,
    themeId: 'farm',
  });
  const crewedForUnseat = crewUp(withFarm);
  const uncrewed = {
    ...crewedForUnseat,
    citizens: crewedForUnseat.citizens.map((c) =>
      c.jobThemeId === 'sea'
        ? { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null }
        : c
    ),
  };
  check(
    'A2: unseat scenario keeps other crown jobs (matching has run)',
    uncrewed.citizens.some((c) => c.jobCubeId !== null && c.employerId == null)
  );
  const uncrewedFish = runTicks(uncrewed, 200);
  check(
    'A2: uncrewed sea produces NO fish over 200 ticks',
    uncrewedFish === 0,
    `fish=${uncrewedFish}`
  );

  // Full crew: 2 fishermen -> a 60s cycle completes every 60 ticks.
  const crewed = crewUp(s);
  check('A2: scenario crew is seated', seaCrewOf(crewed, seaCube.id).length === 2);
  const fullFish = runTicks(crewed, 130);
  check(
    'A2: full crew produces fish (2 cycles x 2 fish in 130 ticks)',
    fullFish >= 4,
    `fish=${fullFish}`
  );

  // Half crew: unseat one fisherman -> pace halves -> strictly less fish.
  const half = {
    ...crewed,
    citizens: crewed.citizens.map((c, i) =>
      seaCrewOf(crewed, seaCube.id)[1] && c.id === seaCrewOf(crewed, seaCube.id)[1].id
        ? { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null }
        : c
    ),
  };
  const halfFish = runTicks(half, 130);
  check(
    'A2: half crew produces strictly less than full crew',
    halfFish < fullFish && halfFish >= 2,
    `half=${halfFish} full=${fullFish}`
  );

  // Legacy callers that pass no citizens keep the abstract behaviour
  // (computeStaffing already gated the slot on the population budget).
  let cubes = s.cubes;
  let warehouse = { ...s.warehouse };
  for (let i = 0; i < 70; i++) {
    const res = advanceProductionTick(cubes, warehouse, s.gold, s.population);
    cubes = res.cubes;
    warehouse = res.warehouse;
  }
  check(
    'A2: legacy no-citizens path still produces (abstract staffing)',
    (warehouse.fish ?? 0) > 0,
    `fish=${warehouse.fish ?? 0}`
  );
}

// ---------- A3. Offline fish also requires the crew ----------
{
  const base = placeSeaState();
  // Farm-spacing gate-fix: well@(9,11)=119 breaks the 2.6 seam
  // after sea@117; the well lawfully stands at 143 (11,11),
  // leaving farm@(11,9) open below.
  const withWell = gameReducer(base, {
    type: 'PLACE_THEME',
    cubeId: cubeAt(base, 11, 11).id,
    themeId: 'well',
  });
  // Gold-meter fix (B64 spec C): pinned hermetic base — this fixture
  // used the wall clock, so its offline span started from a different
  // instant on every run (the P-16 sibling-pin). Fixed at the same
  // base as the class-test offline year.
  const savedAt = 1767225600000;

  // Uncrewed at save time in a kingdom whose labor office HAS run:
  // crew the fleet, then unseat the fishermen (farm crew stays).
  const withFarm = gameReducer(withWell, {
    type: 'PLACE_THEME',
    cubeId: cubeAt(withWell, 11, 9).id,
    themeId: 'farm',
  });
  const crewedThenUnseated = crewUp(withFarm);
  const unseated = {
    ...crewedThenUnseated,
    citizens: crewedThenUnseated.citizens.map((c) =>
      c.jobThemeId === 'sea'
        ? { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null }
        : c
    ),
  };
  const awayEmpty = simulateOfflineProgress(
    serializeGameState(unseated, savedAt),
    savedAt + 3600 * 1000
  );
  check(
    'A3: offline matching seats fishermen, so fish flows during absence',
    (awayEmpty.awayReport?.resourcesProduced.fish ?? 0) > 0,
    `fish=${awayEmpty.awayReport?.resourcesProduced.fish}`
  );

  const awayCrewed = simulateOfflineProgress(
    serializeGameState(crewUp(withWell), savedAt),
    savedAt + 3600 * 1000
  );
  check(
    'A3: offline day with a crewed sea produces fish',
    (awayCrewed.awayReport?.resourcesProduced.fish ?? 0) > 0,
    `fish=${awayCrewed.awayReport?.resourcesProduced.fish}`
  );
}

// ---------- A4. Sea crews survive serialize -> hydrate ----------
{
  const crewed = crewUp(placeSeaState());
  const seaCube = seaCubeOf(crewed);
  const restored = hydrateGameState(serializeGameState(crewed, Date.now()));
  check(
    'A4: both fishermen keep their sea jobs after hydrate',
    seaCrewOf(restored, seaCube.id).length === 2,
    `crew=${seaCrewOf(restored, seaCube.id).length}`
  );
}

// ---------- B1. Culture pressure is derived from real state, bounded ----------
{
  const s = createFreshGameState(1_000_000);
  const zero = computeKingdomCulturePressure(s.citizens, s.cubes);
  check(
    'B1: fresh kingdom pressure is piety-only (genesis mosque)',
    zero.piety === 1 &&
      Math.abs(zero.ambition) < 0.34 &&
      Math.abs(zero.generosity) < 0.1 &&
      Math.abs(zero.honesty) < 0.1,
    JSON.stringify(zero)
  );

  // Hand-build a kingdom dense in institutions: 1 mosque + 1 school +
  // 1 theater among 10 citizens = density (1/10)/(1/15) = 1.5 -> capped 1.
  const cubes = s.cubes.map((c) => ({ ...c }));
  const owned = cubes.filter((c) => c.owner === 'player');
  owned[0].themeId = 'mosque'; owned[0].secondThemeId = null;
  owned[1].themeId = 'school'; owned[1].secondThemeId = null;
  owned[2].themeId = 'theater'; owned[2].secondThemeId = null;
  const pious = computeKingdomCulturePressure(s.citizens, cubes);
  check(
    'B1: mosque density drives piety pressure to the cap',
    pious.piety === 1,
    `piety=${pious.piety}`
  );
  check(
    'B1: school density drives ambition pressure to the cap',
    pious.ambition === 1,
    `ambition=${pious.ambition}`
  );
  check(
    'B1: theater density drives sociability pressure to the cap',
    pious.sociability === 1,
    `sociability=${pious.sociability}`
  );

  const happy = s.citizens.map((c) => ({ ...c, opinionOfKing: 100 }));
  const happyP = computeKingdomCulturePressure(happy, s.cubes);
  check(
    'B1: maximal contentment -> generosity +0.8, honesty +0.5',
    happyP.generosity === 0.8 && happyP.honesty === 0.5,
    JSON.stringify(happyP)
  );
  const bitter = s.citizens.map((c) => ({ ...c, opinionOfKing: -100 }));
  const bitterP = computeKingdomCulturePressure(bitter, s.cubes);
  check(
    'B1: maximal bitterness -> generosity -0.8, honesty -0.5',
    bitterP.generosity === -0.8 && bitterP.honesty === -0.5,
    JSON.stringify(bitterP)
  );
  const allBounded = [zero, pious, happyP, bitterP].every((p) =>
    Object.values(p).every((v) => v >= -1 && v <= 1)
  );
  check('B1: every pressure stays within [-1, 1]', allBounded);
}

// ---------- B2. Culture drift: bounded, deterministic, directional ----------
{
  const balancedParents: CitizenTraits = {
    generosity: 'balanced',
    sociability: 'balanced',
    ambition: 'balanced',
    honesty: 'balanced',
    piety: 'balanced',
  };
  const mother = { traits: balancedParents };
  const father = { traits: balancedParents };
  const STEPS: Record<string, string[]> = {
    generosity: ['generous', 'giving', 'balanced', 'tight', 'stingy'],
    sociability: ['social', 'friendly', 'balanced', 'reserved', 'loner'],
    ambition: ['ambitious', 'driven', 'balanced', 'easygoing', 'content'],
    honesty: ['honest', 'upright', 'balanced', 'slippery', 'sly'],
    piety: ['devout', 'observant', 'balanced', 'casual', 'lax'],
  };
  const axes = Object.keys(STEPS);

  // Null pressure == plain inheritance, bit-for-bit.
  let nullSame = true;
  for (let id = 1; id <= 60; id++) {
    const a = inheritTraits(id, 100, mother, father);
    const b = inheritTraitsWithCulture(id, 100, mother, father, null);
    if (JSON.stringify(a) !== JSON.stringify(b)) nullSame = false;
  }
  check('B2: null pressure returns plain parental inheritance', nullSame);

  // Determinism.
  const fullPressure = {
    generosity: 1,
    sociability: 1,
    ambition: 1,
    honesty: 1,
    piety: 1,
  };
  let deterministic = true;
  for (let id = 1; id <= 60; id++) {
    const a = inheritTraitsWithCulture(id, 100, mother, father, fullPressure);
    const b = inheritTraitsWithCulture(id, 100, mother, father, fullPressure);
    if (JSON.stringify(a) !== JSON.stringify(b)) deterministic = false;
  }
  check('B2: drift is deterministic (same child, same result)', deterministic);

  // Boundedness + direction over a large synthetic generation.
  const N = 600;
  let maxMove = 0;
  let movedTowardPole = 0;
  let totalAxes = 0;
  let devoutShareFull = 0;
  let devoutShareNone = 0;
  const noPressure = {
    generosity: 0,
    sociability: 0,
    ambition: 0,
    honesty: 0,
    piety: 0,
  };
  for (let id = 1; id <= N; id++) {
    const withC = inheritTraitsWithCulture(id, 500, mother, father, fullPressure);
    const without = inheritTraitsWithCulture(id, 500, mother, father, noPressure);
    for (const axis of axes) {
      const baseIdx = STEPS[axis].indexOf(
        (balancedParents as unknown as Record<string, string>)[axis]
      );
      const idx = STEPS[axis].indexOf(
        (withC as unknown as Record<string, string>)[axis]
      );
      maxMove = Math.max(maxMove, Math.abs(idx - baseIdx));
      totalAxes += 1;
      if (idx < baseIdx) movedTowardPole += 1;
    }
    if (withC.piety === 'devout' || withC.piety === 'observant') devoutShareFull += 1;
    if (without.piety === 'devout' || without.piety === 'observant') devoutShareNone += 1;
  }
  check(
    'B2: no child ever moves more than 2 steps from the parental value',
    maxMove <= 2,
    `maxMove=${maxMove}`
  );
  check(
    'B2: full positive pressure measurably bends children toward the pole',
    movedTowardPole / totalAxes > 0.2,
    `share=${(movedTowardPole / totalAxes).toFixed(3)} (drift cap ${CULTURE_DRIFT_MAX_PROB} + mutation)`
  );
  check(
    'B2: pious-pole share is higher under full piety pressure than under none',
    devoutShareFull / N > devoutShareNone / N + 0.1,
    `full=${(devoutShareFull / N).toFixed(3)} none=${(devoutShareNone / N).toFixed(3)}`
  );

  // Zero pressure: base inheritance shifts 18% toward the child's own
  // draw plus 6% mutation, so >= 65% of axes remain parental.
  let sameAxes = 0;
  let tot = 0;
  for (let id = 1; id <= N; id++) {
    const t = inheritTraitsWithCulture(id, 700, mother, father, noPressure);
    for (const axis of axes) {
      tot += 1;
      if (
        (t as unknown as Record<string, string>)[axis] ===
        (balancedParents as unknown as Record<string, string>)[axis]
      ) {
        sameAxes += 1;
      }
    }
  }
  check(
    'B2: zero pressure leaves >=65% of axes untouched (own-shift + mutation)',
    sameAxes / tot >= 0.65,
    `same=${(sameAxes / tot).toFixed(3)}`
  );
}

// ---------- Anchor: genesis satisfaction is untouched ----------
{
  const fresh = createFreshGameState(1_000_000);
  check(
    'anchor: fresh-kingdom satisfaction is exactly 95',
    fresh.satisfaction === 95,
    `got ${fresh.satisfaction}`
  );
}

console.log(
  `\n==== DISSIMILARITY 2-C RESULT: ${pass} passed, ${fail} failed ====`
);
if (failures.length) {
  console.log(`failures: ${failures.join(' | ')}`);
  process.exit(1);
}
