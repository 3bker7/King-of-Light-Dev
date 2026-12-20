// V3.1529 — stars/trust floored arrears silver, so 0.5 silver
// arrears alone showed «لا متأخرات», deducted nothing, and mixed
// arrears hid the half, while arrears silver settles in
// half-silver steps and other faces name it exactly.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { kingdomStars, starsTrustInfluenceView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1529, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31529-stars-arrears-half-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const mk = (arrears: number, unpaidSilver: number) => ({
  ...base, reputation: 100, arrears,
  salarySystem: { ...base.salarySystem, unpaidSilver },
});
const stability = (s: any) =>
  kingdomStars(s).aspects.find((a) => a.id === 'stability')!;

const none = stability(mk(0, 0));
const halfOnly = stability(mk(0, 0.5));
ok('half-silver arrears deduct from trust', halfOnly.value < none.value,
  `half=${halfOnly.value} none=${none.value}`);
ok('half-silver arrears named, not denied',
  halfOnly.detailAr.includes('0.5 فضة') &&
  !halfOnly.detailAr.includes('لا متأخرات'),
  halfOnly.detailAr);

const mixed = stability(mk(2, 98.5));
ok('mixed arrears named with half',
  mixed.detailAr.includes('2 ذهب و98.5 فضة'), mixed.detailAr);

const forged = stability(mk(0, 5000));
ok('forged silver clamped at 99.5',
  forged.detailAr.includes('99.5 فضة'), forged.detailAr);

ok('no arrears keeps honest line',
  none.detailAr.includes('لا متأخرات'), none.detailAr);
ok('stability lines under 12 words',
  [halfOnly, mixed, forged].every((a) =>
    a.detailAr.split('\n').every((l) => words(l) < 12)),
  [halfOnly.detailAr, mixed.detailAr, forged.detailAr].join('|'));

const view = starsTrustInfluenceView(mk(0, 0.5));
ok('trust view names half-silver arrears',
  view.linesAr.some((l) => l.includes('0.5 فضة')),
  view.linesAr.join('|'));
ok('trust view lines under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join('|'));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31529 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
