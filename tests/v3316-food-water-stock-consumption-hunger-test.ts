// V3.317 — food/water stock, consumption and hunger honesty: the
// one kingdom view declares that units actually deducted each day
// are flat (1 food per person, pantry first per household, then
// the warehouse through an operating source; floor(pop/2) water
// only through a standing well), while the detailed per-citizen
// need (0.6 child / 1 adult / 0.8 elder, x1.3 heavy job) only
// scores food satisfaction. Thirst is kingdom-level with no
// per-citizen record. No numbers or consumption logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  FOOD_PER_PERSON_PER_DAY,
  HUNGER_SATISFACTION_CAP,
  PEOPLE_PER_WATER_PER_DAY,
} from '../src/game/constants';
import {
  HUNGER_AVG_SCORE_THRESHOLD,
  citizenDailyFoodNeed,
  foodWaterStockView,
} from '../src/game/needs';
import { getTotalFood, processDayRolloverPeople } from '../src/game/people';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.317 (${GAME_VERSION})`);
ok(FOOD_PER_PERSON_PER_DAY === 1 && PEOPLE_PER_WATER_PER_DAY === 2
  && HUNGER_SATISFACTION_CAP === 30 && HUNGER_AVG_SCORE_THRESHOLD === 25,
  'consumption and hunger numbers unchanged');

const fresh = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const TM = fresh.totalMonths;

// Founding kingdom: 100 crops, 50 water, operating source and
// well, flat daily draw 10 food / 5 water, no hunger.
{
  const view = foodWaterStockView(fresh);
  const text = view.linesAr.join(' ');
  ok(view.warehouseFood === 100 && view.foodTypes === 1
    && view.pantryTotal === 0 && view.operatingSource
    && view.dailyFoodUnits === 10 && view.warehouseFoodDays === 10,
    'founding food stock, source and flat draw are real');
  ok(view.avgFoodScore === 100 && !view.hungerActive
    && view.waterStock === 50 && view.waterSource
    && view.dailyWaterUnits === 5 && view.waterScore === 100,
    'founding water, drinking draw and hunger state are real');
  ok(text.includes('رقم ثابت للكل')
    && text.includes('بيحسب درجة الغذاء والرضا')
    && text.includes('مش الوحدات اللي بتتخصم')
    && text.includes('مفيش سجل عطش لكل مواطن لوحده')
    && text.includes('مخزون البيت لأسرته بس'),
    'flat deduction vs detailed need and kingdom thirst declared');
}

// The detailed need differs by person, yet the day rollover
// deducts exactly population units of food and floor(pop/2) water.
{
  ok(citizenDailyFoodNeed({ birthMonth: TM - 10, jobThemeId: null }, TM) === 0.6
    && citizenDailyFoodNeed({ birthMonth: TM - 30, jobThemeId: null }, TM) === 1
    && citizenDailyFoodNeed({ birthMonth: TM - 65, jobThemeId: null }, TM) === 0.8
    && citizenDailyFoodNeed({ birthMonth: TM - 30, jobThemeId: 'quarry' }, TM) === 1.3,
    'detailed need is 0.6/1/0.8 and x1.3 heavy');
  const wh = { ...fresh.warehouse, bread: 100, crops: 0, water: 50 };
  const r = processDayRolloverPeople(
    fresh.cubes, wh, fresh.population, fresh.reputation, 1, 0,
    fresh.citizens, TM
  );
  ok(getTotalFood(r.warehouse) === 90 && r.warehouse.water === 45
    && !r.hungerFlag,
    'rollover deducts flat 10 food and 5 water');
}

// No well: stored water reaches nobody, score 0, no drinking draw.
{
  const noWell = fresh.cubes.map((c) => c.themeId === 'well'
    ? { ...c, themeId: null }
    : c.secondThemeId === 'well' ? { ...c, secondThemeId: null } : c);
  const view = foodWaterStockView({ ...fresh, cubes: noWell });
  const r = processDayRolloverPeople(
    noWell, fresh.warehouse, fresh.population, fresh.reputation, 1, 0,
    fresh.citizens, TM
  );
  ok(!view.waterSource && view.dailyWaterUnits === 0
    && view.waterScore === 0
    && view.linesAr.join(' ').includes('مفيش بئر صالح'),
    'no well means unreachable water declared');
  ok(r.warehouse.water === 50 && r.needs.water === 0,
    'no well means no drinking deduction and zero water score');
}

// No operating food source and no pantry: warehouse food is
// locked, hunger is active, and the days figure is declared
// unreachable rather than promised.
{
  const view = foodWaterStockView({ ...fresh, cubes: [] });
  const text = view.linesAr.join(' ');
  ok(!view.operatingSource && view.hungerActive
    && view.avgFoodScore === 0 && view.warehouseFood === 100,
    'locked storehouse scores zero and hunger is active');
  ok(text.includes('أكل المخزن مقفل')
    && text.includes('مش واصل للناس طول ما مفيش')
    && text.includes('الجوع شغال دلوقتي'),
    'locked stock and active hunger declared');
}

// Pantry belongs to its household: counted separately, never
// spread over the kingdom.
{
  const citizens = fresh.citizens.map((c, i) => i === 0
    ? { ...c, foodPantry: { bread: 7 } } : c);
  const view = foodWaterStockView({ ...fresh, citizens });
  ok(view.pantryTotal === 7 && view.warehouseFood === 100
    && view.warehouseFoodDays === 10,
    'pantry counted apart from warehouse days');
}

// The satisfaction panel reads the one view under its own title.
{
  const panel = readFileSync(
    new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8'
  );
  ok(panel.includes('foodWaterStockView(state)')
    && panel.includes('الأكل والمية — مخزون وجوع'),
    'satisfaction panel shows the food/water card from the view');
}

console.log(`v3316 food/water: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
