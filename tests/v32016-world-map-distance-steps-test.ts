// V3.2016 — World-map kingdom card printed fixed plural
// «المسافة: N خطوات» for every distance: one read
// «المسافة: 1 خطوات» and two «المسافة: 2 خطوات», while
// sibling distance faces count their steps via
// stepsCountAr. The card now uses the same helper:
// «1 خطوة», «2 خطوتان», «3 خطوات», «11 خطوة».
// Display only; no distance rule or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { stepsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2016, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32016-world-map-distance-steps-test.ts'"));

const src = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('distance counted via stepsCountAr',
  src.includes('stepsCountAr(chebyshevWorldDistance(selectedKingdom, myPos))'));
ok('no fixed plural steps left', !src.includes('خطوات'));

const line = (n: number) => `المسافة: ${stepsCountAr(n)}`;
const cases: Array<[number, string]> = [
  [0, 'المسافة: 0 خطوة'],
  [1, 'المسافة: 1 خطوة'],
  [2, 'المسافة: 2 خطوتان'],
  [3, 'المسافة: 3 خطوات'],
  [11, 'المسافة: 11 خطوة'],
];
for (const [n, expected] of cases) {
  ok(`distance agrees at ${n}`, line(n) === expected, line(n));
  ok(`distance under 12 words at ${n}`, words(line(n)) < 12, line(n));
}

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32016 OK ${pass}/${pass}` : `v32016 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
