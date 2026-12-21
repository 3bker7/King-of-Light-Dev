// V3.1863 — story slide counter printed bare ratio («1/10»
// visible, «1 من 10» aria) while sibling page faces name pages;
// people-house range also used nominative dual after «من».
// Display only.
import { readFileSync } from 'node:fs';
import { pagesObjectCountAr } from '../src/game/countNounAr';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1863, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31863-story-page-counter-count-test.ts'"));

ok('one page named', pagesObjectCountAr(1) === '1 صفحة', pagesObjectCountAr(1));
ok('dual oblique after min', pagesObjectCountAr(2) === '2 صفحتين', pagesObjectCountAr(2));
ok('few pages named', pagesObjectCountAr(3) === '3 صفحات', pagesObjectCountAr(3));
ok('many pages named', pagesObjectCountAr(11) === '11 صفحة', pagesObjectCountAr(11));
ok('counter line under 12 words',
  words(`صفحة 1 من ${pagesObjectCountAr(11)}`) < 12);

const lore = readFileSync('src/components/LoreSlides.tsx', 'utf8');
ok('story aria names pages',
  lore.includes('aria-label={`صفحة ${i + 1} من ${pagesObjectCountAr(slides.length)}`}'));
ok('story visible names pages',
  lore.includes('<b>صفحة {i + 1} من {pagesObjectCountAr(slides.length)}</b>'));
ok('no bare story ratio',
  !lore.includes('{i + 1}/{slides.length}')
  && !lore.includes('aria-label={`${i + 1} من ${slides.length}`}'));

const houses = readFileSync('src/game/houses.ts', 'utf8');
ok('people-house range oblique dual',
  houses.includes('من ${pagesObjectCountAr(pageCount)}')
  && !houses.includes('من ${pagesCountAr(pageCount)}'));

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
