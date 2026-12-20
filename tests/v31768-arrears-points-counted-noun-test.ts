// V3.1768 — arrears satisfaction face printed a fixed counted
// noun («بتخصم 2 نقاط», «أقصى خصم 30 نقاط»); the deducted
// amount takes the object dual and 11-99 the singular.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1768, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31768-arrears-points-counted-noun-test.ts'"));

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const arrearsOf = (arrears: number) =>
  satisfactionReasons({ ...fresh, arrears, population: 8 })
    .find((r) => r.id === 'arrears');

// penalty = round(arrears / 8 * 8), capped at 30.
for (const [arrears, want] of [
  [1, '1 نقطة'], [2, '2 نقطتين'], [3, '3 نقاط'],
  [11, '11 نقطة'], [100, '30 نقطة'],
] as const) {
  const row = arrearsOf(arrears);
  ok(`arrears ${arrears} penalty counted noun`,
    !!row && row.reasonAr.includes(`بتخصم ${want} من الرضا`),
    row?.reasonAr ?? 'missing arrears row');
  ok(`arrears ${arrears} cap counted noun`,
    !!row && row.reasonAr.includes('أقصى خصم 30 نقطة.'),
    row?.reasonAr ?? 'missing arrears row');
  ok(`arrears ${arrears} lines under 12 words`,
    !!row && row.reasonAr.split('\n').every((l) => words(l) < 12),
    row?.reasonAr ?? 'missing arrears row');
}

const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no fixed arrears points counted noun in source',
  !hud.includes('${penalty} نقاط')
    && !hud.includes('${ARREARS_PENALTY_MAX} نقاط'));

let t: any = fresh;
for (let i = 0; i < 60; i++) {
  t = gameReducer(t, { type: 'TICK' }) as any;
}
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
