// Noor Al-Shaab — logic test harness (runs the real game modules, no UI)
// Run: bun tests/logic-test.ts
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../repo/src/game/gameState';
import {
  canPlaceThemeOnCube,
  checkMaterialCosts,
  computeStaffing,
  getCubePurchasePrice,
  getSeaFishOutput,
  isPurchasableNeutralCube,
} from '../repo/src/game/production';
import {
  computeNeedsAndSatisfaction,
  getEntertainmentBreakdown,
  getTotalFood,
  processDayRolloverPeople,
} from '../repo/src/game/people';
import { rolloverBoursePrices } from '../repo/src/game/economy';
import { serializeGameState, simulateOfflineProgress } from '../repo/src/game/save';
import { runLaborMatching } from '../repo/src/game/laborOffice';

// Tier 2-C scenario helper: since the sea became a crewed workplace,
// a scenario that wants fish must first crew the boat — via the game's
// own labor matching, exactly as the monthly processor does in play.
function crewTheFleet(s: GameState): GameState {
  return {
    ...s,
    citizens: runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths)
      .citizens,
  };
}
import { createEmptyWarehouse, THEMES } from '../repo/src/game/constants';
import type { GameState } from '../repo/src/game/types';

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
function cubeAt(s: GameState, row: number, col: number) {
  return s.cubes[row * 12 + col];
}

/** First lawful owned build plot, by property (see placeSea below). */
function firstEmptyOwned(s: GameState) {
  return s.cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && !c.isRocky
  )!;
}

/** * Genesis fixture repair (world-placement fix round 2, 2026-12-06):
 * the suites' canonical first build plot (9,10) is the genesis Diamond
 * & Designs Store's own cube now, so a hard-coded build there is
 * refused as occupied. The intent is "the first lawful owned plot" —
 * scan owned empty non-rocky cubes instead of naming one cube.
 */
function placeSea(s: GameState): GameState {
  // Farm-spacing gate-fix (2026-12-07): the first empty owned plot
  // (119) is now a genesis pair-trap for a first sea — it would
  // strand the farm objective and is refused with guidance. The
  // intent is "a lawful sea", so scan owned empties through the
  // real reducer until one accepts (117 does, leaving farm@141).
  for (const c of s.cubes) {
    if (c.owner !== 'player' || c.themeId !== null) continue;
    const next = gameReducer(s, {
      type: 'PLACE_THEME',
      cubeId: c.id,
      themeId: 'sea',
    });
    if (next.cubes[c.id].themeId === 'sea') return next;
  }
  return s;
}
function ticks(s: GameState, n: number): GameState {
  let cur = s;
  for (let i = 0; i < n; i++) cur = gameReducer(cur, { type: 'TICK' });
  return cur;
}

// ---------- 1. Fresh game shape ----------
{
  const s = createFreshGameState(1_000_000);
  check('fresh: 144 cubes', s.cubes.length === 144);
  check('fresh: 9 owned', s.cubes.filter((c) => c.owner === 'player').length === 9);
  check('fresh: palace at (10,10)', cubeAt(s, 10, 10).themeId === 'palace');
  const h = cubeAt(s, 10, 11);
  check('fresh: 2 houses at (10,11)', h.themeId === 'house' && h.secondThemeId === 'house');
  // Merge reconciliation (Tier 2-C into main): genesis values are Tier 4
  // D1's — gold 1,500, crops 100, water 50 (see difficulty-test D1).
  check('fresh: gold 1500 / pop 10', s.gold === 1500 && s.population === 10);
  check('fresh: crops 100 / water 50', s.warehouse.crops === 100 && s.warehouse.water === 50);
  check('fresh: level 1, day 1', s.level === 1 && s.day === 1);
  check('fresh: 6 villages seeded', s.cubes.filter((c) => c.isVillage).length === 6,
    `got ${s.cubes.filter((c) => c.isVillage).length}`);
  check('fresh: 14 rocky cells', s.cubes.filter((c) => c.isRocky).length === 14,
    `got ${s.cubes.filter((c) => c.isRocky).length}`);
}

