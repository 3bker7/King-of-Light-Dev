// V3.1865 — cemetery grave counters printed bare ratios
// («2/30» in Inspector, «2/30 قبرًا» in Palace offices) while
// sibling cemetery faces name graves/deceased. Display only.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1865, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31865-cemetery-graves-count-test.ts'"));

const gravesObjectCountAr = (countNoun as Record<string, unknown>)
  .gravesObjectCountAr as ((n: number) => string) | undefined;
ok('graves object helper exists', typeof gravesObjectCountAr === 'function');
if (gravesObjectCountAr) {
  ok('one grave named', gravesObjectCountAr(1) === '1 قبر', gravesObjectCountAr(1));
  ok('dual oblique after min', gravesObjectCountAr(2) === '2 قبرين', gravesObjectCountAr(2));
  ok('few graves named', gravesObjectCountAr(3) === '3 قبور', gravesObjectCountAr(3));
  ok('many graves named', gravesObjectCountAr(30) === '30 قبرًا', gravesObjectCountAr(30));
  ok('counter line under 12 words',
    words(`2 قبران من ${gravesObjectCountAr(30)}`) < 12);
}

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector names graves both sides',
  inspector.includes('{gravesCountAr(plotGraves.length)} من {gravesObjectCountAr(30)}'));
ok('no bare inspector ratio', !inspector.includes('{plotGraves.length}/30'));

const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('palace names graves both sides',
  palace.includes('{gravesCountAr(cemeteryStats.buried)} من {gravesObjectCountAr(cemeteryStats.capacity)}'));
ok('no bare palace ratio',
  !palace.includes('{cemeteryStats.buried}/{cemeteryStats.capacity}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
