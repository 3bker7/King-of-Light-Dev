// V3.1798 — building-info card difference/flow lines printed bare
// resource amounts with no unit («المخبز: 2 خبز», «الإنتاج نفسه: 3»,
// «هذا ينتج حديد: 2»), while every other quantity face names
// «وحدات». Now via unitsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1798, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31798-building-info-amount-units-test.ts'"));

const diff = (id: never) => getBuildingInfo(id)?.difference ?? '';
const flow = (id: never) => getBuildingInfo(id)?.flowNote ?? '';

ok('bakery units', diff('bakery' as never).includes('المخبز: 2 وحدتان خبز'),
  diff('bakery' as never));
ok('mill units', diff('mill' as never).includes('الطاحونة: 2 وحدتان قمح ← 2 وحدتان دقيق'),
  diff('mill' as never));
ok('cotton units + seconds',
  diff('cotton_farm' as never).includes('الإنتاج نفسه: 3 وحدات')
  && diff('cotton_farm' as never).includes('الكتان أسرع: 75 ثانية مقابل 90 ثانية'),
  diff('cotton_farm' as never));
ok('smith input units', diff('blacksmith' as never).includes('حديد: 1 وحدة ←'),
  diff('blacksmith' as never));
ok('carpenter input units', diff('carpenter' as never).includes('خشب: 2 وحدتان ←'),
  diff('carpenter' as never));
ok('mine units', diff('iron_mine' as never).includes(': 2 وحدتان كل'),
  diff('iron_mine' as never));
ok('gold mine one unit', diff('gold_mine' as never).includes(': 1 وحدة كل'),
  diff('gold_mine' as never));
ok('weaver flow units',
  flow('weaver' as never).includes('2 وحدتان القطن')
  && flow('weaver' as never).includes('← 2 وحدتان القماش'),
  flow('weaver' as never));
ok('pasture flow units',
  flow('pasture' as never).includes('أغنام 1 وحدة خضروات')
  && flow('pasture' as never).includes('+ 1 وحدة جلد خام')
  && flow('pasture' as never).includes('أبقار 2 وحدتان خضروات')
  && flow('pasture' as never).includes('+ 2 وحدتان جلد خام'),
  flow('pasture' as never));

for (const id of ['bakery', 'mill', 'cotton_farm', 'blacksmith', 'iron_mine'] as const) {
  for (const line of diff(id as never).split('\n')) {
    ok(`line under 12 words: ${line}`, words(line) < 12, line);
  }
}

const src = readFileSync('src/game/buildingInfo.ts', 'utf8');
ok('source counted',
  !src.includes('${THEMES.bakery.outputAmount} خبز')
  && !src.includes('الإنتاج نفسه: ${THEMES.cotton_farm.outputAmount}.')
  && !src.includes('${THEMES[id].outputAmount} كل'));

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
