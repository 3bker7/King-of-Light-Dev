// V3.1502 — arrears faces hid silver-only wage arrears: the
// inspector warning and the satisfaction arrears row read whole
// gold only, so 99 silver of arrears showed nowhere, and the
// inspector still claimed a stale «سقف الرضا 50%» while the real
// penalty is gradual, capped at ARREARS_PENALTY_MAX points.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const under12 = (s: string) => s.split('\n').every((p) => words(p) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1502, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31502-arrears-silver-faces-test.ts'"));

function arrearsRow(arrears: number, unpaidSilver: number): any {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.arrears = arrears;
  s.salarySystem = { ...s.salarySystem, unpaidSilver };
  return satisfactionReasons(s).find((r: any) => r.id === 'arrears');
}

const silverOnly = arrearsRow(0, 99);
ok('silver-only arrears row exists', !!silverOnly, JSON.stringify(silverOnly));
ok('silver-only arrears named', !!silverOnly && silverOnly.reasonAr.includes('99 فضة'),
  silverOnly?.reasonAr);
ok('silver-only lines under 12', !!silverOnly && under12(silverOnly.reasonAr));

const both = arrearsRow(2, 99);
ok('gold+silver arrears named exactly',
  !!both && both.reasonAr.includes('2 ذهب و99 فضة'), both?.reasonAr);
ok('gold+silver lines under 12', !!both && under12(both.reasonAr));

const none = arrearsRow(0, 0);
ok('no arrears stays silent', !none, JSON.stringify(none));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector reads unpaidSilver', inspector.includes('unpaidSilver'));
ok('inspector stale 50% cap gone', !inspector.includes('سقف الرضا 50%'));

// 60-tick simulation stays sound.
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
