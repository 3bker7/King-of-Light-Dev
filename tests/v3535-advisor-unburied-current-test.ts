// V3.535 — advisor unburied count was last month's snapshot
// (lastMonthStats.unburiedGraves): buried dead still alarmed
// "build a cemetery" and newly unburied were invisible until
// month end; a full cemetery also never got expansion advice.
import { GAME_VERSION } from '../src/game/updateGuard';
import * as advisor from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.535', Number(GAME_VERSION.replace('V3.', '')) >= 535, GAME_VERSION);
const fn = (advisor as any).advisorUnburiedCount;
ok('advisorUnburiedCount exported', typeof fn === 'function');
if (typeof fn === 'function') {
  ok('current unburied counted', fn([{ cubeId: null }, { cubeId: 3 }, { cubeId: null }]) === 2);
  ok('none unburied', fn([{ cubeId: 1 }, { cubeId: 2 }]) === 0);
  ok('empty registry', fn([]) === 0);
}
console.log(fails ? `${fails} FAIL` : 'v3535 ok');
process.exit(fails ? 1 : 0);
