// V3.1320 — seed broker needs staff: a shop/grand market with
// no worker sells nothing (foodChannel requires a staffed slot),
// yet it counted as the standing seed broker and blocked the
// wheat farm's saved-seed fallback, stalling sowing although
// saved wheat sat in the farm store. Same law as V3.554
// (degraded) and V3.1309 (unstaffed shop).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getChainOperatingConditions, hasStandingBroker } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1320, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31320-broker-needs-staff-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const withTheme = (themeId: string, slot: 0 | 1 = 0, degraded = false) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player', degraded,
        themeId: slot === 0 ? themeId : undefined,
        secondThemeId: slot === 1 ? themeId : undefined,
      }
    : { ...c, themeId: undefined, secondThemeId: undefined });
const cubeId = base.cubes[0].id;

ok('unstaffed shop is not a broker',
  !hasStandingBroker(withTheme('shop'), new Set()));
ok('unstaffed grand market is not a broker',
  !hasStandingBroker(withTheme('grand_market', 1), new Set()));
ok('staffed shop is a broker',
  hasStandingBroker(withTheme('shop'), new Set([makeSlotKey(cubeId, 0)])));
ok('staffed grand market second slot is a broker',
  hasStandingBroker(withTheme('grand_market', 1), new Set([makeSlotKey(cubeId, 1)])));
ok('degraded staffed shop is not a broker',
  !hasStandingBroker(withTheme('shop', 0, true), new Set([makeSlotKey(cubeId, 0)])));

// The farm consequence: saved wheat in the farm store, no seeds,
// water ready. With no real broker the fallback sows; a phantom
// broker stalls it on missing seeds.
const anyStore = Object.values(base.chains?.stores ?? {})[0] as any;
const store = { ...anyStore, wheat: 1, seeds: 0 };
const warehouse = { ...base.warehouse, water: 10, seeds: 0 };
const conditions = (hasBroker: boolean) => getChainOperatingConditions({
  themeId: 'wheat_farm', store, warehouse,
  staffed: true, degraded: false, hasBroker,
});
ok('no broker: saved wheat sows, no seed blocker',
  !conditions(false).some((c) => c.state === 'no_input'),
  JSON.stringify(conditions(false)));
ok('real broker: seed must come from the shop',
  conditions(true).some((c) => c.state === 'no_input'),
  JSON.stringify(conditions(true)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31320 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
