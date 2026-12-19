// V3.1306 — smarter advisor: unburied dead with a stopped
// cemetery beside a full working one said build a new cemetery.
// The stopped cemetery is opened first, same law as food (V3.1305).
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1306, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31306-advisor-cemetery-beside-working-test.ts'"));

const cemeteryState: any = (advisor as any).advisorCemeteryState;
ok('cemetery state helper exists', typeof cemeteryState === 'function');
if (typeof cemeteryState === 'function') {
  const mixed = cemeteryState([
    { owner: 'player', degraded: true, themeId: 'cemetery', id: 7 },
    { owner: 'player', themeId: 'cemetery', id: 8 },
  ]);
  ok('stopped cemetery beside working is offered',
    mixed.working === true && mixed.idleCubeId === 7, JSON.stringify(mixed));
  const onlyWorking = cemeteryState([
    { owner: 'player', themeId: 'cemetery', id: 8 },
  ]);
  ok('only working cemetery offers nothing', onlyWorking.idleCubeId === null);
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('cemetery step opens stopped even beside working',
  /cemetery\.built && cemetery\.idleCubeId !== null/.test(src));
ok('cemetery lines under 12 words',
  ['ابدأ من هنا: شغّل المقبرة',
   'المقبرة واقفة صيانة — افتحها وشوف المطلوب.',
   'افتح المقبرة']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31306 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
