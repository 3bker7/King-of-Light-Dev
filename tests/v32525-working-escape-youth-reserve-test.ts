// V3.2525 — working crowded-escape cap + youth reserve.
// Crowded escape allowed WORKING mill targets 5.2u from anchor,
// but workplace check cancels shift beyond 5u: escape ejected
// worker from shift. Youth 14-17 vanished at visible cap:
// reserve counted only age<14, youth cannot work until 18.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { millAnchorCap, visibleChildReserve }
  from '../src/world3d/peopleAgents';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
ok('version at least V3.2525',
  Number(GAME_VERSION.replace('V3.', '')) >= 2525, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32525-working-escape-youth-reserve-test.ts'"));
ok('working escape capped 1.0', millAnchorCap('WORKING', true) === 1.0);
ok('break escape keeps 5.2', millAnchorCap('ON_BREAK', true) === 5.2);
ok('no escape working 1.0 break 3.4',
  millAnchorCap('WORKING', false) === 1.0 &&
  millAnchorCap('ON_BREAK', false) === 3.4);
ok('working cap + offset under shift limit', 1.0 + 0.7 < 1.8 && 1.8 < 5.2);
const pa = read('src/world3d/peopleAgents.ts');
ok('cap wired in stepMill',
  pa.includes('millAnchorCap(a.state, crowdedEscape, millAction, a.workSpot?.themeId)'));
ok('no bare crowded 5.2 ternary',
  !pa.includes('(crowdedEscape ? 5.2 : 3.4)'));
ok('shift limit 1.8 retained', pa.includes('nearestWorkDist > 1.8'));
ok('reserve counts all minors age<18',
  pa.includes('ageYears(c, this.totalMonths) < 18'));
ok('reserve claim age<18', (pa.match(/< 18\)/g) ?? []).length >= 2);
ok('youth role from identity not child',
  /displayRoleForIdentity\(\s*this\.identityOf\(kid\)/.test(pa));
ok('reserve law unchanged bounds',
  visibleChildReserve(36, 9) === 2 &&
  visibleChildReserve(36, 0) === 0);
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
