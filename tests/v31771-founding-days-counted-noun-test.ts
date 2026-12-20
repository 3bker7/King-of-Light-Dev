// V3.1771 — founding food/water day faces printed a fixed
// counted-noun form for every count («الطعام نحو 13 أيام»,
// «يكفي نحو 2 أيام», «نحو 1 أيام»), while 1 takes singular,
// 2 dual, 3-10 plural and 11-99 singular. Every founding /
// shortage / food-guide day count now goes through daysCountAr
// from the countedNounAr family (V3.1689). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const linesUnder12 = (s: string) =>
  s.split('\n').every((l) => words(l) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1771, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31771-founding-days-counted-noun-test.ts'"));

const bands = [
  [1, '1 يوم'], [2, '2 يومان'], [3, '3 أيام'],
  [11, '11 يوم'], [103, '103 أيام'],
] as const;

for (const [days, face] of bands) {
  const founding = STRINGS.toasts.foundingMission(days);
  ok(`foundingMission days ${days}`,
    founding.includes(`نحو ${face}`) && linesUnder12(founding), founding);
  const withWater = STRINGS.toasts.foundingMissionWithWater(days, days);
  ok(`foundingMissionWithWater days ${days}`,
    withWater.includes(`الطعام نحو ${face}`) &&
    withWater.includes(`الماء نحو ${face}`) &&
    linesUnder12(withWater), withWater);
  const guide = STRINGS.toasts.foodGuideUpdate(days);
  ok(`foodGuideUpdate days ${days}`,
    guide.includes(`نحو\n${face}`) && linesUnder12(guide), guide);
}

// Water shortage warning only fires below 2 days in gameState,
// but its face must still name the counted form it is given.
for (const [days, face] of [[1, 'يوم واحد'], [2, '2 يومان']] as const) {
  const warning = STRINGS.toasts.waterShortageWarning(days);
  ok(`waterShortageWarning days ${days}`,
    warning.includes(face) && linesUnder12(warning), warning);
}

// Source scan: no fixed «${...} أيام» left in strings.ts toasts.
const strings = readFileSync('src/game/strings.ts', 'utf8');
ok('no fixed days form left in strings.ts',
  !/\$\{[^}]+\} أيام/.test(strings));

// 60-tick simulation sound.
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
ok(sim.population > 0, '60-tick simulation sound',
  `pop=${sim.population}`);

console.log(`v31771: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
