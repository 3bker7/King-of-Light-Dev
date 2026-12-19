// V3.1331 — grand market / trade office / hotel summaries promise
// only while staffed: the trade bonus and discount need a real
// staff (V3.1317), market entertainment too (V3.1316), and the
// hotel shelters only with its full staff (V3.1318) — yet their
// build-menu summaries promised all of it unconditionally, so an
// unstaffed building read as serving while the engine grants
// nothing.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1331, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31331-trade-hotel-summary-staffed-test.ts'"));

for (const id of ['grand_market', 'trade_office', 'hotel'] as const) {
  const info = getBuildingInfo(id)!;
  ok(`${id} summary names working staff`, /شغال/.test(info.summary), info.summary);
  for (const line of info.summary.split('\n')) {
    ok(`${id} summary line under 12 words`,
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}
const market = getBuildingInfo('grand_market')!;
ok('market summary keeps +10% sell bonus', market.summary.includes('+10%'), market.summary);
ok('market summary keeps +15 entertainment', market.summary.includes('+15'), market.summary);
const office = getBuildingInfo('trade_office')!;
ok('office summary keeps 5% discount', office.summary.includes('5%'), office.summary);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31331 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