// ---------- 2. Distance pricing from the palace ----------
{
  const s = createFreshGameState(1_000_000);
  // palace (10,10). (8,10): dist 2 -> 30*1.30=39 -> 40. (9,8): dist 3 -> 43.5 -> 45. (5,5): dist 10 -> 75.
  check('price (8,10)=40', getCubePurchasePrice(s.cubes, cubeAt(s, 8, 10)) === 40,
    `got ${getCubePurchasePrice(s.cubes, cubeAt(s, 8, 10))}`);
  check('price (9,8)=45', getCubePurchasePrice(s.cubes, cubeAt(s, 9, 8)) === 45,
    `got ${getCubePurchasePrice(s.cubes, cubeAt(s, 9, 8))}`);
  check('price (5,5)=75', getCubePurchasePrice(s.cubes, cubeAt(s, 5, 5)) === 75,
    `got ${getCubePurchasePrice(s.cubes, cubeAt(s, 5, 5))}`);
}

// ---------- 3. Purchasability ----------
{
  const s = createFreshGameState(1_000_000);
  check('village (8,9) NOT purchasable', !isPurchasableNeutralCube(s.cubes, cubeAt(s, 8, 9)));
  check('(8,10) purchasable', isPurchasableNeutralCube(s.cubes, cubeAt(s, 8, 10)));
  check('(0,0) not purchasable', !isPurchasableNeutralCube(s.cubes, cubeAt(s, 0, 0)));
  check('owned cell not purchasable', !isPurchasableNeutralCube(s.cubes, cubeAt(s, 10, 10)));
}

// ---------- 4. Placement rules ----------
{
  const s = createFreshGameState(1_000_000);
  const rockyOwned = cubeAt(s, 9, 9); // rocky + owned + empty
  const plainOwned = firstEmptyOwned(s); // owned + empty, not rocky (by property — (9,10) is the genesis shop's cube now)
  check('mine on plain cell -> rocky_required',
    canPlaceThemeOnCube(plainOwned, 'iron_mine', 2).reason === 'rocky_required');
  check('mine on rocky in L1 -> invalid (locked)',
    !canPlaceThemeOnCube(rockyOwned, 'iron_mine', 1).valid);
  check('mine on rocky in L2 -> valid',
    canPlaceThemeOnCube(rockyOwned, 'iron_mine', 2).valid);
  check('palace can never be placed by player',
    !canPlaceThemeOnCube(plainOwned, 'palace', 2).valid);
  check('sea on empty owned -> valid slot 0',
    canPlaceThemeOnCube(plainOwned, 'sea', 1).targetSlot === 0);
  check('well (half) on house cell -> slot 1 blocked (house is half, second house exists)',
    !canPlaceThemeOnCube(cubeAt(s, 10, 11), 'well', 1).valid);
}

// ---------- 5. Placement via reducer + objective reward ----------
{
  let s = createFreshGameState(1_000_000);
  const goldBefore = s.gold;
  // Farm-spacing gate-fix: first-empty 119 is a pair-trap sea plot;
  // placeSea finds the lawful plot, found back by theme.
  s = placeSea(s);
  const seaCube = s.cubes.find((c) => c.themeId === 'sea')!;
  check('sea placed', s.cubes[seaCube.id].themeId === 'sea');
  check('sea cost 40 deducted, objective +20 paid', s.gold === goldBefore - 40 + 20,
    `gold=${s.gold}`);
  check('build_sea objective completed',
    s.objectives.find((o) => o.id === 'build_sea')?.completed === true);
}

// ---------- 6. Production over time ----------
{
  let s = createFreshGameState(1_000_000);
  s = placeSea(s);
  // Farm-spacing gate-fix: after sea@117 the first-empty well plot
  // (119) breaks the 2.6 seam and 129 would strand the farm; the
  // well lawfully stands at 143, leaving farm@141 open.
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: 143, themeId: 'well' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 11, 9).id, themeId: 'farm' });
  s = crewTheFleet(s); // Tier 2-C: fishermen must be seated before the sea yields fish
  const fish0 = s.warehouse.fish;
  s = ticks(s, 61);
  check('sea produced fish after 60s', s.warehouse.fish > fish0, `fish=${s.warehouse.fish}`);
  const crops0 = s.warehouse.crops;
  const water0 = s.warehouse.water;
  s = ticks(s, 120);
  check('farm produced crops & consumed water',
    s.warehouse.crops > crops0, `crops ${crops0}->${s.warehouse.crops}, water ${water0}->${s.warehouse.water}`);
}

