// V3.1882 — marriage-office possible-pairs denominator after «من»
// printed the nominative dual («من 2 زوجان ممكنان»), while sibling
// counted faces use the oblique dual after a preposition
// («من 2 مواطنين» V3.1877). Now via possiblePairsObjectCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import * as countNounAr from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marriageFormationView } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

const h = countNounAr as Record<string, unknown>;
const possiblePairsObjectCountAr = h.possiblePairsObjectCountAr as
  ((n: number) => string) | undefined;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1882, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31882-marriage-pairs-oblique-denominator-test.ts'"));

for (const [n, want] of [
  [1, '1 زوج ممكن'], [2, '2 زوجين ممكنين'],
  [3, '3 أزواج ممكنة'], [11, '11 زوجًا ممكنًا'],
] as Array<[number, string]>) {
  ok(`possible pairs oblique ${want}`,
    possiblePairsObjectCountAr?.(n) === want,
    String(possiblePairsObjectCountAr?.(n)));
  ok(`line under 12 words ${want}`,
    words(`لهما شريك ممكن 2 مواطنان من ${want}.`) < 12, want);
}

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = marriageFormationView(state.citizens, state.totalMonths, state.cubes);
ok('no nominative dual denominator live',
  !view.linesAr.join('\n').includes('من 2 زوجان ممكنان'),
  view.linesAr.join(' | '));
ok('every line under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join(' | '));

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('no nominative denominator source',
  !src.includes('من ${possiblePairsCountAr(possiblePairs)}'));
ok('oblique denominator source',
  src.includes('من ${possiblePairsObjectCountAr(possiblePairs)}'));

for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
