// V3.2014 — Inspector hotel header printed fixed plural
// «المستأجرون هنا» for every tenant count: one read
// «المستأجرون هنا: 1 مستأجر» and two «المستأجرون هنا:
// 2 مستأجران», while sibling counted headers agree with
// their count (V3.2013). The header noun now agrees via
// countedVerbAr: «المستأجر هنا» at one and eleven, dual at
// two, plural kept at zero and three. Display only; no
// hotel rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { countedVerbAr, tenantsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2014, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32014-hotel-tenants-header-agreement-test.ts'"));

const src = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('header noun agrees via countedVerbAr',
  src.includes("countedVerbAr(count, 'المستأجر', 'المستأجران', 'المستأجرون')"));
ok('no fixed plural header left',
  !src.includes('المستأجرون هنا: {tenantsCountAr(count)}'));
ok('zero still said plainly',
  src.includes('مفيش مستأجرين ساكنين هنا دلوقتي — صفر.'));

const header = (n: number) =>
  `${countedVerbAr(n, 'المستأجر', 'المستأجران', 'المستأجرون')} هنا: ${tenantsCountAr(n)}`;
const cases: Array<[number, string]> = [
  [0, 'المستأجرون هنا: 0 مستأجر'],
  [1, 'المستأجر هنا: 1 مستأجر'],
  [2, 'المستأجران هنا: 2 مستأجران'],
  [3, 'المستأجرون هنا: 3 مستأجرين'],
  [11, 'المستأجر هنا: 11 مستأجرًا'],
];
for (const [n, expected] of cases) {
  ok(`header agrees at ${n}`, header(n) === expected, header(n));
  ok(`header under 12 words at ${n}`, words(header(n)) < 12, header(n));
}

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32014 OK ${pass}/${pass}` : `v32014 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
