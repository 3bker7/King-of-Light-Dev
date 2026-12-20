// V3.1535 — arrears silver settles in half steps up to 99.5 and
// the live/monthly satisfaction penalty reads the exact pool
// (V3.1511), but the absence-return path floored it at 99: with
// one citizen and 56.5 silver of arrears the true penalty is 5,
// yet returning from absence deducted only 4.
import { readFileSync } from 'node:fs';
import { clearTrustedTimeSampleForTests } from '../src/game/absenceClock';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1535, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31535-absence-arrears-half-silver-test.ts'"));

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
clearTrustedTimeSampleForTests();
const fresh: any = createFreshGameState(T0, 4242, undefined, true, undefined, true);

function awaySatisfaction(unpaidSilver: number): number {
  const state: any = {
    ...fresh,
    gold: 0,
    arrears: 0,
    citizens: [fresh.citizens[0]],
    population: 1,
    // Monthly mode: no daily settlement pays the pool down during
    // the absence, so the exact arrears reach the return penalty.
    salarySystem: { ...fresh.salarySystem, mode: 'monthly', unpaidSilver },
    trustedSavedAt: T0,
  };
  const saved: any = serializeGameState(state, T0);
  saved.lastSavedAt = T0;
  saved.trustedSavedAt = T0;
  const out = simulateOfflineProgress(saved, T0 + HOUR, {
    trustedSample: {
      serverNowMs: T0 + HOUR, deviceNowMs: T0 + HOUR,
      performanceNowMs: 0, source: 'test',
    } as any,
    deviceNowMs: T0 + HOUR,
    legacySimulation: false,
  });
  return out.restored.satisfaction;
}

const whole = awaySatisfaction(56);
const half = awaySatisfaction(56.5);
ok('absence penalty reads the half silver',
  whole - half === 1, `whole=${whole} half=${half}`);

const forged = awaySatisfaction(5000);
const capped = awaySatisfaction(99.5);
ok('forged arrears silver clamped at 99.5',
  forged === capped, `forged=${forged} capped=${capped}`);

let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31535 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
