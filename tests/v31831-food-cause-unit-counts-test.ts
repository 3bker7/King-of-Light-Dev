// V3.1831 — Food-shortage cause lines printed shelf/warehouse
// stock bare («متوفر على الرفوف (2)», «2 في مخزن المملكة»);
// name the counted noun via unitsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { explainFoodShortage } from '../src/game/foodChannel';
import { unitsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1831, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31831-food-cause-unit-counts-test.ts'"));

for (const [n, want] of [
  [1, '1 وحدة'], [2, '2 وحدتان'], [3, '3 وحدات'], [11, '11 وحدة'],
] as const) {
  ok(`units ${n}`, unitsCountAr(n) === want, unitsCountAr(n));
}

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const pos: any = {
  cubeId: 1, slot: 0, themeId: 'shop', ownerId: null, storeKey: '1:0',
};
const shelfCause = (n: number) => explainFoodShortage({
  good: 'bread', cubes: base.cubes, warehouse: base.warehouse,
  chains: { ...base.chains, stores: { '1:0': { bread: n } }, jobs: [] },
  posList: [pos], staffedSlots: new Set(['1:0']),
} as never).sentenceAr;
ok('shelf dual names units',
  shelfCause(2).includes('(2 وحدتان)'), shelfCause(2));
ok('shelf plural names units',
  shelfCause(3).includes('(3 وحدات)'), shelfCause(3));
ok('shelf eleven names units',
  shelfCause(11).includes('(11 وحدة)'), shelfCause(11));

const warehouseCause = (n: number, inbound: boolean) => explainFoodShortage({
  good: 'crops', cubes: base.cubes,
  warehouse: { ...base.warehouse, crops: n },
  chains: {
    ...base.chains, stores: {},
    jobs: inbound ? [{ resource: 'crops', toKey: '1:0' }] : [],
  },
  posList: inbound ? [pos] : [], staffedSlots: new Set(),
} as never).sentenceAr;
ok('warehouse dual names units',
  warehouseCause(2, false).includes('2 وحدتان في مخزن المملكة'),
  warehouseCause(2, false));
ok('warehouse inbound plural names units',
  warehouseCause(3, true).includes('3 وحدات في مخزن المملكة'),
  warehouseCause(3, true));
ok('warehouse eleven names units',
  warehouseCause(11, false).includes('11 وحدة في مخزن المملكة'),
  warehouseCause(11, false));

for (const [name, line] of [
  ['shelf', shelfCause(2)],
  ['warehouse', warehouseCause(2, false)],
  ['inbound', warehouseCause(3, true)],
] as const) {
  for (const part of line.split('\n')) {
    ok(`${name} line under 12 words`, words(part) < 12, part);
  }
}

const src = readFileSync('src/game/foodChannel.ts', 'utf8');
ok('no bare shelf count', !src.includes('متوفر على الرفوف (${shelf})'));
ok('no bare warehouse count', !src.includes('${inWarehouse} في مخزن المملكة'));
ok('shelf names noun', src.includes('(${unitsCountAr(shelf)})'));
ok('warehouse names noun',
  src.includes('${unitsCountAr(inWarehouse)} في مخزن المملكة'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
