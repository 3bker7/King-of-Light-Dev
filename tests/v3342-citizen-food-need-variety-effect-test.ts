// V3.342 — citizen food need/variety/effect honesty: one live view
// over aggregateDailyFood, read by the citizen card and the
// satisfaction panel. Declared: detailed need scores satisfaction
// while actual deduction is a flat 1/person/day; variety is the
// reachable type union capped at 4 with a nominal bonus inside a
// 100-capped score; health under 30 drags 10; the work effect
// reads the days actually recorded, is neutral at 60–89, drags
// below 60 to 70% and adds at most +5% from 90, averaged into a
// crew pace and meaningless with no job. Defects fixed: the old
// card claimed a 7-day record from a single day, promised the
// variety bonus even at the score ceiling, bent the "work pace"
// of citizens with no job, and hid the flat actual deduction.
// No numbers or logic changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  citizenFoodNeedVarietyEffectView,
  pantryTotals,
} from '../src/game/needs';
import { getTotalFood, processDayRolloverPeople } from '../src/game/people';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.342 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const shopCube = cubes.find((c) => c.owner === 'player')!;
shopCube.themeId = 'shop';

const mk = (patch: Partial<Citizen>): Citizen => ({
  ...base.citizens[0],
  birthMonth: MONTH - 30,
  jobCubeId: null, jobSlot: 0, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);

const citizens = [
  // Heavy worker, household 1 pantry, 2 recorded hunger days, sick.
  mk({
    id: 1, householdId: 1, jobCubeId: 999, jobThemeId: 'quarry',
    foodPantry: { fish: 2, crops: 2 } as Citizen['foodPantry'],
    needHistory7: [0, 0],
    attrs: { physical: 50, professional: 50, social: 50, health: 20, intelligence: 50 },
  }),
  // Shop worker seating the food source, one neutral recorded day.
  mk({
    id: 2, householdId: 1, jobCubeId: shopCube.id, jobSlot: 0,
    jobThemeId: 'shop', needHistory7: [80],
  }),
  // Child with a five-type household pantry and no record.
  mk({
    id: 3, householdId: 2, birthMonth: MONTH - 10,
    foodPantry: { wheat: 1, fruit: 1, dates: 1, honey: 1, lamb: 1 } as Citizen['foodPantry'],
  }),
  // Elder, thriving record, no job.
  mk({
    id: 4, householdId: 3, birthMonth: MONTH - 65,
    needHistory7: [100, 100, 100],
  }),
];
const warehouse = {
  ...base.warehouse,
  fish: 60, crops: 60, wheat: 60, fruit: 60, dates: 60, honey: 60,
  lamb: 0, beef: 0, bread: 0, water: 0,
} as Warehouse;
const state = {
  ...base, cubes, citizens, warehouse,
  population: 4, totalMonths: MONTH, hungerFlag: false,
} as GameState;

// ── Kingdom counts and the citizen in focus ───────────────────────
const view = citizenFoodNeedVarietyEffectView(state, 1);
ok(view.titleAr === 'طعام المواطن — حاجة وتنوع وأثر', 'title names need/variety/effect');
ok(view.operatingSource && view.warehouseFood === 360 && view.warehouseTypes === 6,
  'operating source and warehouse stock read live');
ok(view.pantryTotal === 9 && view.pantryHouseholds === 2,
  'household pantry totals live', `${view.pantryTotal}/${view.pantryHouseholds}`);
ok(view.detailedNeedTotal === 3.7 && view.actualDailyUnits === 4 && view.heavyCount === 1,
  'detailed need 3.7 scores, flat deduction is 4',
  `${view.detailedNeedTotal}/${view.actualDailyUnits}`);
ok(view.varietyFourPlus === 4 && view.varietyZero === 0,
  'every citizen reaches 4+ types through the operating source');
ok(view.historyDrag === 1 && view.historyNeutral === 1
  && view.historyBonus === 1 && view.historyNone === 1,
  'history bands counted from recorded means');
ok(view.score90Plus === 4 && view.avgFoodScore === 100 && !view.hungerActive,
  'all scores at the ceiling, hunger off');
ok(view.citizenNeedPerDay === 1.3 && view.citizenAge === 30,
  'heavy citizen need 1.3');
ok(view.citizenReachablePerCitizen === 92 && view.citizenCoverage === 70.77,
  'reachable = warehouse share 90 + household pantry 2/member',
  `${view.citizenReachablePerCitizen}/${view.citizenCoverage}`);
ok(view.citizenVarietyRaw === 6 && view.citizenVarietyCount === 4
  && view.citizenVarietyBonus === 15,
  'six reachable types counted as four, nominal bonus +15');
ok(view.citizenFoodScore === 100 && view.citizenHealthDrag === -10,
  'score capped at 100 despite health drag');
const text = view.linesAr.join(' ');
ok(text.includes('الخصم الفعلي ثابت وحدة واحدة')
  && text.includes('ممكن تضيف أقل أو ما تضيفش')
  && text.includes('سجل أكله 2 يومين من آخر 7 أيام')
  && text.includes('بيتلخبط في متوسط طاقم شغله'),
  'flat deduction, capped bonus, real record days and crew averaging declared');
ok(!text.includes('آخر 7 أيام (متوسط'), 'old always-7-days claim gone');

// Elder with a bonus record but no job: no pace to bend.
const elder = citizenFoodNeedVarietyEffectView(state, 4);
ok(elder.citizenNeedPerDay === 0.8 && elder.citizenWorkFactor === 1.05
  && elder.citizenHasJob === false
  && elder.linesAr.join(' ').includes('مالوش شغل حاليًا'),
  'elder bonus factor declared jobless, not a bent pace');

// ── Locked warehouse: only household pantry reaches anyone ────────
const lockedCubes = cubes.map((c) => ({ ...c, themeId: null, secondThemeId: null }));
const locked = citizenFoodNeedVarietyEffectView(
  { ...state, cubes: lockedCubes } as GameState, 4,
);
ok(!locked.operatingSource && locked.citizenReachablePerCitizen === 0
  && locked.citizenVarietyRaw === 0 && locked.citizenFoodScore === 0,
  'locked warehouse reaches the pantry-less elder not at all');
ok(locked.linesAr.join(' ').includes('مقفل ومش واصل لحد')
  && locked.linesAr.join(' ').includes('تنوعه صفر'),
  'locked store and zero variety declared plainly');
const lockedChild = citizenFoodNeedVarietyEffectView(
  { ...state, cubes: lockedCubes } as GameState, 3,
);
ok(lockedChild.citizenVarietyRaw === 5 && lockedChild.citizenVarietyCount === 4
  && lockedChild.citizenReachablePerCitizen === 5,
  'child eats from his household pantry types only, capped at four');

// ── Real engine: flat deduction, pantry first, locked warehouse ──
const pantryBefore = pantryTotals(citizens).total;
const lockedDay = processDayRolloverPeople(
  lockedCubes, warehouse, 4, 50, 1, 0, citizens, MONTH,
);
ok(getTotalFood(lockedDay.warehouse) === getTotalFood(warehouse),
  'locked warehouse stock untouched by the day draw');
ok(pantryBefore - pantryTotals(lockedDay.citizens).total === 3,
  'three pantry units eaten flat, one per covered person',
  `${pantryBefore} -> ${pantryTotals(lockedDay.citizens).total}`);
const openDay = processDayRolloverPeople(
  cubes, warehouse, 4, 50, 1, 0, citizens, MONTH,
);
ok(getTotalFood(warehouse) - getTotalFood(openDay.warehouse) === 1,
  'operating source covers only the uncovered elder from the warehouse');
ok(pantryBefore - pantryTotals(openDay.citizens).total === 3,
  'pantry still drawn first with the source open');

// ── Both panels read the one view ─────────────────────────────────
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
const hud = readFileSync(new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
ok(card.includes('citizenFoodNeedVarietyEffectView(state, registryCitizen.id)')
  && card.includes('foodEffectView.titleAr'),
  'citizen card reads the view for this citizen');
ok(hud.includes('citizenFoodNeedVarietyEffectView(state)')
  && hud.includes('citizenFood.titleAr'),
  'satisfaction panel reads the same view kingdom-wide');

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = citizenFoodNeedVarietyEffectView(sim, sim.citizens[0]?.id);
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold} avgFood=${simView.avgFoodScore} lines=${simView.linesAr.length}`);
ok(sim.population === sim.citizens.length
  && simView.citizenCount === sim.citizens.length
  && simView.titleAr === 'طعام المواطن — حاجة وتنوع وأثر',
  '60 ticks keep population === citizens and view truthful');

console.log(`v3342 citizen-food need/variety/effect: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
