// V3.2022 — the civil-registry housing line agreed by count
// only: one roofless woman read «وده محتاج بيت» and roofless
// women read «ودول محتاجين بيوت» (masculine singular/plural),
// because theyNeedHomesAr never sees gender. Both branches are
// now gender-neutral wording «والبيت غير متوفر بعد» /
// «والبيوت غير متوفرة بعد», matching the neutral dual
// (V3.2017). Display only; no housing rule, citizen logic
// or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { theyNeedHomesAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2022, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32022-homeless-neutral-test.ts'"));

const cases: Array<[number, string]> = [
  [1, 'والبيت غير متوفر بعد'],
  [2, 'والسكن غير متوفر لهما'],
  [3, 'والبيوت غير متوفرة بعد'],
  [11, 'والبيوت غير متوفرة بعد'],
];
for (const [n, expected] of cases) {
  ok(`housing phrase at ${n}`, theyNeedHomesAr(n) === expected,
    theyNeedHomesAr(n));
  ok(`housing phrase under 12 words at ${n}`,
    words(theyNeedHomesAr(n)) < 12, theyNeedHomesAr(n));
}
ok('no masculine singular left at one',
  !theyNeedHomesAr(1).includes('محتاج'));
ok('no masculine plural left at three',
  !theyNeedHomesAr(3).includes('محتاجين'));

const src = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('no masculine singular in source', !src.includes("'وده محتاج بيت'"));
ok('no masculine plural in source', !src.includes("'ودول محتاجين بيوت'"));
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('registry line still uses theyNeedHomesAr',
  hud.includes('${theyNeedHomesAr(homeless)}'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32022 OK ${pass}/${pass}` : `v32022 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
