// V3.1925 — Province panel header printed the province count with
// a fixed singular («2 ولاية», «3 ولاية», «11 ولاية») while sibling
// counted faces use countedNounAr forms. Name provincesCountAr in
// the header. Display only; no province or frozen-economy number
// changed.
import { readFileSync } from 'node:fs';
import * as cn from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1925, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31925-province-header-count-test.ts'"));

const provincesCountAr = (cn as Record<string, unknown>).provincesCountAr as
  ((n: number) => string) | undefined;
ok('provincesCountAr exists', typeof provincesCountAr === 'function');
for (const [n, expected] of [
  [1, '1 ولاية'],
  [2, '2 ولايتان'],
  [3, '3 ولايات'],
  [11, '11 ولاية'],
] as const) {
  const got = provincesCountAr ? provincesCountAr(n) : '(missing)';
  ok(`province count form (${expected})`, got === expected, got);
  ok(`province count under 12 words (${expected})`, words(expected) < 12);
}

const panel = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('header names counted provinces',
  panel.includes('{provincesCountAr(sortedProvinces.length)}'));
ok('no bare province header count',
  !panel.includes('{sortedProvinces.length} ولاية'));

let g = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) g = gameReducer(g, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(g.gold) && g.population >= 0,
  `${g.gold}/${g.population}`);

console.log(fail === 0 ? `v31925 OK ${pass}/${pass}` : `v31925 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
