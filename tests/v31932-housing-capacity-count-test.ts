// V3.1932 — housing capacity lines named the counted noun in the
// standing-house branch («كل بيت يسع 5 مواطنين») but not in its
// siblings: the zero-house line printed a bare capacity
// («البيت الواحد يسع 5 إقامة دائمة.») and the per-land line a
// bare Arabic-Indic total («لو فيها بيتين تسع ١٠ معًا.»).
// Both now name citizens via citizensCountAr (V3.1689 family).
// Display only; HOUSE_CAPACITY and no frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { HOUSE_CAPACITY } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1932, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31932-housing-capacity-count-test.ts'"));
ok('house capacity number unchanged', HOUSE_CAPACITY === 5,
  String(HOUSE_CAPACITY));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12));
const TM = fresh.totalMonths;

// Zero built houses: the per-house capacity line must name citizens.
const noHouses = fresh.cubes.map((c) => ({
  ...c,
  themeId: c.themeId === 'house' ? null : c.themeId,
  secondThemeId: c.secondThemeId === 'house' ? null : c.secondThemeId,
}));
const zeroView = housingCapacityView(fresh.citizens, noHouses, TM);
ok('zero houses branch reached', zeroView.houseUnits === 0,
  String(zeroView.houseUnits));
ok('zero-house capacity names citizens',
  zeroView.linesAr.includes('البيت الواحد يسع 5 مواطنين دائمًا.'),
  JSON.stringify(zeroView.linesAr.slice(0, 3)));
ok('no bare capacity left in zero-house lines',
  !zeroView.linesAr.some((l) => l.includes('يسع 5 إقامة')),
  JSON.stringify(zeroView.linesAr.slice(0, 3)));

// Standing houses: per-land two-house total names citizens too.
const view = housingCapacityView(fresh.citizens, fresh.cubes, TM);
ok('two-house land total names citizens',
  view.linesAr.includes('لو فيها بيتين تسع 10 مواطنين معًا.'),
  JSON.stringify(view.linesAr.slice(0, 6)));
ok('no bare Arabic-Indic total left',
  !view.linesAr.some((l) => l.includes('تسع ١٠')),
  JSON.stringify(view.linesAr.slice(0, 6)));
ok('standing sibling still names citizens',
  view.linesAr.some((l) => l.includes('كل بيت يسع 5 مواطنين')),
  JSON.stringify(view.linesAr.slice(0, 3)));
ok('capacity lines under 12 words',
  [...zeroView.linesAr, ...view.linesAr]
    .filter((l) => l.includes('يسع') || l.includes('تسع'))
    .every((l) => l.split('\n').every((p) => words(p) < 12)),
  JSON.stringify(view.linesAr));

const src = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('source derives both capacities from the constant',
  src.includes('citizensCountAr(HOUSE_CAPACITY)')
    && src.includes('citizensCountAr(2 * HOUSE_CAPACITY)'),
  'derived capacity missing');
ok('no bare capacity template left in source',
  !src.includes('يسع ${HOUSE_CAPACITY} إقامة')
    && !src.includes('تسع ١٠ معًا'),
  'bare capacity template left');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31932 OK ${pass}/${pass}` : `v31932 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
