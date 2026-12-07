// Noor Al-Shaab — first-session truth/guidance fixes (S1, S2, S3, S3b, S7, S8)
// Failing-first suite for branch sandbox/first-session-fixes.
// Behavior-level: drives the real reducer / reconcile / save layer.
// Run: bun sandbox-tests/first-session-test.ts
import {
  createFreshGameState,
  gameReducer,
} from '../src/game/gameState';
import { reconcileCitizens } from '../src/game/citizens';
import { advisorBriefing } from '../src/game/advisor';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { STRINGS } from '../src/game/strings';
import type { GameState, ThemeId } from '../src/game/types';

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

function dayWrap(s: GameState): GameState {
  return gameReducer(
    {
      ...s,
      clock: {
        secondsOfDay: 86_399,
        totalGameSeconds: s.clock.totalGameSeconds,
      },
    },
    { type: 'TICK' }
  );
}

function toastTexts(s: GameState): string[] {
  return s.toasts.map((t) => t.message);
}

function newestToast(s: GameState): string {
  return s.toasts.length > 0 ? s.toasts[s.toasts.length - 1].message : '';
}

/** Place a theme on the first cube where placement actually succeeds. */
function placeFirst(s: GameState, themeId: ThemeId): GameState {
  for (const cube of s.cubes) {
    const before = JSON.stringify(s.cubes[cube.id]);
    const next = gameReducer(s, {
      type: 'PLACE_THEME',
      cubeId: cube.id,
      themeId,
    });
    if (JSON.stringify(next.cubes[cube.id]) !== before) return next;
  }
  return s;
}

function objectiveDone(s: GameState, id: string): boolean {
  const o = s.objectives.find((x) => x.id === id);
  return !!o && o.completed;
}

// ───────────────────────────── S1 — water is invisible ─────────────────────

// S1a: the founding toast must name water AND the well alongside food.
{
  const g = createFreshGameState(1_000_000);
  const founding = toastTexts(g).join(' ');
  check(
    'S1a founding toast names water',
    founding.includes('ماء') || founding.includes('الماء'),
    `toasts=${JSON.stringify(toastTexts(g))}`
  );
  check(
    'S1a founding toast names the well as a first mission',
    founding.includes('بئر'),
    `toasts=${JSON.stringify(toastTexts(g))}`
  );
}

// S1b: farm placed + stored water nearly gone → a water-shortage warning
// fires at the day rollover (computed threshold, ~2 days of consumption).
{
  let s = createFreshGameState(1_000_000);
  s = placeFirst(s, 'wheat_farm');
  const placed = JSON.stringify(s.cubes) !== JSON.stringify(createFreshGameState(1_000_000).cubes);
  check('S1b setup: wheat farm placed', placed);
  s = { ...s, warehouse: { ...s.warehouse, water: 3 } };
  const before = new Set(s.toasts.map((t) => t.id));
  s = dayWrap(s);
  const fresh = s.toasts.filter((t) => !before.has(t.id));
  check(
    'S1b water-shortage warning fires below ~2 days of supply',
    fresh.some((t) => t.message.includes('الماء')),
    `fresh=${JSON.stringify(fresh.map((t) => t.message))}`
  );
}

// S1c: a well makes net consumption ≤ 0 → no warning even at water 3.
{
  let s = createFreshGameState(1_000_000);
  s = placeFirst(s, 'wheat_farm');
  s = placeFirst(s, 'well');
  s = { ...s, warehouse: { ...s.warehouse, water: 3 } };
  const before = new Set(s.toasts.map((t) => t.id));
  s = dayWrap(s);
  const fresh = s.toasts.filter((t) => !before.has(t.id));
  check(
    'S1c no water warning when a well covers consumption',
    !fresh.some((t) => t.message.includes('الماء')),
    `fresh=${JSON.stringify(fresh.map((t) => t.message))}`
  );
}

// S1d: abundant stored water → no warning (proves computed, not scripted).
{
  let s = createFreshGameState(1_000_000);
  s = placeFirst(s, 'wheat_farm');
  s = { ...s, warehouse: { ...s.warehouse, water: 100_000 } };
  const before = new Set(s.toasts.map((t) => t.id));
  s = dayWrap(s);
  const fresh = s.toasts.filter((t) => !before.has(t.id));
  check(
    'S1d no water warning with abundant stored water',
    !fresh.some((t) => t.message.includes('الماء')),
    `fresh=${JSON.stringify(fresh.map((t) => t.message))}`
  );
}

