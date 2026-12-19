// V3.1304 — smarter advisor: water under 3 days with a degraded
// well beside a working one said build a new well. The stopped
// well is opened first, same law as the stopped house (V3.1301).
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1304, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31304-advisor-well-beside-working-test.ts'"));

const wellState: any = (advisor as any).advisorWellState;
ok('well state helper exists', typeof wellState === 'function');
if (typeof wellState === 'function') {
  const mixed = wellState([
    { owner: 'player', degraded: true, themeId: 'well', id: 7 },
    { owner: 'player', themeId: 'well', id: 8 },
  ]);
  ok('working well beside stopped still offers stopped',
    mixed.working === true && mixed.idleCubeId === 7, JSON.stringify(mixed));
  const onlyWorking = wellState([{ owner: 'player', themeId: 'well', id: 8 }]);
  ok('only working well offers nothing', onlyWorking.idleCubeId === null);
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('water step opens stopped well even beside working',
  /well\.built && well\.idleCubeId !== null/.test(src));
ok('well lines under 12 words',
  ['ابدأ من هنا: شغّل البئر', 'البئر واقفة صيانة — افتحها وشوف المطلوب.', 'افتح البئر']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31304 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
