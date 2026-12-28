// V3.536 — food-guide days (founding toast re-issue) counted the
// central warehouse only: families eat their bought pantry first, so
// warehouse 0 + pantry 300 for 10 people read 0 days and re-warned
// "food halved" while real stock lasted 30 days. Same class as the
// advisor food-days fix V3.533, one shared pantry total now.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as people from '../src/game/people';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.536', Number(GAME_VERSION.replace('V3.', '')) >= 536, GAME_VERSION);
const fn = (people as any).getPantryFoodTotal;
ok('getPantryFoodTotal exported', typeof fn === 'function');
if (typeof fn === 'function') {
  ok('pantry summed', fn([{ foodPantry: { bread: 100, crops: 50 } }, { foodPantry: { fish: 150 } }]) === 300);
  ok('forged values rejected', fn([{ foodPantry: { bread: -5, crops: NaN, fish: Infinity } }, {}]) === 0);
  ok('empty', fn([]) === 0);
}
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('rollover guide counts pantry', /foodDaysNow[\s\S]{0,200}getPantryFoodTotal\(nextCitizens\)/.test(gs));
ok('hydrate baseline counts pantry', /hydratedFoodGuideDays[\s\S]{0,400}getPantryFoodTotal\(/.test(gs));
console.log(fails ? `${fails} FAIL` : 'v3536 ok');
process.exit(fails ? 1 : 0);
