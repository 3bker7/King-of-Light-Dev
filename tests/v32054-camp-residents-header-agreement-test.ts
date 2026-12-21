// V3.2054 — population details camp line printed fixed plural
// header «سكان مخيم الوصول: 1 مواطن» (and 2), while the counted
// noun and the pronouns after it already agree (V3.2005); header
// now counted via countedVerbAr, matching counted headers
// V3.2013–V3.2053. Camp capacity is 6, so counts stay 1..6.
// Display only; no camp, housing or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationRegisteredVisibleTransitionView } from '../src/game/hudDetails';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2054, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32054-camp-residents-header-agreement-test.ts'"));

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('source header counted',
  src.includes(
    "countedVerbAr(campResidents, 'ساكن مخيم الوصول', 'ساكنا مخيم الوصول', 'سكان مخيم الوصول')"));
ok('source fixed plural header gone',
  !src.includes('`سكان مخيم الوصول: ${citizensCountAr(campResidents)}'));

const NOW = 1_700_000_000_000;
const fresh = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
const campLine = (n: number) => populationRegisteredVisibleTransitionView(
  {
    ...fresh,
    camp: {
      cubeId: null,
      residentIds: fresh.citizens.slice(0, n).map((c) => c.id),
    },
  } as GameState,
).linesAr.find((l) =>
  l.includes('مخيم الوصول') || l.includes('مفيش سكان مخيم')) ?? '';

ok('zero declared plainly',
  campLine(0).includes('مفيش سكان مخيم وصول دلوقتي'), campLine(0));
ok('one singular header',
  campLine(1) === 'ساكن مخيم الوصول: 1 مواطن.', campLine(1));
ok('two dual header',
  campLine(2) === 'ساكنا مخيم الوصول: 2 مواطنان.', campLine(2));
ok('three plural kept',
  campLine(3) === 'سكان مخيم الوصول: 3 مواطنين.', campLine(3));
ok('six plural kept at camp cap',
  campLine(6) === 'سكان مخيم الوصول: 6 مواطنين.', campLine(6));

const form = (n: number) =>
  countedVerbAr(n, 'ساكن مخيم الوصول', 'ساكنا مخيم الوصول', 'سكان مخيم الوصول');
ok('forms 1/2/3/6',
  form(1) === 'ساكن مخيم الوصول' && form(2) === 'ساكنا مخيم الوصول' &&
  form(3) === 'سكان مخيم الوصول' && form(6) === 'سكان مخيم الوصول');
ok('lines under 12 words',
  [0, 1, 2, 3, 6].every((n) => words(campLine(n)) < 12));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
