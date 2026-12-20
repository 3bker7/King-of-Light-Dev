// V3.1765 — «منذ» faces printed the numeral before the
// genitive dual («منذ 2 دقيقتين», «منذ 2 ساعتين»,
// «منذ 2 يومين», «منذ 2 شهرين»); the dual alone carries
// the two. Drop the numeral only at exactly two, keep
// every other counted form. Display only.
import { readFileSync } from 'node:fs';
import {
  monthsObjectCountAr, sinceDaysCountAr, sinceHoursCountAr,
  sinceMinutesCountAr, sinceMonthsCountAr,
  sinceMonthsOrFractionCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatLastSaveAr } from '../src/game/saveIndicator';
import { GAME_VERSION } from '../src/game/updateGuard';
import { presenceStatusAr } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1765, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31765-since-dual-counted-noun-test.ts'"));

for (const [name, fn, one, dual, few, many] of [
  ['minutes', sinceMinutesCountAr, '1 دقيقة', 'دقيقتين', '5 دقائق', '11 دقيقة'],
  ['hours', sinceHoursCountAr, '1 ساعة', 'ساعتين', '5 ساعات', '11 ساعة'],
  ['days', sinceDaysCountAr, '1 يوم', 'يومين', '4 أيام', '11 يوم'],
  ['months', sinceMonthsCountAr, '1 شهر', 'شهرين', '3 أشهر', '11 شهر'],
] as const) {
  const fewN = name === 'days' ? 4 : name === 'months' ? 3 : 5;
  ok(`since ${name} forms`,
    fn(1) === one && fn(2) === dual && fn(fewN) === few && fn(11) === many,
    [1, 2, fewN, 11].map(fn).join(' / '));
}
ok('month duration dual without numeral',
  monthsObjectCountAr(2) === 'شهرين' && monthsObjectCountAr(3) === '3 أشهر',
  `${monthsObjectCountAr(2)} / ${monthsObjectCountAr(3)}`);
ok('since months fraction unchanged',
  sinceMonthsOrFractionCountAr(2) === 'شهرين'
  && sinceMonthsOrFractionCountAr(0.5) === '0.5 شهر',
  `${sinceMonthsOrFractionCountAr(2)} / ${sinceMonthsOrFractionCountAr(0.5)}`);

const now = Date.UTC(2026, 11, 20, 12);
const M = 60_000, H = 60 * M, D = 24 * H;
const label = (ageMs: number) => presenceStatusAr(now - ageMs, now).labelAr;
ok('last save 2m dual without numeral',
  formatLastSaveAr(now - 2 * M, 'local-only', now)
    .includes('قبل دقيقتين')
  && !formatLastSaveAr(now - 2 * M, 'local-only', now).includes('قبل 2 '),
  formatLastSaveAr(now - 2 * M, 'local-only', now));
for (const [name, age, want] of [
  ['2h', 2 * H, 'منذ ساعتين'],
  ['2d', 2 * D, 'منذ يومين'],
] as const) {
  ok(`presence ${name} dual without numeral`,
    label(age).includes(want) && !label(age).includes('منذ 2 '),
    label(age));
  ok(`presence ${name} lines under 12 words`,
    label(age).split('\n').every((l) => words(l) < 12), label(age));
}

let state: any = createFreshGameState(now, 4242);
for (let i = 0; i < 60; i++) state = gameReducer(state, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(state.gold) && state.population >= 0,
  `${state.gold}/${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
