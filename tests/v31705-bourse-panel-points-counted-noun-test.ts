// V3.1705 — bourse panel printed one fixed counted form
// for every inflation/basket point count («الغلاء: 103
// نقطة», «تكلفة المعيشة: 103 نقطة», trend «+3 نقطة»),
// while Arabic 3-10 takes the plural, 2 the dual, 1 the
// singular and 11-99 the accusative singular via the
// V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { pointsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1705, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31705-bourse-panel-points-counted-noun-test.ts'"));

// Helper forms the panel now prints, incl. compound counts
// and a negative trend.
ok('point forms',
  pointsCountAr(0) === '0 نقطة' && pointsCountAr(1) === '1 نقطة' &&
  pointsCountAr(2) === '2 نقطتان' && pointsCountAr(3) === '3 نقاط' &&
  pointsCountAr(10) === '10 نقاط' && pointsCountAr(11) === '11 نقطة' &&
  pointsCountAr(103) === '103 نقاط' && pointsCountAr(111) === '111 نقطة' &&
  pointsCountAr(-3) === '-3 نقاط',
  pointsCountAr(103));

// Source scan: the three panel faces use the helper and no
// raw fixed-form point count remains on the panel.
const src = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('inflation badge uses helper',
  src.includes('الغلاء: {pointsCountAr(state.inflationIndex)}'));
ok('basket line uses helper',
  src.includes('تكلفة المعيشة: {pointsCountAr(gauges.basketIndex)}'));
ok('trend line uses helper',
  src.includes('{pointsCountAr(gauges.basketTrendPoints)} عن أول سعر متسجل'));
ok('no raw point count in panel source',
  !/\{(?:state\.inflationIndex|gauges\.basketIndex|gauges\.basketTrendPoints)\} نقطة/.test(src),
  'raw نقطة count remains');

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
