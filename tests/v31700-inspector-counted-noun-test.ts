// V3.1700 — Inspector counts printed the 11-99 counted form
// for every count («كملها 3 مواطنًا», «محجوزة (3 شهر)»,
// «3 عامل», «3 نقطة», «تغطية النقد: 3 يوم», «3 سنة»,
// «3 بانتظار قبر», «3 جديد», «3 قرار»), while Arabic 3-10
// takes the plural, 2 the dual and 1 the singular via the
// V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as countNoun from '../src/game/countNounAr';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1700, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31700-inspector-counted-noun-test.ts'"));

// New counted forms this slice adds: point / year / decision.
const points = (countNoun as any).pointsCountAr as ((n: number) => string) | undefined;
const years = (countNoun as any).yearsCountAr as ((n: number) => string) | undefined;
const decisions = (countNoun as any).decisionsCountAr as ((n: number) => string) | undefined;
ok('points plural 3-10', points?.(3) === '3 نقاط' && points?.(10) === '10 نقاط', String(points?.(3)));
ok('points dual/singular/many',
  points?.(2) === '2 نقطتان' && points?.(1) === '1 نقطة' && points?.(11) === '11 نقطة',
  String(points?.(2)));
ok('years plural 3-10', years?.(3) === '3 سنوات' && years?.(10) === '10 سنوات', String(years?.(3)));
ok('years dual/singular/many',
  years?.(2) === '2 سنتان' && years?.(1) === '1 سنة' && years?.(11) === '11 سنة',
  String(years?.(2)));
ok('decisions plural 3-10',
  decisions?.(3) === '3 قرارات' && decisions?.(10) === '10 قرارات', String(decisions?.(3)));
ok('decisions dual/singular/many',
  decisions?.(2) === '2 قراران' && decisions?.(1) === '1 قرار' && decisions?.(11) === '11 قرارًا',
  String(decisions?.(2)));

// Source scan: no raw counted form left in Inspector.tsx for
// the nouns this slice owns (ذهب currency stays).
{
  const src = readFileSync('src/components/Inspector.tsx', 'utf8');
  const raw = /\{[^}]+\} ?(مواطنًا|شهر|عامل|نقطة|يوم|سنة|جديد|قرار)(?![\u0621-\u064A])/g;
  const hits = [...src.matchAll(raw)].map((m) => m[0]);
  ok('no raw counted form in Inspector', hits.length === 0, hits.join(' | '));
  ok('queued names deceased waiting',
    !src.includes('بانتظار قبر`') || src.includes('deceasedCountAr(stats.queued)'),
    'queued line still bare');
  ok('inspector uses counted helpers',
    src.includes('citizensCountAr(lastPrayer.attendance)') &&
    src.includes('monthsCountAr(held)') &&
    src.includes('workersCountAr(state.lastPayroll.workers)') &&
    src.includes('pointsCountAr(state.inflationIndex)') &&
    src.includes('daysCountAr(selectedCube.privateSolvency.cashCoverDays)'),
    'helper call missing');
}

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31700 OK ${pass}/${pass}` : `v31700 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
