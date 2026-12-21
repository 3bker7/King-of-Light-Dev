// V3.1878 — material-card covered-types denominator after «من»
// printed the nominative dual («المغطى 2 نوعان من 2 نوعان»)
// while sibling counted faces use the oblique dual after a
// preposition («من 2 مواطنين» V3.1877). Now via new
// typesObjectCountAr: «من 2 نوعين», «3 أنواع», «11 نوعًا».
// Display only.
import { readFileSync } from 'node:fs';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1878, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31878-types-oblique-denominator-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const viewAt = (wood: number, stone: number) =>
  materialRequirementsView({
    themeId: 'bakery', level: 1,
    warehouse: { ...fresh.warehouse, wood, stone },
    gold: 10, prices: fresh.prices, cubes: fresh.cubes,
  });

// Bakery needs wood 2 + stone 2: covered types 0 / 1 / 2 of 2.
for (const [wood, stone, want] of [
  [0, 0, 'المغطى 0 نوع من 2 نوعين.'],
  [2, 0, 'المغطى 1 نوع من 2 نوعين.'],
  [2, 2, 'المغطى 2 نوعان من 2 نوعين.'],
] as Array<[number, number, string]>) {
  const view = viewAt(wood, stone);
  ok(`covered line ${want}`, view.linesAr.some((l) => l === want),
    view.linesAr.join(' | '));
  ok(`covered line under 12 words ${want}`, words(want) < 12, want);
}

const src = readFileSync('src/game/materialRequirements.ts', 'utf8');
ok('no nominative types denominator',
  !src.includes('من ${typesCountAr(entries.length)}'));
ok('oblique types denominator',
  src.includes('من ${typesObjectCountAr(entries.length)}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
