// V3.1879 — adults denominator after «من» printed the nominative
// dual («1 مواطن من 2 بالغان») in HUD employment details and the
// nobles-revolt line, while sibling counted faces use the oblique
// dual after a preposition («من 2 مواطنين» V3.1877). Now via new
// adultsObjectCountAr: «من 2 بالغين», «3 بالغين», «11 بالغًا».
// Display only.
import { readFileSync } from 'node:fs';
import * as countNounAr from '../src/game/countNounAr';
const adultsObjectCountAr =
  (countNounAr as Record<string, unknown>).adultsObjectCountAr as
    ((n: number) => string) | undefined;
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1879, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31879-adults-oblique-denominator-test.ts'"));

for (const [n, want] of [
  [1, '1 بالغ'], [2, '2 بالغين'], [3, '3 بالغين'], [11, '11 بالغًا'],
] as Array<[number, string]>) {
  ok(`adults oblique ${want}`, adultsObjectCountAr?.(n) === want,
    String(adultsObjectCountAr?.(n)));
  ok(`line under 12 words ${want}`,
    words(`1 مواطن من ${want} يعمل.`) < 12, want);
}

const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no nominative adults denominator in hud',
  !hud.includes('من ${adultsCountAr(employment.workingAge)}'));
ok('oblique adults denominator in hud',
  hud.includes('من ${adultsObjectCountAr(employment.workingAge)}'));
const lore = readFileSync('src/game/ingobiaLore.ts', 'utf8');
ok('no nominative adults denominator in lore',
  !lore.includes('من ${adultsCountAr(adults.length)}'));
ok('oblique adults denominator in lore',
  lore.includes('من ${adultsObjectCountAr(adults.length)}'));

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
