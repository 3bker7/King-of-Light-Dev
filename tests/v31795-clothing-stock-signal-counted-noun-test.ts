// V3.1795 — missing-clothing-shop signal printed a fixed plural
// for every warehouse count («يوجد 1 ملابس», «يوجد 2 أحذية»,
// «يوجد 11 ملابس»), while 1 takes the singular, 2 the dual and
// 11-99 the accusative singular. Now via clothesCountAr /
// shoesCountAr. Display only.
import { readFileSync } from 'node:fs';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createZeroLastMonthStats } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1795, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31795-clothing-stock-signal-counted-noun-test.ts'"));

const reasonFor = (clothes: number, shoes: number): string => {
  const state = createFreshGameState(99);
  state.warehouse.clothes = clothes;
  state.warehouse.shoes = shoes;
  const signals = computeBusinessSignals({
    cubes: state.cubes,
    chains: state.chains,
    warehouse: state.warehouse,
    citizens: [],
    totalMonths: 60,
    lastMonthStats: createZeroLastMonthStats(),
    staffedSlots: new Set<string>(),
  });
  return signals.find((s) => s.themeId === 'clothing_shop')?.reasonAr ?? '';
};

ok('one clothes singular', reasonFor(1, 0).includes('يوجد 1 لبس في المخزن')
  && !reasonFor(1, 0).includes('1 ملابس'), reasonFor(1, 0));
ok('two clothes dual', reasonFor(2, 0).includes('يوجد 2 لبسان في المخزن')
  && !reasonFor(2, 0).includes('2 ملابس'), reasonFor(2, 0));
ok('three clothes plural', reasonFor(3, 0).includes('يوجد 3 ملابس في المخزن'),
  reasonFor(3, 0));
ok('eleven clothes accusative', reasonFor(11, 0).includes('يوجد 11 لبسًا في المخزن')
  && !reasonFor(11, 0).includes('11 ملابس'), reasonFor(11, 0));
ok('one shoes singular', reasonFor(0, 1).includes('يوجد 1 حذاء في المخزن')
  && !reasonFor(0, 1).includes('1 أحذية'), reasonFor(0, 1));
ok('two shoes dual', reasonFor(0, 2).includes('يوجد 2 حذاءان في المخزن')
  && !reasonFor(0, 2).includes('2 أحذية'), reasonFor(0, 2));
ok('eleven shoes accusative', reasonFor(0, 11).includes('يوجد 11 حذاءً في المخزن')
  && !reasonFor(0, 11).includes('11 أحذية'), reasonFor(0, 11));
ok('both counted', reasonFor(2, 3).includes('يوجد 2 لبسان و3 أحذية في المخزن'),
  reasonFor(2, 3));

for (const line of reasonFor(2, 3).split('\n')) {
  if (line.trim()) ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('source counted', src.includes('clothesCountAr(clothes)')
  && src.includes('shoesCountAr(shoes)')
  && !src.includes('${clothes} ملابس')
  && !src.includes('${shoes} أحذية'));

const NOW = 1_700_000_000_000;
let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
