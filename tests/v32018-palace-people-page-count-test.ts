// V3.2018 — Palace offices people-house pager printed a bare
// denominator («صفحة 1 من 2»), while sibling pagers name their
// pages via pagesObjectCountAr («صفحة 1 من 2 صفحتين», people
// house view and story counter). The palace pager now uses the
// same helper. Display only; no paging rule or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { pagesObjectCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2018, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32018-palace-people-page-count-test.ts'"));

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('pager denominator counted via pagesObjectCountAr',
  src.includes('من {pagesObjectCountAr(peopleHouse.pageCount)}'));
ok('no bare pageCount denominator left',
  !src.includes('من {peopleHouse.pageCount}'));

const line = (page: number, total: number) =>
  `صفحة ${page} من ${pagesObjectCountAr(total)}`;
const cases: Array<[number, number, string]> = [
  [1, 1, 'صفحة 1 من 1 صفحة'],
  [1, 2, 'صفحة 1 من 2 صفحتين'],
  [2, 3, 'صفحة 2 من 3 صفحات'],
  [4, 11, 'صفحة 4 من 11 صفحة'],
];
for (const [page, total, expected] of cases) {
  ok(`pager agrees at ${page}/${total}`, line(page, total) === expected,
    line(page, total));
  ok(`pager under 12 words at ${page}/${total}`,
    words(line(page, total)) < 12, line(page, total));
}

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32018 OK ${pass}/${pass}` : `v32018 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
