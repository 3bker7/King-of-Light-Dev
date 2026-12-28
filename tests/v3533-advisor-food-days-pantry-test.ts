// V3.533 — advisor food-days counted the central warehouse only.
// Families eat their bought pantry first, so warehouse 0 + pantry
// 300 for 10 people read "0 days — build a farm" while the real
// stock feeds them 30 days.
import { GAME_VERSION } from '../src/game/updateGuard';
import { advisorFoodDaysLeft } from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.533', Number(GAME_VERSION.replace('V3.', '')) >= 533, GAME_VERSION);
const pantryCitizens = [
  { foodPantry: { bread: 200, fish: 100 } },
  { foodPantry: {} },
  {},
] as any;
ok('pantry counts', advisorFoodDaysLeft({} as any, 10, pantryCitizens) === 30,
  String(advisorFoodDaysLeft({} as any, 10, pantryCitizens)));
ok('warehouse+pantry', advisorFoodDaysLeft({ bread: 30 } as any, 10, pantryCitizens) === 33);
ok('flour never food', advisorFoodDaysLeft({ flour: 100 } as any, 10, []) === 0);
ok('no citizens arg unchanged', advisorFoodDaysLeft({ bread: 30 } as any, 10) === 3);
ok('forged pantry ignored', advisorFoodDaysLeft({} as any, 10,
  [{ foodPantry: { bread: -50, fish: NaN } }] as any) === 0);
console.log(fails ? `${fails} FAIL` : 'v3533 ok');
process.exit(fails ? 1 : 0);
