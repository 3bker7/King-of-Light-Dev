// V3.1330 — entertainment card line promises only while staffed:
// theater/cafe/restaurant/shop/market entertainment needs a real
// staff (V3.1316), yet the building info card promised
// «ترفيه: +N لرضا المملكة» unconditionally — an unstaffed theater
// read as raising satisfaction while the engine grants nothing.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1330, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31330-entertainment-card-staffed-test.ts'"));

const staffedThemes = ['theater', 'cafe', 'restaurant', 'shop', 'grand_market'] as const;
for (const id of staffedThemes) {
  const info = getBuildingInfo(id)!;
  ok(`${id} entertainment note names staff`,
    info.entertainment !== null && /شغال/.test(info.entertainmentNote ?? ''),
    JSON.stringify(info.entertainmentNote));
  const line = `ترفيه: +${info.entertainment} لرضا المملكة — ${info.entertainmentNote ?? ''}`;
  ok(`${id} entertainment line under 12 words`,
    line.split(/\s+/).length < 12, line);
}
const mosque = getBuildingInfo('mosque')!;
ok('mosque needs no staff note', !/شغال/.test(mosque.entertainmentNote ?? ''),
  JSON.stringify(mosque.entertainmentNote));
const theater = getBuildingInfo('theater')!;
ok('theater summary names working staff', /شغال/.test(theater.summary), theater.summary);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31330 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
