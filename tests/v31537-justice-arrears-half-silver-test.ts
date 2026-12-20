// V3.1537 — arrears silver settles in half steps up to 99.5 and
// the advisor arrears pool reads the exact half (V3.1526), but the
// justice stop floored it at 99: arrears of 0.5 silver alone did
// not stop justice at all, and mixed arrears hid the half.
import { readFileSync } from 'node:fs';
import { judgeJusticeStop, describeJusticeStopAr } from '../src/game/kingdomIdentity';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1537, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31537-justice-arrears-half-silver-test.ts'"));

const base = { seatCaptureShare: 0, informationCaptureShare: 0, classImpoverished: false };

const halfOnly = judgeJusticeStop({ arrearsGold: 0, arrearsSilver: 0.5, ...base });
ok('half silver alone stops justice', halfOnly.stop, JSON.stringify(halfOnly));
ok('half silver named in reason',
  halfOnly.reasonsAr.some((r) => r.includes('0.5 فضة')),
  JSON.stringify(halfOnly.reasonsAr));

const mixed = judgeJusticeStop({ arrearsGold: 2, arrearsSilver: 98.5, ...base });
ok('mixed arrears keep the half',
  mixed.reasonsAr.some((r) => r.includes('2 ذهب و98.5 فضة')),
  JSON.stringify(mixed.reasonsAr));

const forged = judgeJusticeStop({ arrearsGold: 0, arrearsSilver: 5000, ...base });
ok('forged arrears silver clamped at 99.5',
  forged.reasonsAr.some((r) => r.includes('99.5 فضة')),
  JSON.stringify(forged.reasonsAr));

const clean = judgeJusticeStop({ arrearsGold: 0, arrearsSilver: 0, ...base });
ok('no arrears, no stop', !clean.stop && describeJusticeStopAr(clean) === '');

const whole = judgeJusticeStop({ arrearsGold: 1, arrearsSilver: 50, ...base });
ok('whole silver unchanged',
  whole.reasonsAr.some((r) => r.includes('1 ذهب و50 فضة')),
  JSON.stringify(whole.reasonsAr));

ok('every reason line under 12 words',
  [...halfOnly.reasonsAr, ...mixed.reasonsAr]
    .every((r) => r.split(/\s+/).filter(Boolean).length < 12));

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31537 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
