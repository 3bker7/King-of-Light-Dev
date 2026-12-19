// V3.912 — two ChatGPT claims verified by execution and pinned, no
// code change (both already declared honestly on the face):
// (1) Detailed food need (child 0.6 / adult 1 / elder 0.8, heavy
//     job x1.3) scores satisfaction only; the units actually
//     deducted are a flat 1 per person per day. The citizen card,
//     satisfaction panel and food/water view all declare this.
// (2) The world-influence bourse counter is the receipt-book
//     sequence, so chain/shop simulation deals raise it too, not
//     only the player's manual buy/sell — declared in the stars
//     panel wording.
import { createFreshGameState } from '../src/game/gameState';
import {
  citizenDailyFoodNeed,
  citizenFoodNeedVarietyEffectView,
  foodWaterStockView,
  pantryTotals,
} from '../src/game/needs';
import { getTotalFood, processDayRolloverPeople } from '../src/game/people';
import { starsTrustInfluenceView } from '../src/game/hudDetails';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(Number(GAME_VERSION.split('.')[1]) >= 912, `version at least V3.912 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 18, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const shopCube = cubes.find((c) => c.owner === 'player')!;
shopCube.themeId = 'shop';
const quarryCube = cubes.find((c) => c.owner === 'player' && c.id !== shopCube.id)!;
quarryCube.themeId = 'quarry';

const mk = (patch: Partial<Citizen>): Citizen => ({
  ...base.citizens[0],
  birthMonth: MONTH - 30,
  jobCubeId: null, jobSlot: 0, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);

// Child (0.6), elder (0.8), heavy worker (1.3), shop worker (1).
const citizens = [
  mk({ id: 1, householdId: 1, birthMonth: MONTH - 10 }),
  mk({ id: 2, householdId: 2, birthMonth: MONTH - 65 }),
  mk({ id: 3, householdId: 3, jobCubeId: quarryCube.id, jobSlot: 0, jobThemeId: 'quarry' }),
  mk({ id: 4, householdId: 4, jobCubeId: shopCube.id, jobSlot: 0, jobThemeId: 'shop' }),
];
const warehouse = {
  ...base.warehouse,
  fish: 100, crops: 0, wheat: 0, fruit: 0, dates: 0, honey: 0,
  lamb: 0, beef: 0, bread: 0, water: 0,
} as Warehouse;
const state = {
  ...base, cubes, citizens, warehouse,
  population: citizens.length, totalMonths: MONTH,
} as GameState;

// Detailed needs really differ per citizen.
const workingIds = new Set([3, 4]);
ok(citizenDailyFoodNeed(citizens[0], MONTH, workingIds) === 0.6, 'child need 0.6');
ok(citizenDailyFoodNeed(citizens[1], MONTH, workingIds) === 0.8, 'elder need 0.8');
ok(citizenDailyFoodNeed(citizens[2], MONTH, workingIds) === 1.3, 'heavy need 1.3');
ok(citizenDailyFoodNeed(citizens[3], MONTH, workingIds) === 1, 'adult need 1');

// Execution: one day deducts exactly population units (flat 1 each),
// not the detailed-need total (0.6+0.8+1.3+1 = 3.7).
const pantryBefore = pantryTotals(citizens).total;
const day = processDayRolloverPeople(
  cubes, warehouse, citizens.length, 50, 1, 0, citizens, MONTH,
);
const drawn = (getTotalFood(warehouse) - getTotalFood(day.warehouse))
  + (pantryBefore - pantryTotals(day.citizens).total);
ok(drawn === citizens.length,
  'day draw is flat 1 per person', `drawn=${drawn}`);

// Face declares it: citizen view, kingdom view, food/water view.
const view = citizenFoodNeedVarietyEffectView(state, 1);
ok(view.actualDailyUnits === citizens.length, 'view actual units = population');
ok(Math.abs(view.detailedNeedTotal - 3.7) < 0.001,
  'view detailed total differs', `${view.detailedNeedTotal}`);
const viewText = view.linesAr.join(' ');
ok(viewText.includes('الحاجة بتحسب الدرجة والرضا بس'),
  'kingdom view declares need scores only');
ok(viewText.includes('وحدة ثابتة عن كل شخص'),
  'kingdom view declares flat unit');
const childText = viewText;
ok(childText.includes('الخصم الفعلي ثابت وحدة واحدة'),
  'citizen card declares flat deduction');
const fwText = foodWaterStockView(state).linesAr.join(' ');
ok(fwText.includes('رقم ثابت للكل'), 'food/water view declares flat draw');
ok(fwText.includes('مش الوحدات اللي بتتخصم'),
  'food/water view declares need is not the draw');

// Stars counter: read from the receipt-book sequence, and the panel
// declares simulation deals are included, not manual trades only.
const starred = {
  ...state,
  bourseReceipts: { seq: 37, headHash: 'x', lastByResource: {}, volumeToday: {} },
} as unknown as GameState;
const stars = starsTrustInfluenceView(starred);
ok(stars.tradeDeals === 37, 'trade counter = receipt sequence');
const starsText = stars.linesAr.join(' ');
ok(starsText.includes('عدّاد إيصالات البورصة'),
  'stars panel names the receipt counter');
ok(starsText.includes('صفقات سلاسل الإنتاج والمحلات في المحاكاة بتتسجل فيه كمان'),
  'stars panel declares simulation deals included');
ok(starsText.includes('مش صفقات شرائك وبيعك اليدوية بس'),
  'stars panel declares not manual trades only');
ok(starsText.includes('ممكن يزيد من غير ما تضغط شراء أو بيع'),
  'stars panel declares it can rise without pressing buy/sell');

console.log(`v3912: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
