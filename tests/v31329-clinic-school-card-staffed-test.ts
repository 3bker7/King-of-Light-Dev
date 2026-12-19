// V3.1329 — clinic/school cards promise only while staffed:
// treatment, monthly health and population-loss relief need a
// staffed clinic (V3.1251/V3.1312/V3.1313) and monthly learning
// needs a staffed school (V3.1310), yet their info cards and the
// school summary promised all of it unconditionally — a
// doctorless clinic / teacherless school read as serving.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1329, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31329-clinic-school-card-staffed-test.ts'"));

const clinic = getBuildingInfo('clinic')!;
const school = getBuildingInfo('school')!;
const staffed = (s: string) => /شغال/.test(s);

ok('clinic treatment line names the doctor',
  clinic.kingdomEffects.some((s) => /تعالج/.test(s) && /بطبيب/.test(s)),
  JSON.stringify(clinic.kingdomEffects));
ok('clinic population line names working clinic',
  clinic.kingdomEffects.some((s) => /خسارة السكان/.test(s) && staffed(s)),
  JSON.stringify(clinic.kingdomEffects));
ok('clinic health line names the doctor',
  clinic.kingdomEffects.some((s) => /صحة/.test(s) && /بطبيب/.test(s)),
  JSON.stringify(clinic.kingdomEffects));
ok('school learning line names the teacher',
  school.kingdomEffects.some((s) => /تعلّم/.test(s) && /بمعلم/.test(s)),
  JSON.stringify(school.kingdomEffects));
ok('school summary names the teacher',
  /بمعلم/.test(school.summary), school.summary);
ok('all card lines under 12 words',
  [...clinic.kingdomEffects, ...school.kingdomEffects, school.summary]
    .every((s) => s.split(/\s+/).length < 12),
  JSON.stringify([...clinic.kingdomEffects, ...school.kingdomEffects]));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31329 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
