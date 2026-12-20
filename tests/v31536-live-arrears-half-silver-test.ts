// V3.1536 — arrears silver settles in half steps up to 99.5 and
// the satisfaction face reads the exact pool (V3.1528/V3.1531),
// but the live satisfaction helper floored it at 99: with one
// citizen and 56.5 silver of arrears the face deducts 5 points,
// yet live satisfaction deducted only 4.
import { readFileSync } from 'node:fs';
import {
  createFreshGameState, gameReducer, hydrateGameState,
} from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1536, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31536-live-arrears-half-silver-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh: any = createFreshGameState(T0, 4242, undefined, true, undefined, true);

function liveSatisfaction(unpaidSilver: number): number {
  const state: any = {
    ...fresh,
    arrears: 0,
    citizens: [{ ...fresh.citizens[0], foodPantry: { bread: 20 } }],
    population: 1,
    warehouse: { ...fresh.warehouse, bread: 50 },
    salarySystem: { ...fresh.salarySystem, unpaidSilver },
  };
  const saved: any = serializeGameState(state, T0);
  return hydrateGameState(saved).satisfaction;
}

const whole = liveSatisfaction(56);
const half = liveSatisfaction(56.5);
ok('live satisfaction reads the half silver',
  whole - half === 1, `whole=${whole} half=${half}`);

const forged = liveSatisfaction(5000);
const capped = liveSatisfaction(99.5);
ok('forged arrears silver clamped at 99.5',
  forged === capped, `forged=${forged} capped=${capped}`);

let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31536 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
