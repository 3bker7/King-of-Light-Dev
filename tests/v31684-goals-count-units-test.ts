// V3.1684 — goals counts printed bare («يومي 6 · مستوى 3»,
// «مستلم 2/15») with no unit named, while neighbouring goal
// lines name «هدف». Name the unit; split the breakdown on
// rendered breaks so every line stays under 12 words.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { claimAllBreakdownAr } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1684, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31684-goals-count-units-test.ts'"));

const card = (period: string, n: number) => ({
  period, ready: true, claimed: false,
  claimIds: Array.from({ length: n }, (_, i) => `${period}-${i}`),
}) as any;

// Every source present: unit named once governing all counts.
const full = claimAllBreakdownAr(
  [card('daily', 6), card('weekly', 1), card('monthly', 2), card('challenge', 1)],
  3, true);
ok('breakdown names goals unit', full.includes('أهداف جاهزة'), full);
ok('breakdown keeps every source count',
  full.includes('يومي 6') && full.includes('أسبوعي 1')
  && full.includes('شهري 2') && full.includes('تحدي 1')
  && full.includes('مستوى 3') && full.includes('شخصي 1'), full);
ok('breakdown sums to button number',
  [...full.matchAll(/\d+/g)].reduce((a, m) => a + Number(m[0]), 0) === 14, full);
ok('breakdown lines under 12 words',
  full.split('\n').every((l) => words(l) < 12), full);

// Single source still names the unit.
const single = claimAllBreakdownAr([card('daily', 2)], 0, false);
ok('single source names unit', single.includes('أهداف جاهزة') && single.includes('يومي 2'), single);
ok('zero sources omitted', !single.includes('أسبوعي'), single);

// Face: claimed counters name goals, breakdown breaks render.
const face = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('chip counter names goals',
  face.includes('مستلم {goalsCountAr(dailyDone)} من {goalsCountAr(dailyCards.length)}'));
ok('tab counter names goals',
  face.includes('مستلم {goalsCountAr(tabDone)} من {goalsCountAr(tabCards.length)}'));
ok('breakdown breaks render', /whitespace-pre-line[^>]*>\s*\{claimAllBreakdownAr\(/.test(face));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31684 OK ${pass}/${pass}` : `v31684 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
