// V3.1280 — goals filter chips wrapped randomly at phone width
// (Instinct live: «محتاج استلام» chip wrapped to two lines while
// neighbours stayed one). Chips now use the tabs' intentional
// two-line layout: label line + count line, same height for all.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1280, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31280-goals-filter-chips-two-line-test.ts'"));

const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
const filterBlock = obj.slice(obj.indexOf('aria-label="فلتر الأهداف"'),
  obj.indexOf('استلم كل الجاهز'));
ok('filter chips one line since V3.1283 (counts removed)',
  filterBlock.includes('flex items-center justify-center'));
ok('filter chip label never wraps mid-phrase',
  filterBlock.includes('whitespace-nowrap'));
ok('filter chip carries no tab-only count since V3.1283',
  !filterBlock.includes('tabCards.filter((c) => goalCardMatchesFilter(c, f.id)).length'));
ok('filter labels unchanged for the player',
  ['الكل', 'مكتمل', 'اللي لسه', 'محتاج استلام'].every((l) => filterBlock.includes(l)));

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
