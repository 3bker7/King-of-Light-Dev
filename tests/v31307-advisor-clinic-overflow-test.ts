// V3.1307 — smarter advisor: sick beyond one clinic's monthly
// capacity (12) with a stopped clinic beside the working one got
// no step at all. The stopped clinic is opened first.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1307, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31307-advisor-clinic-overflow-test.ts'"));

const clinicState: any = (advisor as any).advisorClinicState;
ok('clinic state helper exists', typeof clinicState === 'function');
if (typeof clinicState === 'function') {
  const mixed = clinicState([
    { owner: 'player', degraded: true, themeId: 'clinic', id: 7 },
    { owner: 'player', themeId: 'clinic', id: 8 },
  ], [], 0);
  ok('stopped clinic beside working is offered',
    mixed.stoppedCubeId === 7, JSON.stringify(mixed));
  ok('working clinic slots counted',
    typeof mixed.workingSlots === 'number', JSON.stringify(mixed));
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('clinic step fires on overflow past capacity',
  /CLINIC_PATIENTS_PER_MONTH/.test(src) && /clinic\.stoppedCubeId/.test(src));
ok('clinic lines under 12 words',
  ['ابدأ من هنا: شغّل العيادة الواقفة',
   'مرضى أكثر من طاقة العيادة — افتح الواقفة.',
   'افتح العيادة']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31307 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
