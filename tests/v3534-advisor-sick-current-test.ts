// V3.534 — advisor sick count was last month's snapshot
// (lastMonthStats.sickCitizens): cured citizens still alarmed
// "N sick, no clinic" and newly sick were invisible until month end.
import { GAME_VERSION } from '../src/game/updateGuard';
import * as advisor from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.534', Number(GAME_VERSION.replace('V3.', '')) >= 534, GAME_VERSION);
const fn = (advisor as any).advisorSickCount;
ok('advisorSickCount exported', typeof fn === 'function');
if (typeof fn === 'function') {
  ok('current sick counted', fn([{ illness: { diseaseId: 'flu' } }, { illness: null }, {}]) === 1);
  ok('none sick', fn([{ illness: null }, {}]) === 0);
}
console.log(fails ? `${fails} FAIL` : 'v3534 ok');
process.exit(fails ? 1 : 0);
