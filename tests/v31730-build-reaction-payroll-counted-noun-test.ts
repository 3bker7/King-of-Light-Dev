// V3.1730 — build-reaction notes and the payroll toast printed
// one fixed counted form for every count: «3 أسرة سكنت بيت
// دائم», «3 أسرة سكنت الفندق», «3 مواطن اشتغل», «لـ3 عامل»,
// while the counted noun 3-10 takes the plural, 2 the dual
// (oblique after لـ), and the verb agrees. Now via
// countedNounAr («3 أسر سكنت», «3 مواطنين اشتغلوا»,
// «لـ3 عمال», «لـ2 عاملين»). Display only.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1730, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31730-build-reaction-payroll-counted-noun-test.ts'"));

const hired = (countNoun as Record<string, unknown>)
  .citizensHiredCountAr as ((n: number) => string) | undefined;
ok('hired helper exists', typeof hired === 'function');
ok('hired 1/2/3/11 forms',
  typeof hired === 'function'
  && hired(1) === '1 مواطن اشتغل'
  && hired(2) === '2 مواطنان اشتغلا'
  && hired(3) === '3 مواطنين اشتغلوا'
  && hired(11) === '11 مواطنًا اشتغلوا',
  typeof hired === 'function'
    ? [1, 2, 3, 11].map((n) => hired(n)).join(' | ') : 'missing');

const paid = (countNoun as Record<string, unknown>)
  .workersPaidCountAr as ((n: number) => string) | undefined;
ok('paid helper exists', typeof paid === 'function');
ok('paid 1/2/3/11 forms',
  typeof paid === 'function'
  && paid(1) === '1 عامل'
  && paid(2) === '2 عاملين'
  && paid(3) === '3 عمال'
  && paid(11) === '11 عاملًا',
  typeof paid === 'function'
    ? [1, 2, 3, 11].map((n) => paid(n)).join(' | ') : 'missing');

ok('housed 1/2/3/11 forms',
  countNoun.familiesHousedCountAr(1) === '1 أسرة سكنت'
  && countNoun.familiesHousedCountAr(2) === '2 أسرتان سكنتا'
  && countNoun.familiesHousedCountAr(3) === '3 أسر سكنت'
  && countNoun.familiesHousedCountAr(11) === '11 أسرة سكنت');

const gameState = readFileSync('src/game/gameState.ts', 'utf8');
ok('build notes counted',
  gameState.includes('familiesHousedCountAr(housing.housingGranted)')
  && gameState.includes('familiesHousedCountAr(housing.hotelGranted)')
  && gameState.includes('citizensHiredCountAr(hired)'));
ok('payroll toast counted',
  gameState.includes('workersPaidCountAr(mp.lastPayroll.workers)'));
ok('no fixed forms left',
  !gameState.includes('${housing.housingGranted} أسرة سكنت')
  && !gameState.includes('${housing.hotelGranted} أسرة سكنت')
  && !gameState.includes('${hired} مواطن اشتغل')
  && !gameState.includes('${mp.lastPayroll.workers} عامل'));

ok('lines under 12 words',
  typeof hired === 'function' && typeof paid === 'function'
  && words(`${countNoun.familiesHousedCountAr(3)} بيت دائم`) < 12
  && words(`${countNoun.familiesHousedCountAr(3)} الفندق مؤقتًا`) < 12
  && words(hired(3)) < 12
  && words(`تم صرف رواتب الشهر: 12 ذهب لـ${paid(3)}`) < 12);

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7, createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
