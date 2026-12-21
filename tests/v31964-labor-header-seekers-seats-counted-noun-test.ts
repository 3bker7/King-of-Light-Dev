// V3.1964 — labor-tab header counters printed bare numbers
// («باحثون 2», «مقاعد شاغرة 3»), while the sibling labor-office
// line names its seekers via seekersCountAr (laborOffice.ts) and
// vacantSeatsCountAr exists in the countedNounAr family (V3.1689).
// Display only; no seeker, seat or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import {
  seekersCountAr, vacantSeatsCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1964, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31964-labor-header-seekers-seats-counted-noun-test.ts'"));

ok('seeker forms', seekersCountAr(0) === '0 باحث'
  && seekersCountAr(1) === '1 باحث'
  && seekersCountAr(2) === '2 باحثان'
  && seekersCountAr(3) === '3 باحثين'
  && seekersCountAr(11) === '11 باحثًا',
  [0, 1, 2, 3, 11].map(seekersCountAr).join(' | '));
ok('vacant-seat forms', vacantSeatsCountAr(0) === '0 مقعد شاغر'
  && vacantSeatsCountAr(1) === '1 مقعد شاغر'
  && vacantSeatsCountAr(2) === '2 مقعدان شاغران'
  && vacantSeatsCountAr(3) === '3 مقاعد شاغرة'
  && vacantSeatsCountAr(11) === '11 مقعدًا شاغرًا',
  [0, 1, 2, 3, 11].map(vacantSeatsCountAr).join(' | '));

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('header counts seekers',
  src.includes("countedVerbAr(activeCvs.length, 'الباحث', 'الباحثان', 'الباحثون')")
  && src.includes(': {seekersCountAr(activeCvs.length)}'));
ok('header counts vacant seats',
  src.includes("countedVerbAr(workerCounts.vacant, 'المقعد الشاغر', 'المقعدان الشاغران', 'المقاعد الشاغرة')")
  && src.includes(': {vacantSeatsCountAr(workerCounts.vacant)}'));
ok('no bare header counters',
  !src.includes('باحثون {activeCvs.length}')
  && !src.includes('مقاعد شاغرة {workerCounts.vacant}'));
ok('header lines under 12 words',
  `الباحثون: ${seekersCountAr(2)}`.split(/\s+/).length < 12
  && `المقاعد الشاغرة: ${vacantSeatsCountAr(2)}`.split(/\s+/).length < 12);

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31964 OK ${pass}/${pass}` : `v31964 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
