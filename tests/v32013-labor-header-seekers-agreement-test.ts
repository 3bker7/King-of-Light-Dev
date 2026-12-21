// V3.2013 — labor-office header printed fixed plural «الباحثون»
// for every active-CV seeker count: one read «الباحثون: 1 باحث»
// and two «الباحثون: 2 باحثان», while sibling counted lines
// agree with their count. The twin vacant-seats line below it
// had the same fixed plural «المقاعد الشاغرة». Both header nouns
// now agree via countedVerbAr: «الباحث»/«المقعد الشاغر» at one
// and eleven, dual at two, plural kept at zero and three.
// Display only; no seeker rule
// or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  countedVerbAr, seekersCountAr, vacantSeatsCountAr,
} from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2013, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32013-labor-header-seekers-agreement-test.ts'"));

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('header noun agrees via countedVerbAr',
  src.includes("countedVerbAr(activeCvs.length, 'الباحث', 'الباحثان', 'الباحثون')"));
ok('no fixed plural header left',
  !src.includes('الباحثون: {seekersCountAr(activeCvs.length)}'));
ok('vacant header noun agrees via countedVerbAr',
  src.includes("countedVerbAr(workerCounts.vacant, 'المقعد الشاغر', 'المقعدان الشاغران', 'المقاعد الشاغرة')"));
ok('no fixed plural vacant header left',
  !src.includes('المقاعد الشاغرة: {vacantSeatsCountAr(workerCounts.vacant)}'));

const header = (n: number) =>
  `${countedVerbAr(n, 'الباحث', 'الباحثان', 'الباحثون')}: ${seekersCountAr(n)}`;
const cases: Array<[number, string]> = [
  [0, 'الباحثون: 0 باحث'],
  [1, 'الباحث: 1 باحث'],
  [2, 'الباحثان: 2 باحثان'],
  [3, 'الباحثون: 3 باحثين'],
  [11, 'الباحث: 11 باحثًا'],
];
for (const [n, expected] of cases) {
  ok(`header agrees at ${n}`, header(n) === expected, header(n));
  ok(`header under 12 words at ${n}`, words(header(n)) < 12, header(n));
}

const vacantHeader = (n: number) =>
  `${countedVerbAr(n, 'المقعد الشاغر', 'المقعدان الشاغران', 'المقاعد الشاغرة')}: ${vacantSeatsCountAr(n)}`;
const vacantCases: Array<[number, string]> = [
  [0, 'المقاعد الشاغرة: 0 مقعد شاغر'],
  [1, 'المقعد الشاغر: 1 مقعد شاغر'],
  [2, 'المقعدان الشاغران: 2 مقعدان شاغران'],
  [3, 'المقاعد الشاغرة: 3 مقاعد شاغرة'],
  [11, 'المقعد الشاغر: 11 مقعدًا شاغرًا'],
];
for (const [n, expected] of vacantCases) {
  ok(`vacant header agrees at ${n}`, vacantHeader(n) === expected,
    vacantHeader(n));
  ok(`vacant header under 12 words at ${n}`,
    words(vacantHeader(n)) < 12, vacantHeader(n));
}

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32013 OK ${pass}/${pass}` : `v32013 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
