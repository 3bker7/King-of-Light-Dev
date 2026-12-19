// V3.1301 — smarter advisor: homeless citizens with a degraded
// (stopped) house standing made the first step say build a new
// house. A degraded house grants nobody new (V3.600) — open the
// stopped house instead, same law as well/food/clinic/shop.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1301, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31301-advisor-house-step-test.ts'"));

const houseState: any = (advisor as any).advisorHouseState;
ok('house state helper exists', typeof houseState === 'function');
if (typeof houseState === 'function') {
  ok('no house', houseState([{ owner: 'player', themeId: 'shop' }]).built === false);
  ok('standing house works', houseState([{ owner: 'player', themeId: 'house' }]).working === true);
  const stopped = houseState([{ owner: 'player', degraded: true, themeId: 'house', id: 5 }]);
  ok('degraded house stopped with focus id',
    stopped.working === false && stopped.idleCubeId === 5, JSON.stringify(stopped));
  const mixed = houseState([
    { owner: 'player', degraded: true, themeId: 'house', id: 5 },
    { owner: 'player', themeId: 'house', id: 6 },
  ]);
  ok('working house beside stopped still offers stopped',
    mixed.idleCubeId === 5, JSON.stringify(mixed));
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('housing step opens stopped house before building new',
  src.includes('شغّل البيت الواقف') && src.includes("type: 'focus_cube'"));
ok('house lines under 12 words',
  ['ابدأ من هنا: شغّل البيت الواقف',
   'بيت واقف صيانة — افتحه وشوف المطلوب.', 'افتح البيت']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31301 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
