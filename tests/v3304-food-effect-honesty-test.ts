// V3.304 — food effect honesty: variety counts reachable types (cap 4,
// +5 beyond the first), satiety is against his own daily need, and the
// work effect comes from the recorded 7-day mean with its real limits.
// No numbers or logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState, Warehouse } from '../src/game/types';
import { citizenFoodEffectView } from '../src/game/needs';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.304 (${GAME_VERSION})`);

const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, householdId: 1, birthMonth: -30, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
const state = (c: Citizen, warehouse: Partial<Warehouse> = {}, cubes: Cube[] = []) =>
  ({ warehouse, population: 1, citizens: [c], totalMonths: 0, cubes } as Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'totalMonths' | 'cubes'>);

// Locked warehouse: stock with no operating source reaches nobody.
const locked = citizenFoodEffectView(citizen(), state(citizen(), { fish: 50, crops: 50 } as Partial<Warehouse>));
ok(locked.varietyCount === 0 && locked.varietyBonus === 0, 'locked warehouse gives no variety');
ok(locked.linesAr.join(' ').includes('مفيش أكل واصل'), 'no-food line is plain');
ok(locked.needPerDay === 1, 'adult need is 1/day');

// Household pantry variety: 3 types => +10, capped honestly.
const pantryCitizen = citizen({ foodPantry: { fish: 2, crops: 2, wheat: 2 } as Citizen['foodPantry'] });
const pantry = citizenFoodEffectView(pantryCitizen, state(pantryCitizen));
ok(pantry.varietyCount === 3 && pantry.varietyBonus === 10, 'three pantry types give +10');
ok(pantry.linesAr.join(' ').includes('مش من وجبة اختارها'), 'variety limit declared');

const oneType = citizen({ foodPantry: { fish: 5 } as Citizen['foodPantry'] });
const one = citizenFoodEffectView(oneType, state(oneType));
ok(one.varietyCount === 1 && one.varietyBonus === 0, 'one type adds nothing');

// Heavy job raises need x1.3; child need 0.6.
const heavy = citizenFoodEffectView(citizen({ jobThemeId: 'quarry' }), state(citizen({ jobThemeId: 'quarry' })));
ok(heavy.needPerDay === 1.3 && heavy.linesAr.join(' ').includes('شغل تقيل'), 'heavy job need 1.3 named');
const child = citizenFoodEffectView(citizen({ birthMonth: -10 }), state(citizen({ birthMonth: -10 })));
ok(child.needPerDay === 0.6, 'child need 0.6');

// Work effect from 7-day mean: hunger drag, comfort neutral, thriving +5% max.
const hungry = citizen({ needHistory7: [0, 0, 0, 0, 0, 0, 0] });
const hungryView = citizenFoodEffectView(hungry, state(hungry));
ok(hungryView.workFactor === 0.7 && hungryView.linesAr.join(' ').includes('70%'), 'full hunger pace 70%');
const fed = citizen({ needHistory7: [80, 80, 80] });
const fedView = citizenFoodEffectView(fed, state(fed));
ok(fedView.workFactor === 1 && fedView.linesAr.join(' ').includes('مش مكافأة'), 'comfort adds nothing');
const thriving = citizen({ needHistory7: [100, 100, 100] });
const thrivingView = citizenFoodEffectView(thriving, state(thriving));
ok(thrivingView.workFactor === 1.05 && thrivingView.linesAr.join(' ').includes('+5%'), 'thriving capped +5%');
const noHistory = citizenFoodEffectView(citizen(), state(citizen()));
ok(noHistory.workFactor === 1 && noHistory.linesAr.join(' ').includes('لسه مفيش سجل'), 'no history, no invented effect');

// Card reads the one view.
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
ok(card.includes('citizenFoodNeedVarietyEffectView') && card.includes('foodEffectView.titleAr'), 'citizen card shows food need/variety/effect view');

console.log(`v3304 food-effect honesty: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
