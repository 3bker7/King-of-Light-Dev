// V3.1505 — stars/trust read wage arrears as whole gold only:
// 99 silver of arrears showed «لا متأخرات», deducted nothing from
// earned trust, and mixed arrears hid the silver.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1505, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31505-stars-arrears-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const mk = (arrears: number, unpaidSilver: number) => ({
  ...base, reputation: 100, arrears,
  salarySystem: { ...base.salarySystem, unpaidSilver },
});
const stability = (s: any) =>
  kingdomStars(s).aspects.find((a) => a.id === 'stability')!;

const none = stability(mk(0, 0));
const silverOnly = stability(mk(0, 99));
ok('silver-only arrears deduct from trust', silverOnly.value < none.value,
  `silver=${silverOnly.value} none=${none.value}`);
ok('silver-only arrears named, not denied',
  silverOnly.detailAr.includes('99 فضة') &&
  !silverOnly.detailAr.includes('لا متأخرات'),
  silverOnly.detailAr);

const both = stability(mk(2, 99));
ok('gold+silver arrears named exactly',
  both.detailAr.includes('2 ذهب و99 فضة'), both.detailAr);
ok('stability lines under 12 words',
  [silverOnly, both].every((a) =>
    a.detailAr.split('\n').every((l) => words(l) < 12)),
  [silverOnly.detailAr, both.detailAr].join('|'));
ok('no arrears keeps honest line',
  none.detailAr.includes('لا متأخرات'), none.detailAr);

const view = starsTrustInfluenceView(mk(0, 99));
ok('trust view names silver arrears',
  view.linesAr.some((l) => l.includes('99 فضة')),
  view.linesAr.join('|'));
ok('trust view lines under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join('|'));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
