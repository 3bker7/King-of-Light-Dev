// V3.1722 — market faces printed one fixed counted form for
// every unit/day count («ستحجز الآن 3 وحدة», «مخزون المملكة
// عند الإغلاق: 3 وحدة», «تغطية المخزون: 3 يوم»), while the
// counted noun 3-10 takes the plural, 2 the dual and 11-99
// the accusative singular. Now via countedNounAr («3 وحدات»,
// «2 وحدتان», «3 أيام»). Display only.
import { readFileSync } from 'node:fs';
import { daysCountAr, unitsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  buildPriceMoveEntries, buildScarcityEntries,
} from '../src/game/marketStory';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1722, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31722-market-counted-noun-test.ts'"));

ok('units 1/2/3/11',
  unitsCountAr(1) === '1 وحدة' && unitsCountAr(2) === '2 وحدتان'
  && unitsCountAr(3) === '3 وحدات' && unitsCountAr(11) === '11 وحدة');
ok('days 1/2/3/11',
  daysCountAr(1) === '1 يوم' && daysCountAr(2) === '2 يومان'
  && daysCountAr(3) === '3 أيام' && daysCountAr(11) === '11 يوم');

const move = (coverDays: number) => ({
  resource: 'bread' as const, previousPrice: 10, newPrice: 12,
  percentChange: 20, coverDays, ceilingMultiplier: 1,
  reversionComponent: 1, pressureComponent: 1, noiseComponent: 0,
});
const causesFor = (stock: number, cover: number) =>
  buildPriceMoveEntries([move(cover)],
    { day: 1, month: 0, stockOf: () => stock })[0].causes.join('\n');

ok('story stock 3 plural', causesFor(3, 3).includes('الإغلاق: 3 وحدات'),
  causesFor(3, 3));
ok('story stock 2 dual', causesFor(2, 2).includes('الإغلاق: 2 وحدتان'),
  causesFor(2, 2));
ok('story cover 3 plural', causesFor(3, 3).includes('تغطية المخزون: 3 أيام'),
  causesFor(3, 3));
ok('story cover 2 dual', causesFor(2, 2).includes('تغطية المخزون: 2 يومان'),
  causesFor(2, 2));
ok('story cover fraction singular',
  causesFor(5, 0.8).includes('تغطية المخزون: 0.8 يوم'), causesFor(5, 0.8));

const scarce = buildScarcityEntries({ bread: 3 }, { bread: 0.8 }, 1,
  { day: 1, month: 0, stockOf: () => 4 });
ok('scarcity stock plural',
  scarce[0].causes.join('\n').includes('الإغلاق: 4 وحدات'),
  scarce[0].causes.join(' | '));
ok('scarcity cover was plural',
  scarce[0].causes.join('\n').includes('(كانت 3 أيام)'),
  scarce[0].causes.join(' | '));
ok('story lines under 12 words',
  [...buildPriceMoveEntries([move(3)],
    { day: 1, month: 0, stockOf: () => 3 })[0].causes,
   ...scarce[0].causes].every((l) => words(l) < 12));

const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('overlay reserve counted',
  overlay.includes('ستحجز الآن ${unitsCountAr(formQty)}')
  && !overlay.includes('${formQty} وحدة'));
const story = readFileSync('src/game/marketStory.ts', 'utf8');
ok('no raw counted forms in story',
  !story.includes('} وحدة') && !story.includes('${fmt1(m.coverDays)} يوم')
  && !story.includes('${fmt1(next)} يوم'));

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
