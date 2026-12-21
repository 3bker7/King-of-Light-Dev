// V3.1818 — arrival-camp card printed a bare count with a fixed
// plural verb («2 من شعبك بلا بيت ينتظرون») while sibling faces
// name the counted noun and agree the verb. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { arrivalCampCardLinesAr } from '../src/game/arrivalCamp';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1818, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31818-arrival-camp-counted-noun-test.ts'"));

for (const [n, line] of [
  [2, '2 مواطنان من شعبك بلا بيت ينتظران في المخيم.'],
  [3, '3 مواطنين من شعبك بلا بيت ينتظرون في المخيم.'],
  [11, '11 مواطنًا من شعبك بلا بيت ينتظر في المخيم.'],
] as const) {
  const lines = arrivalCampCardLinesAr(n, []);
  ok(`camp line names citizens and agrees verb ${n}`,
    lines.includes(line), lines.join(' | '));
  ok(`camp lines under 12 words ${n}`,
    lines.every((l) => words(l) < 12), lines.join(' | '));
}
ok('one family wording unchanged',
  arrivalCampCardLinesAr(1, []).some((l) =>
    l === 'أسرة واحدة بلا بيت تنتظر في المخيم.'));

const src = readFileSync('src/game/arrivalCamp.ts', 'utf8');
ok('no bare camp count', !src.includes('${residentCount} من شعبك'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
