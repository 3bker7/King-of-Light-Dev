// V3.678: the satisfaction «الشغل» score and its reason counted
// every registered seat, including a seat in a degraded stopped
// workplace — «X من Y بالغ بيشتغلوا» claimed a stopped holder
// (no work, no wage) as working, and the migration basics score
// read the same inflated rate. Working seats only, V3.611 law.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  satisfactionMigrationView,
  satisfactionReasons,
} from '../src/game/hudDetails';
import { workingCitizenIds } from '../src/game/workerCounts';
import { adultsCountAr, citizensCountAr, workingVerbAr } from '../src/game/countNounAr';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.678', parseFloat(GAME_VERSION.slice(1)) >= 3.678, GAME_VERSION);

const base = createFreshGameState(21);
// Same fixture as v3677: farm x2 + wheat_farm x2 working, mill
// holder registered in a degraded stopped workplace, shop vacant.
const cubes = base.cubes.map((c) => ({
  ...c, secondThemeId: undefined,
  ...(c.themeId === 'palace' ? { themeId: undefined } : {}),
  ...(c.themeId === 'mill' ? { degraded: true } : {}),
}));
const seated = base.citizens.map((c) => {
  const job = { 1: [117, 'farm'], 2: [117, 'farm'], 5: [140, 'wheat_farm'],
    6: [140, 'wheat_farm'], 7: [128, 'mill'] }[c.id];
  return job
    ? { ...c, jobCubeId: job[0] as number, jobSlot: 0 as const, jobThemeId: job[1] as never, employerId: null }
    : { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null };
});
const state = { ...base, cubes: cubes as never, citizens: seated } as never;

const age = (c: (typeof seated)[number]) =>
  Math.trunc(base.totalMonths) - Math.trunc(c.birthMonth);
const workingAge = seated.filter((c) => age(c) >= 18 && age(c) < 65);
const workingIds = workingCitizenIds(cubes as never, seated, base.totalMonths);
const workingAdults = workingAge.filter((c) => workingIds.has(c.id)).length;
ok('fixture has working adults', workingAdults > 0, String(workingAdults));
ok('stopped holder is working-age', age(seated.find((c) => c.id === 7)!) >= 18 &&
  age(seated.find((c) => c.id === 7)!) < 65, String(age(seated.find((c) => c.id === 7)!)));

const reason = satisfactionReasons(state).find((r) => r.id === 'employment');
ok('employment reason exists', !!reason);
ok('reason counts working adults only',
  reason?.reasonAr === `${citizensCountAr(workingAdults)} من ${adultsCountAr(workingAge.length)} ${workingVerbAr(workingAdults)}.`,
  reason?.reasonAr);
const expectedScore = Math.round((workingAdults / workingAge.length) * 100);
ok('employment score is working share', reason?.score === expectedScore,
  `${reason?.score} vs ${expectedScore}`);

// Migration basics: weakest-basic may be another basic, so read the
// الشغل basic through the view only when it is the weakest; instead
// assert the view never claims a weakest الشغل above working share
// by checking with other needs maxed.
const maxed = {
  ...state,
  needs: { ...base.needs, food: 100, water: 100, housing: 100 },
} as never;
const view = satisfactionMigrationView(maxed);
ok('migration weakest basic is الشغل at working share',
  view.weakestBasicAr === 'الشغل' && view.weakestBasicScore === expectedScore,
  `${view.weakestBasicAr} ${view.weakestBasicScore} vs ${expectedScore}`);

// Control: mill standing again — its holder really works and counts.
const standingCubes = cubes.map((c) =>
  c.themeId === 'mill' ? { ...c, degraded: false } : c);
const standingState = { ...base, cubes: standingCubes as never, citizens: seated } as never;
const standingReason = satisfactionReasons(standingState)
  .find((r) => r.id === 'employment');
ok('standing mill holder counts as working',
  standingReason?.reasonAr ===
    `${citizensCountAr(workingAdults + 1)} من ${adultsCountAr(workingAge.length)} ${workingVerbAr(workingAdults + 1)}.`,
  standingReason?.reasonAr);

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3678 satisfaction employment working seat: all ok');