// ---------- 7. Sea adjacency bonus ----------
{
  const s = createFreshGameState(1_000_000);
  const cubes = s.cubes.map((c) => ({ ...c }));
  // make (9,10),(9,11),(10,9) seas around target sea (9,10)... simpler: target (10,9)
  const set = (r: number, c: number) => { cubes[r * 12 + c].themeId = 'sea'; cubes[r * 12 + c].owner = 'player'; };
  set(10, 9); set(9, 9); set(11, 9); // target (10,9) with 2 sea neighbors
  const out = getSeaFishOutput(cubes, cubes[10 * 12 + 9]);
  check('sea with 2 neighbors: +50% -> 3 fish', out.amount === 3 && out.bonusPercent === 50,
    `got ${out.amount}/${out.bonusPercent}%`);
}

// ---------- 8. Satisfaction & hunger cap ----------
{
  const s = createFreshGameState(1_000_000);
  const ev = computeNeedsAndSatisfaction(s.cubes, s.warehouse, s.population, false);
  check('fresh satisfaction = 85 (45+20+20+0)', ev.satisfaction === 85, `got ${ev.satisfaction}`);
  const evH = computeNeedsAndSatisfaction(s.cubes, s.warehouse, s.population, true);
  check('hunger day caps satisfaction at 30', evH.satisfaction <= 30, `got ${evH.satisfaction}`);
  check('getTotalFood excludes water', getTotalFood(s.warehouse) === 100);
}

// ---------- 9. Day rollover: hunger + L1 floor + growth ----------
{
  const s = createFreshGameState(1_000_000);
  const empty = createEmptyWarehouse();
  const r1 = processDayRolloverPeople(s.cubes, empty, 10, 50, 1);
  check('zero food day -> hungerFlag', r1.hungerFlag === true);
  const r2 = processDayRolloverPeople(s.cubes, empty, 6, 50, 1);
  check('L1 population floor = 5', r2.population >= 5, `got ${r2.population}`);
  const rich = { ...createEmptyWarehouse(), crops: 100, water: 100 };
  const r3 = processDayRolloverPeople(s.cubes, rich, 8, 50, 1);
  check('happy+capacity -> population grows +2', r3.population === 10, `got ${r3.population}`);
  check('rollover consumes food & water',
    (rich.crops - r3.warehouse.crops) >= 8 && r3.warehouse.water < 100);
}

// ---------- 10. Bourse drift bounds ----------
{
  const s = createFreshGameState(1_000_000);
  let maxPctL1 = 0;
  for (let i = 0; i < 300; i++) {
    const r = rolloverBoursePrices(s.prices, s.dailyBought, s.dailySold, 1);
    const pct = Math.abs(((r.prices.goldOre - s.prices.goldOre) / s.prices.goldOre) * 100);
    maxPctL1 = Math.max(maxPctL1, pct);
  }
  check('L1 drift within ±7% (goldOre, 300 samples)', maxPctL1 <= 7.6, `max=${maxPctL1.toFixed(2)}%`);
  let maxPctL2 = 0;
  for (let i = 0; i < 300; i++) {
    const r = rolloverBoursePrices(s.prices, s.dailyBought, s.dailySold, 2);
    const pct = Math.abs(((r.prices.goldOre - s.prices.goldOre) / s.prices.goldOre) * 100);
    maxPctL2 = Math.max(maxPctL2, pct);
  }
  check('L2 drift within ±15% (goldOre, 300 samples)', maxPctL2 <= 15.6, `max=${maxPctL2.toFixed(2)}%`);
}

// ---------- 11. Village joins free after 2 loyal days ----------
{
  let s = createFreshGameState(1_000_000);
  s = { ...s, reputation: 90 };
  const vBefore = cubeAt(s, 8, 9);
  check('village starts neutral', vBefore.owner === 'neutral' && vBefore.isVillage);
  // V5 clock: a day = 28,800 ticks. Cross two midnights via the clock to drive 2 full days.
  const crossMidnight = (st: typeof s) =>
    gameReducer({ ...st, clock: { secondsOfDay: 86_399, totalGameSeconds: st.clock.totalGameSeconds } }, { type: 'TICK' });
  s = crossMidnight(s);
  s = crossMidnight(s);
  const vAfter = cubeAt(s, 8, 9);
  check('village joined free after 2 days at rep>=55',
    vAfter.owner === 'player' && !vAfter.isVillage, `owner=${vAfter.owner}`);
  // Both adjacent villages (8,9) and (9,8) join — per spec; the old "= 1" expectation was wrong.
  check('villagesJoined = 2 (both adjacent villages)', s.villagesJoined === 2, `got ${s.villagesJoined}`);
  check('joined village got 2 houses',
    vAfter.themeId === 'house' && vAfter.secondThemeId === 'house');
}