// S1e: advisor names the well when water is critical and no food source
// exists yet (the founding-lessons branch that used to show food only).
{
  let s = createFreshGameState(1_000_000);
  s = { ...s, warehouse: { ...s.warehouse, water: 3 } };
  const lines = advisorBriefing(s).lines.map((l) => l.textAr);
  check(
    'S1e advisor raises the well while water is critical',
    lines.some((t) => t.includes('بئر')),
    `lines=${JSON.stringify(lines)}`
  );
}

// ───────────────────────────── S2 — objective chain lies ───────────────────

// S2: following the founding guidance (farm first) must complete build_farm;
// the sea objective must also complete whenever the sea is actually built.
{
  let s = createFreshGameState(1_000_000);
  // Farm law (2026-12-07): a corner farm (cube 117, placeFirst's
  // pick) leaves no lawful sea plot inside the genesis block —
  // every sea would seal a door. Cube 129 is a lawful farm+sea
  // combination; the objective logic under test is unchanged.
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: 129, themeId: 'wheat_farm' });
  check(
    'S2 farm-first completes build_farm (guidance offers farm OR sea)',
    objectiveDone(s, 'build_farm'),
    `objectives=${JSON.stringify(s.objectives)}`
  );
  check(
    'S2 hold_30_food keeps its listed order (after BOTH builds)',
    !objectiveDone(s, 'hold_30_food'),
    `objectives=${JSON.stringify(s.objectives)}`
  );
  // The objective's real target is LEVEL_1_FOOD_TARGET = 150 food
  // (genesis stocks 100) — stock the warehouse to the target, then
  // build the sea: with both builds standing AND the food held, the
  // objective must complete.
  s = { ...s, warehouse: { ...s.warehouse, crops: 150 } };
  s = placeFirst(s, 'sea');
  check(
    'S2 sea built second still completes build_sea',
    objectiveDone(s, 'build_sea'),
    `objectives=${JSON.stringify(s.objectives)}`
  );
  check(
    'S2 hold_30_food completes once both builds stand and food is held',
    objectiveDone(s, 'hold_30_food'),
    `objectives=${JSON.stringify(s.objectives)}`
  );
}

// ───────────────────────────── S3 — emigrants vanish ───────────────────────

// S3 unit: reconcileCitizens must report WHO departed.
{
  const g = createFreshGameState(1_000_000);
  let seed = 42;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const res: any = reconcileCitizens({
    citizens: g.citizens,
    nextCitizenId: g.nextCitizenId,
    population: 7,
    totalMonths: g.totalMonths,
    citizenWealth: g.citizenWealth,
    policeRecords: g.policeRecords,
    rng,
    currentDay: g.day,
  } as any);
  const keptIds = new Set(res.citizens.map((c: any) => c.id));
  const removedIds = g.citizens
    .map((c) => c.id)
    .filter((id) => !keptIds.has(id));
  const departedIds = (res.departedCitizens ?? []).map((c: any) => c.id);
  check(
    'S3 reconcile returns the departed citizens by identity',
    removedIds.length > 0 &&
      departedIds.length === removedIds.length &&
      removedIds.every((id) => departedIds.includes(id)),
    `removed=${JSON.stringify(removedIds)} departed=${JSON.stringify(departedIds)}`
  );
}

