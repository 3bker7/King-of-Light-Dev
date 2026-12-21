// V3.2050 — civil-registry people-names heading printed fixed
// plural header «أسماء الناس (1 مواطن)», «(2 مواطنان)» and
// «(11 مواطنًا)» while the counted noun itself agrees and the
// sibling families heading was counted in V3.2035; header now
// counted via countedVerbAr, matching counted headers
// V3.2013–V3.2049. Display only; no registry rule or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizensCountAr, countedVerbAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2050, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32050-registry-names-heading-agreement-test.ts'"));

const src = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('source names header counted',
  src.includes(
    "countedVerbAr(shown.length, 'اسم الناس', 'اسما الناس', 'أسماء الناس')"));
ok('source fixed plural names gone',
  !src.includes('أسماء الناس (${citizensCountAr(shown.length)})'));

const heading = (n: number) =>
  `السجل المدني — ${countedVerbAr(n, 'اسم الناس', 'اسما الناس', 'أسماء الناس')} (${citizensCountAr(n)})`;

ok('names 0 plural kept',
  heading(0) === 'السجل المدني — أسماء الناس (0 مواطن)', heading(0));
ok('names 1 singular',
  heading(1) === 'السجل المدني — اسم الناس (1 مواطن)', heading(1));
ok('names 2 dual',
  heading(2) === 'السجل المدني — اسما الناس (2 مواطنان)', heading(2));
ok('names 3 plural kept',
  heading(3) === 'السجل المدني — أسماء الناس (3 مواطنين)', heading(3));
ok('names 11 singular',
  heading(11) === 'السجل المدني — اسم الناس (11 مواطنًا)', heading(11));
ok('lines under 12 words',
  [0, 1, 2, 3, 11].every((n) => words(heading(n)) < 12));

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