// ---------- 12. Material costs gate (Level 2) ----------
{
  let s = createFreshGameState(1_000_000);
  // Farm-spacing gate-fix: a first workshop on genesis land traps
  // the farm+sea pair and is refused before materials are judged;
  // this case tests MATERIAL costs in a progressed kingdom, so
  // the pair objectives are complete here (citizen-life precedent).
  s = {
    ...s,
    level: 2,
    gold: 5000,
    objectives: s.objectives.map((o) =>
      o.id === 'build_farm' || o.id === 'build_sea'
        ? { ...o, completed: true }
        : o
    ),
  };
  const chk = checkMaterialCosts(s.warehouse, 'workshop');
  check('workshop missing wood4+stone2 detected', !chk.ok && chk.missing.length === 2);
  const goldBefore = s.gold;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 11, 10).id, themeId: 'workshop' });
  check('workshop blocked without materials', cubeAt(s, 11, 10).themeId === null && s.gold === goldBefore);
  s = { ...s, warehouse: { ...s.warehouse, wood: 10, stone: 10 } };
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 11, 10).id, themeId: 'workshop' });
  check('workshop placed with materials', cubeAt(s, 11, 10).themeId === 'workshop');
  check('materials deducted (wood-4, stone-2)',
    s.warehouse.wood === 6 && s.warehouse.stone === 8, `wood=${s.warehouse.wood} stone=${s.warehouse.stone}`);
}

// ---------- 13. Mosque entertainment formula ----------
{
  const s = createFreshGameState(1_000_000);
  const cubes = s.cubes.map((c) => ({ ...c }));
  cubes[9 * 12 + 10].themeId = 'mosque'; // owned empty cell
  const ent = getEntertainmentBreakdown(cubes, s.warehouse);
  check('mosque adds +30 entertainment', ent.mosque && ent.score >= 30, `score=${ent.score}`);
  const ev = computeNeedsAndSatisfaction(cubes, s.warehouse, s.population, false);
  check('entertainment component reflects mosque', ev.needs.entertainment >= 30);
}

// ---------- 14. Offline simulation ----------
{
  let s = createFreshGameState(1_000_000);
  s = placeSea(s);
  // Farm-spacing gate-fix: after sea@117 the first-empty well plot
  // (119) breaks the 2.6 seam and 129 would strand the farm; the
  // well lawfully stands at 143, leaving farm@141 open.
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: 143, themeId: 'well' });
  s = crewTheFleet(s); // Tier 2-C: offline fish also requires the crew seated at save time
  const savedAt = Date.now();
  const persisted = serializeGameState(s, savedAt);
  // V5 clock as amended by A1: 1 game day = 1 real hour; offline cap = 90 game days.
  const { restored, awayReport } = simulateOfflineProgress(persisted, savedAt + 1 * 3600 * 1000);
  check('offline 1h: away report exists', awayReport !== null);
  check('offline 1h: exactly 1 day elapsed', awayReport?.daysElapsed === 1, `got ${awayReport?.daysElapsed}`);
  check('offline: fish produced', (awayReport?.resourcesProduced.fish ?? 0) > 0,
    `fish=${awayReport?.resourcesProduced.fish}`);
  check('offline: pop delta clamped to ±6', Math.abs(awayReport?.populationDelta ?? 99) <= 6,
    `delta=${awayReport?.populationDelta}`);
  const capped = simulateOfflineProgress(persisted, savedAt + 100 * 24 * 3600 * 1000);
  check('offline cap: 100 real days capped at 90 game days', capped.awayReport?.daysElapsed === 90,
    `got ${capped.awayReport?.daysElapsed}`);
}

// ---------- 15. Save roundtrip ----------
{
  const s = createFreshGameState(1_000_000);
  const h = hydrateGameState(serializeGameState({ ...s, gold: 777, population: 12 }, 5_000));
  check('hydrate preserves gold/pop', h.gold === 777 && h.population === 12);
}

// ---------- 16. Staffing priority ----------
{
  let s = createFreshGameState(1_000_000);
  s = { ...s, population: 2 };
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 11, 9).id, themeId: 'farm' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 11, 10).id, themeId: 'farm' });
  const st = computeStaffing(s.cubes, s.population);
  check('staffing: only first-priority farm staffed with 2 workers',
    st.totalWorkersEmployed === 2, `employed=${st.totalWorkersEmployed}`);
}

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('Failed:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