// S3 integration: a starvation month — every vanished citizen is accounted
// for in eternalRecord (died) XOR departureRecord (emigrated), never both,
// never neither; the departure record is non-empty.
{
  let s = createFreshGameState(1_000_000);
  const initialIds = s.citizens.map((c) => c.id);
  s = {
    ...s,
    warehouse: { ...s.warehouse, crops: 0, water: 0, fish: 0, lamb: 0, beef: 0, bread: 0, wheat: 0, fruit: 0, flour: 0 },
  };
  for (let i = 0; i < 35; i++) s = dayWrap(s);
  const present = new Set(s.citizens.map((c) => c.id));
  const deadIds = new Set((s.eternalRecord ?? []).map((r) => r.citizenId));
  const depRec: any[] = (s as any).departureRecord ?? [];
  const depIds = new Set(depRec.map((r) => r.citizenId));
  const unaccounted = initialIds.filter(
    (id) => !present.has(id) && !deadIds.has(id) && !depIds.has(id)
  );
  const doubleCounted = [...depIds].filter((id) => deadIds.has(id));
  check(
    'S3 every vanished citizen is recorded (death XOR departure)',
    unaccounted.length === 0,
    `unaccounted=${JSON.stringify(unaccounted)} present=${present.size} dead=${deadIds.size} dep=${depIds.size}`
  );
  check(
    'S3 departure record is written during a starvation month',
    depRec.length > 0,
    `depRec=${depRec.length} emigratedCount pop=${s.population}`
  );
  check(
    'S3 no citizen is recorded as both dead and departed',
    doubleCounted.length === 0,
    `both=${JSON.stringify(doubleCounted)}`
  );
  check(
    'S3 departure records carry name + why-band',
    depRec.every(
      (r) => typeof r.name === 'string' && r.name.length > 0 && !!r.reason
    ),
    `sample=${JSON.stringify(depRec[0])}`
  );
}

// S3b: the away report names who emigrated during an offline window, at the
// same standard as deaths (which are named DeceasedRecord[]).
{
  let s = createFreshGameState(1_000_000);
  s = {
    ...s,
    warehouse: { ...s.warehouse, crops: 0, water: 0, fish: 0, lamb: 0, beef: 0, bread: 0, wheat: 0, fruit: 0, flour: 0 },
  };
  const now = Date.now();
  const saved = serializeGameState(s, now);
  const { restored, awayReport } = simulateOfflineProgress(
    saved,
    now + 40 * 24 * 3600 * 1000
  );
  const named: any[] = (awayReport as any)?.emigrated ?? [];
  check(
    'S3b away report names the emigrants (not just a count)',
    !!awayReport && named.length > 0,
    `awayReport=${JSON.stringify(
      awayReport && {
        causes: (awayReport as any).populationCauses,
        emigratedNamed: named.length,
      }
    )}`
  );
  check(
    'S3b away-report emigrants carry name + why-band',
    named.every(
      (r) => typeof r.name === 'string' && r.name.length > 0 && !!r.reason
    ),
    `sample=${JSON.stringify(named[0])}`
  );
  const depNames = new Set(
    (((restored as any).departureRecord ?? []) as any[]).map((r) => r.name)
  );
  check(
    'S3b away-report names match the state departure record',
    named.every((r) => depNames.has(r.name)),
    `named=${JSON.stringify(named.map((r) => r.name))} inRecord=${JSON.stringify([...depNames])}`
  );
}

// ───────────────────────────── S7 — refusal feedback ───────────────────────

// S7a: a level-locked building refusal names the level lock.
{
  const g = createFreshGameState(1_000_000);
  const cube = g.cubes.find((c) => c.owner === 'player')!;
  const s = gameReducer(g, {
    type: 'PLACE_THEME',
    cubeId: cube.id,
    themeId: 'shop', // unlockLevel 2, kingdom is level 1
  });
  check(
    'S7a level-locked refusal names the required level',
    newestToast(s).includes('المستوى') &&
      newestToast(s) !== STRINGS.toasts.invalidPlacement,
    `toast=${JSON.stringify(newestToast(s))}`
  );
}

// S7b (regression guard): wrong terrain keeps its own true message.
// Mines are level-2 themes, so the guard runs at level 2 with the wood
// the material gate requires — isolating the terrain refusal itself.
{
  const g0 = createFreshGameState(1_000_000);
  const g: GameState = {
    ...g0,
    level: 2,
    warehouse: { ...g0.warehouse, wood: 10 },
  };
  const cube = g.cubes.find((c) => c.owner === 'player' && !c.isRocky)!;
  const s = gameReducer(g, {
    type: 'PLACE_THEME',
    cubeId: cube.id,
    themeId: 'iron_mine',
  });
  check(
    'S7b rocky-terrain refusal keeps the rocky message',
    newestToast(s) === STRINGS.toasts.rockyRequired,
    `toast=${JSON.stringify(newestToast(s))}`
  );
}

