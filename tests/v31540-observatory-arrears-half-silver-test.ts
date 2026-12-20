// V3.1540 — wage arrears silver settles in half steps to 99.5 and
// the advisor observatory defection read keeps the exact half, but
// its measurement and extraction gate floored the pool at 99:
// arrears of 0.5 silver alone showed «0 فضة» with the gate open
// claiming no arrears, and mixed arrears hid their half.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { observatorySnapshot } from '../src/game/integrationAudit';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1540, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31540-observatory-arrears-half-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const mk = (arrears: number, unpaidSilver: number) => ({
  ...base, arrears,
  taxPolicy: { mode: 'none', percent: 0 },
  salarySystem: { ...base.salarySystem, unpaidSilver },
});

const halfOnly = observatorySnapshot(mk(0, 0.5));
ok('measurement names half-silver arrears',
  halfOnly.measurement.linesAr.some((l) => l.includes('0.5 فضة')),
  halfOnly.measurement.linesAr.join('|'));
ok('extraction gate blocks on half-silver arrears',
  halfOnly.extraction.blocked &&
  halfOnly.extraction.reasonAr.includes('0.5 فضة'),
  halfOnly.extraction.reasonAr);
ok('policy chain names half-silver arrears',
  halfOnly.policy.lineAr.includes('0.5 فضة'),
  halfOnly.policy.lineAr);

const both = observatorySnapshot(mk(2, 98.5));
ok('measurement names gold+half-silver arrears',
  both.measurement.linesAr.some((l) => l.includes('2 ذهب و98.5 فضة')),
  both.measurement.linesAr.join('|'));
ok('extraction gate names gold+half-silver arrears',
  both.extraction.reasonAr.includes('2 ذهب و98.5 فضة'),
  both.extraction.reasonAr);

const forged = observatorySnapshot(mk(0, 150));
ok('forged remainder clamped at 99.5',
  forged.measurement.linesAr.some((l) => l.includes('99.5 فضة')) &&
  forged.extraction.reasonAr.includes('99.5 فضة'),
  forged.measurement.linesAr.join('|'));

const whole = observatorySnapshot(mk(2, 99));
ok('whole silver unchanged',
  whole.measurement.linesAr.some((l) => l.includes('2 ذهب و99 فضة')) &&
  whole.extraction.blocked,
  whole.measurement.linesAr.join('|'));

const none = observatorySnapshot(mk(0, 0));
ok('no arrears keeps gate open honestly',
  !none.extraction.blocked, none.extraction.reasonAr);
ok('observatory lines under 12 words',
  [halfOnly, both, forged, whole, none].every((o) =>
    [...o.measurement.linesAr, o.extraction.reasonAr, o.policy.lineAr]
      .every((l) => l.split('\n').every((x) => words(x) < 12))),
  [halfOnly.extraction.reasonAr, both.policy.lineAr].join('|'));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31540 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
