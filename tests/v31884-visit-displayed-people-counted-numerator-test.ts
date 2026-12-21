// V3.1884 — visit displayed-people notice printed the shown count
// bare («يظهر 28 من 40 مواطنًا») while the sibling clothes notice
// names the counted noun on both sides («منشور لـ2 مواطنين من
// 3 مواطنين»). Branch is reachable whenever population exceeds the
// 28-appearance visit cap. Now via existing citizensCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { citizensCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  sanitizeKingdomShape, visitTruth, MAX_PUBLISHED_APPEARANCES,
} from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1884, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v31884-visit-displayed-people-counted-numerator-test.ts'"));

for (const [n, want] of [
  [1, '1 مواطن'], [2, '2 مواطنان'],
  [3, '3 مواطنين'], [11, '11 مواطنًا'], [28, '28 مواطنًا'],
] as Array<[number, string]>) {
  ok(`citizens ${want}`, citizensCountAr(n) === want, citizensCountAr(n));
  ok(`line under 12 words ${want}`,
    words(`يظهر ${want} من 40 مواطنًا`) < 12, want);
}

const countsRaw: Record<string, number> = { house: 4, _pop: 40, _pat: 3 };
for (let r = 0; r < 12; r++) {
  countsRaw[`_o${r}`] = r >= 9 ? 7 << 9 : 0;
  countsRaw[`_s${r}`] = 0;
  countsRaw[`_f${r}`] = 0;
}
const shape = sanitizeKingdomShape({
  cells: [], counts: countsRaw, updatedAt: 1100,
});
const truth = visitTruth(shape, {
  registryPopulation: 40, registryUpdatedAt: 1000,
  patternPublished: true,
});
ok('displayed capped at 28', truth.displayedPeople === MAX_PUBLISHED_APPEARANCES,
  String(truth.displayedPeople));
ok('notice names shown citizens',
  truth.noticesAr.some((n) => n.includes('يظهر 28 مواطنًا من 40 مواطنًا')),
  truth.noticesAr.join(' | '));
ok('no bare shown count',
  !truth.noticesAr.some((n) => n.includes('يظهر 28 من')),
  truth.noticesAr.join(' | '));
ok('every notice under 12 words',
  truth.noticesAr.every((l) => words(l) < 12),
  truth.noticesAr.filter((l) => words(l) >= 12).join(' | '));

const src = readFileSync('src/game/kingdomShape.ts', 'utf8');
ok('no bare numerator source',
  !src.includes('`يظهر ${displayedPeople} من'));
ok('counted numerator source',
  src.includes('`يظهر ${citizensCountAr(displayedPeople)} من'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