// S7c: an occupied site refusal says the site is occupied.
// Farm-spacing fix round 2: the first owned cube (117) is a
// genesis pair-trap plot for a first house, so the occupied
// case uses cube 141, where the houses lawfully stand.
{
  let s = createFreshGameState(1_000_000);
  const cube = s.cubes.find((c) => c.id === 141)!;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  const before = s.toasts.length;
  s = gameReducer(s, {
    type: 'PLACE_THEME',
    cubeId: cube.id,
    themeId: 'wheat_farm',
  });
  check(
    'S7c occupied-site refusal names the occupation',
    s.toasts.length > 0 &&
      newestToast(s).includes('مشغول') &&
      newestToast(s) !== STRINGS.toasts.invalidPlacement,
    `toast=${JSON.stringify(newestToast(s))} before=${before}`
  );
}

// S7d: repeated identical refusals keep surfacing (fresh toast each time)
// and never evict unrelated toasts.
{
  let s = createFreshGameState(1_000_000);
  const founding = toastTexts(s)[0];
  const cube = s.cubes.find((c) => c.owner === 'player')!;
  let lastRefusalId = '';
  for (let i = 0; i < 3; i++) {
    s = gameReducer(s, {
      type: 'PLACE_THEME',
      cubeId: cube.id,
      themeId: 'shop',
    });
    const refusal = s.toasts[s.toasts.length - 1];
    check(
      `S7d refusal #${i + 1} surfaces as the newest toast with a fresh id`,
      refusal.message.includes('المستوى') && refusal.id !== lastRefusalId,
      `toast=${JSON.stringify(refusal)}`
    );
    lastRefusalId = refusal.id;
  }
  const refusalCount = s.toasts.filter((t) =>
    t.message.includes('المستوى')
  ).length;
  check(
    'S7d identical refusals do not stack duplicates',
    refusalCount === 1,
    `toasts=${JSON.stringify(toastTexts(s))}`
  );
  check(
    'S7d unrelated toasts are never evicted by repeated refusals',
    toastTexts(s).includes(founding),
    `toasts=${JSON.stringify(toastTexts(s))}`
  );
}

// ───────────────────── S8 — "10 days of food" never re-issued ───────────────

// S8: genesis records the printed baseline; when population growth halves
// the real days-of-food, the guidance is re-issued with the new figure and
// the baseline moves (no repeat spam on the next unchanged day).
{
  const g: any = createFreshGameState(1_000_000);
  check(
    'S8 genesis records the founding food-guide baseline',
    g.lastFoodGuideDays === 10 && g.lastFoodGuidePopulation === 10,
    `days=${g.lastFoodGuideDays} pop=${g.lastFoodGuidePopulation}`
  );

  let s: GameState = {
    ...g,
    population: 22,
    warehouse: { ...g.warehouse, crops: 47, fish: 0, lamb: 0, beef: 0, bread: 0, wheat: 0, fruit: 0, flour: 0 },
  };
  // The rollover eats first (22 mouths consume 22 of the 47), so the
  // honest post-meal figure is floor(25 / 22) = 1 day — the guidance
  // must print THAT figure, not the pre-meal 2.
  const expected = (STRINGS.toasts as any).foodGuideUpdate?.(1);
  const beforeIds = new Set(s.toasts.map((t) => t.id));
  s = dayWrap(s);
  const fresh = s.toasts.filter((t) => !beforeIds.has(t.id));
  check(
    'S8 guidance re-issued with the new figure when days halve',
    !!expected && fresh.some((t) => t.message === expected),
    `fresh=${JSON.stringify(fresh.map((t) => t.message))} expected=${JSON.stringify(expected)}`
  );
  check(
    'S8 baseline tracker moves to the new figure',
    (s as any).lastFoodGuideDays === 1,
    `days=${(s as any).lastFoodGuideDays} pop=${(s as any).lastFoodGuidePopulation}`
  );
  const beforeIds2 = new Set(s.toasts.map((t) => t.id));
  s = dayWrap(s);
  const fresh2 = s.toasts.filter((t) => !beforeIds2.has(t.id));
  check(
    'S8 no repeat guidance on the next unchanged day',
    !fresh2.some((t) => t.message === expected),
    `fresh2=${JSON.stringify(fresh2.map((t) => t.message))}`
  );
}

console.log(`\n${pass} passed, ${fail} failed`);
if (failures.length > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
