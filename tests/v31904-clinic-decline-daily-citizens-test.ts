// V3.1904 — the clinic info card said the population decline
// it halves happens «شهريًا» with bare numbers («2 ← 1»),
// while the decline is settled in processDayRolloverPeople
// (daily) and sibling card lines name their counted noun.
// Name the citizens and the real daily cadence. Display
// only; no decline or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { POPULATION_CHANGE_STEP } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1904, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31904-clinic-decline-daily-citizens-test.ts'"));

const info = getBuildingInfo('clinic');
const all = (info?.kingdomEffects ?? []).join('\n');
const named = 'خسارة السكان: 2 مواطنان ← 1 مواطن يوميًا وهي شغالة.';
ok('clinic card names citizens and daily cadence',
  all.includes(named), all.slice(0, 400));
ok('no monthly bare decline face',
  !all.includes('2 ← 1 شهريًا'));
ok('decline line under 12 words', words(named) < 12, `${words(named)}`);

// Numbers unchanged: step stays 2, halved floor stays 1,
// and the settlement stays in the daily rollover.
ok('decline step unchanged', POPULATION_CHANGE_STEP === 2);
const people = readFileSync('src/game/people.ts', 'utf8');
ok('decline settled daily',
  people.includes('export function processDayRolloverPeople') &&
  people.includes('Math.floor(POPULATION_CHANGE_STEP / 2)'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31904 OK ${pass}/${pass}` : `v31904 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
