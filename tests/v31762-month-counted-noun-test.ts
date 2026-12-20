// V3.1762 — month faces printed a fixed counted noun for
// every count («بعد 6 شهراً», «3 شهرًا أثناء», «مجاميع 3 شهر»,
// «قبل التأسيس (3 شهر)», «3 شهر ممارسة», «تغطية 1 شهر»);
// 2 dual, 3-10 plural, 11-99 singular, fraction singular.
// Now via monthsObjectCountAr / monthsOrFractionCountAr /
// sinceMonthsOrFractionCountAr / sinceMonthsCountAr /
// monthsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGameMonthAr } from '../src/game/mortality';
import {
  monthsObjectCountAr,
  monthsOrFractionCountAr,
  sinceMonthsOrFractionCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1762, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31762-month-counted-noun-test.ts'"));

// Duration (accusative): shield line.
for (const [n, want] of [
  [1, '1 شهرًا'], [2, '2 شهرين'], [3, '3 أشهر'], [11, '11 شهرًا'],
] as Array<[number, string]>) {
  ok(`duration wording ${want}`, monthsObjectCountAr(n) === want,
    monthsObjectCountAr(n));
}
// Cover label: integer counted, fraction singular.
for (const [n, want] of [
  [1, '1 شهر'], [2, '2 شهران'], [3, '3 أشهر'], [11, '11 شهر'],
  [0.5, '0.5 شهر'], [1.4, '1.4 شهر'],
] as Array<[number, string]>) {
  ok(`cover wording ${want}`, monthsOrFractionCountAr(n) === want,
    monthsOrFractionCountAr(n));
}
// After من: dual genitive.
for (const [n, want] of [
  [2, '2 شهرين'], [3, '3 أشهر'], [2.5, '2.5 شهر'],
] as Array<[number, string]>) {
  ok(`since wording ${want}`, sinceMonthsOrFractionCountAr(n) === want,
    sinceMonthsOrFractionCountAr(n));
}
// Pre-founding month face, behaviorally.
for (const [m, want] of [
  [-1, 'قبل التأسيس (1 شهر)'], [-2, 'قبل التأسيس (2 شهران)'],
  [-3, 'قبل التأسيس (3 أشهر)'], [-11, 'قبل التأسيس (11 شهر)'],
] as Array<[number, string]>) {
  const line = formatGameMonthAr(m);
  ok(`pre-founding wording ${want}`, line === want, line);
  ok(`pre-founding line under 12 words ${want}`, words(line) < 12, line);
}

// Source scan: no fixed month counted noun on these faces.
for (const f of [
  'src/game/decisions.ts',
  'src/game/defection.ts',
  'src/game/goldLedgerView.ts',
  'src/game/mortality.ts',
  'src/game/mizanDetectors.ts',
  'src/components/CitizenCard.tsx',
]) {
  const src = readFileSync(f, 'utf8');
  const bad = src.split('\n').filter((l) =>
    /\$\{[^}]+\} شهر(اً|ًا)?(?![\p{L}])/u.test(l) ||
    /\} شهر ممارسة/.test(l));
  ok(`${f} no fixed month counted noun`, bad.length === 0, bad.join(' | '));
}

let t: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
