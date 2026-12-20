// V3.319 — satisfaction, migration and fix honesty: one view
// declares the weighted needs, weakest-basic and hunger caps,
// arrears deduction, daily shrink/growth thresholds and conditions,
// and monthly household defection stages/recovery/exit. Reason
// buttons only route to the fix place. No numbers or logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  GROWTH_SATISFACTION_MIN,
  HUNGER_SATISFACTION_CAP,
  LEVEL_1_POPULATION_FLOOR,
  POPULATION_CHANGE_STEP,
  SHRINK_SATISFACTION_BELOW,
  WEIGHT_ENTERTAINMENT,
  WEIGHT_FOOD,
  WEIGHT_HOUSING,
  WEIGHT_WATER,
} from '../src/game/constants';
import {
  DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH,
  DEFECTION_RECOVER_SCORE,
  DEFECTION_RISK_SCORE,
  DEFECTION_STRONG_RECOVER_SCORE,
  createDefectionBook,
  executeReadyDefectionExits,
  runDefectionMonth,
} from '../src/game/defection';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { processDayRolloverPeople } from '../src/game/people';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.319 (${GAME_VERSION})`);
ok(WEIGHT_FOOD === 0.45 && WEIGHT_WATER === 0.2
  && WEIGHT_HOUSING === 0.2 && WEIGHT_ENTERTAINMENT === 0.15
  && HUNGER_SATISFACTION_CAP === 30
  && GROWTH_SATISFACTION_MIN === 60
  && SHRINK_SATISFACTION_BELOW === 35
  && POPULATION_CHANGE_STEP === 2
  && LEVEL_1_POPULATION_FLOOR === 5,
  'satisfaction and daily migration numbers unchanged');
ok(DEFECTION_RISK_SCORE === 45 && DEFECTION_RECOVER_SCORE === 55
  && DEFECTION_STRONG_RECOVER_SCORE === 70
  && DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH === 2,
  'defection numbers unchanged');

const fresh = createFreshGameState(Date.UTC(2026, 11, 15, 12));

// Founding kingdom: real components, capacity, seats, and no
// monthly defection assessment yet — absence is not satisfaction.
{
  const view = satisfactionMigrationView(fresh);
  const text = view.linesAr.join(' ');
  ok(view.satisfaction === 92 && view.weakestBasicScore === 100
    && !view.hungerActive && view.arrearsPenalty === 0
    && view.houseCapacity === 20 && view.jobSeats === 10
    && view.seatedWorkers === 6 && !view.clinicStanding,
    'founding satisfaction, capacity and seats are real');
  ok(!view.defectionAssessed && view.recordedDepartures === 0
    && text.includes('غياب التحذير مش إثبات إن كل أسرة راضية'),
    'unassessed defection declared, not sold as contentment');
  const flat = text.replace(/\s+/g, ' ');
  ok(flat.includes('أكل 100 من 100 بوزن 45٪')
    && flat.includes('الحياة اليومية ما تعوّضش')
    && flat.includes('خصم المتأخرات')
    && flat.includes('مش بتبني ولا تدفع ولا تشغّل عمال ولا ترجّع اللي مشي'),
    'weights, weakest basic, daily clock and fix limits declared');
}

// Hunger, arrears and recorded defection stages are read from the
// same state the engine judges.
{
  const book = createDefectionBook();
  book.households = {
    1: { stage: 1, score: 40, reasonsAr: ['سبب'], readySinceMonth: null, lastMonth: 1 },
    2: { stage: 4, score: 20, reasonsAr: ['سبب'], readySinceMonth: 0, lastMonth: 1 },
  };
  book.departures = [{
    householdId: 9, month: 0, members: 3,
    reasonsAr: ['سبب'], destinationAr: 'خروج',
  }];
  const view = satisfactionMigrationView({
    ...fresh,
    satisfaction: 20,
    needs: { food: 10, water: 80, housing: 90, entertainment: 100 },
    hungerFlag: true,
    arrears: 100,
    defection: book,
  });
  const text = view.linesAr.join(' ');
  ok(view.weakestBasicAr === 'الأكل' && view.weakestBasicScore === 10
    && view.hungerActive && view.arrearsPenalty === 30,
    'weakest basic, hunger cap and arrears penalty are real');
  ok(view.defectionAssessed
    && view.defectionStageCounts[1] === 1
    && view.defectionStageCounts[4] === 1
    && view.recordedDepartures === 1
    && text.includes('الأسرة جاهزة للانشقاق 1'),
    'recorded defection stages and departures are real');
}

// Daily engine: founding growth needs satisfaction, housing room
// and a vacant seat; collapse shrinks by two, a standing clinic
// halves that loss, and the level-1 floor holds.
{
  const grow = processDayRolloverPeople(
    fresh.cubes, fresh.warehouse, fresh.population, fresh.reputation,
    1, 0, fresh.citizens, fresh.totalMonths
  );
  ok(grow.popEvent === 'grow' && grow.population === 12
    && grow.satisfaction === 92,
    'daily growth adds two when its conditions hold');

  const empty = { ...fresh.warehouse, crops: 0, bread: 0, water: 0 };
  const shrink = processDayRolloverPeople(
    [], empty, 10, 50, 1, 0, fresh.citizens, fresh.totalMonths
  );
  const clinicCube = {
    ...fresh.cubes[0], themeId: 'clinic' as const,
    secondThemeId: null, owner: 'player' as const, degraded: false,
  };
  const clinicShrink = processDayRolloverPeople(
    [clinicCube], empty, 10, 50, 1, 0, fresh.citizens, fresh.totalMonths
  );
  const floor = processDayRolloverPeople(
    [], empty, 6, 50, 1, 0, fresh.citizens, fresh.totalMonths
  );
  ok(shrink.popEvent === 'shrink' && shrink.population === 8
    && shrink.hungerFlag,
    'daily collapse shrinks by two under hunger');
  ok(clinicShrink.population === 9,
    'standing clinic halves daily shrink to one');
  ok(floor.population === LEVEL_1_POPULATION_FLOOR,
    'level-1 daily shrink floor holds at five');
}

// Monthly engine: suffering households rise one stage in a month;
// a household ready from an earlier month and still suffering
// leaves whole, while the absence shield blocks the exit.
{
  const ctx = {
    totalMonths: fresh.totalMonths + 1,
    satisfaction: 0,
    reputation: 0,
    taxPolicy: fresh.taxPolicy,
    arrears: 0,
  };
  const month = runDefectionMonth(undefined, fresh.citizens, ctx, false);
  ok(month.warnedHouseholds === 2
    && Object.values(month.book.households).every((h) => h.stage === 1),
    'monthly defection rises one stage at a time');

  const readyBook = createDefectionBook();
  readyBook.households = {
    1: {
      stage: 4, score: 14, reasonsAr: ['سبب'],
      readySinceMonth: ctx.totalMonths - 1, lastMonth: ctx.totalMonths - 1,
    },
  };
  const exit = executeReadyDefectionExits(
    readyBook, fresh.citizens, ctx, false
  );
  const shielded = executeReadyDefectionExits(
    readyBook, fresh.citizens, ctx, true
  );
  ok(exit.departedHouseholds.length === 1
    && exit.departed.length === 5
    && exit.remaining.length === 5,
    'ready suffering household leaves whole next month');
  ok(shielded.departed.length === 0
    && shielded.remaining.length === fresh.citizens.length,
    'absence shield blocks defection exit');
}

// The satisfaction panel reads the one view under its own title and
// no longer calls the first sorted reason the whole cause.
{
  const panel = readFileSync(
    new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8'
  );
  ok(panel.includes('satisfactionMigrationView(state)')
    && panel.includes('الرضا والهجرة — سبب وطريق')
    && panel.includes('الأسباب مرتبة من الأضعف')
    && !panel.includes('أضعف سبب بيقلل الرضا'),
    'satisfaction panel shows the migration card from the view');
}

console.log(`v3318 satisfaction/migration: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
