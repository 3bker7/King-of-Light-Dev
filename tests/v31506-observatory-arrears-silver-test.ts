// V3.1506 — advisor observatory read wage arrears as whole gold
// only: 99 silver of arrears showed «0 ذهب», the extraction gate
// stayed open claiming no arrears, and mixed arrears hid silver.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1506, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31506-observatory-arrears-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const mk = (arrears: number, unpaidSilver: number) => ({
  ...base, arrears,
  taxPolicy: { mode: 'none', percent: 0 },
  salarySystem: { ...base.salarySystem, unpaidSilver },
});

const silverOnly = observatorySnapshot(mk(0, 99));
ok('measurement names silver-only arrears',
  silverOnly.measurement.linesAr.some((l) => l.includes('99 فضة')),
  silverOnly.measurement.linesAr.join('|'));
ok('extraction gate blocks on silver-only arrears',
  silverOnly.extraction.blocked &&
  silverOnly.extraction.reasonAr.includes('99 فضة'),
  silverOnly.extraction.reasonAr);
ok('policy chain names silver-only arrears',
  silverOnly.policy.lineAr.includes('99 فضة'),
  silverOnly.policy.lineAr);

const both = observatorySnapshot(mk(2, 99));
ok('measurement names gold+silver arrears',
  both.measurement.linesAr.some((l) => l.includes('2 ذهب و99 فضة')),
  both.measurement.linesAr.join('|'));
ok('extraction gate names gold+silver arrears',
  both.extraction.reasonAr.includes('2 ذهب و99 فضة'),
  both.extraction.reasonAr);

const none = observatorySnapshot(mk(0, 0));
ok('no arrears keeps gate open honestly',
  !none.extraction.blocked, none.extraction.reasonAr);
ok('observatory lines under 12 words',
  [silverOnly, both, none].every((o) =>
    [...o.measurement.linesAr, o.extraction.reasonAr, o.policy.lineAr]
      .every((l) => l.split('\n').every((x) => words(x) < 12))),
  [silverOnly.extraction.reasonAr, both.policy.lineAr].join('|'));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
