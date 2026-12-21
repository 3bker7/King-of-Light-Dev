// V3.1283 — owner defect: claim-all button read 11 while the
// «محتاج استلام» filter read 7, because filter counts were this
// tab only with nothing saying so. Filter chips now carry no
// numbers (one line, less crowd); the only ready number on the
// panel is the claim-all button's, which gathers every period.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1283, GAME_VERSION);
const face = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('filter chips show no tab-only counts',
  !face.includes('tabCards.filter((c) => goalCardMatchesFilter(c, f.id)).length'));
ok('claim-all button keeps the one ready number',
  face.includes('استلم كل الجاهز في كل الأهداف ({goalsCountAr(readyCount)})'));
ok('filter labels stay', ['الكل', 'مكتمل', 'اللي لسه', 'محتاج استلام']
  .every((l) => face.includes(`labelAr: '${l}'`)));
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31283-goals-filter-no-tab-counts-test.ts'"));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0);

console.log(`${fail} FAIL (${pass} pass)`);
process.exit(fail ? 1 : 0);
