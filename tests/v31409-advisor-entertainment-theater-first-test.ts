// V3.1409 — advisor entertainment step keys on the missing
// theater (V3.1335: a staffed cafe alone leaves entertainment
// at 55 < 60), but advisorEntertainmentState opened the first
// idle venue of any type. A crewless cafe listed before a
// maintenance-stopped theater made the step say «بلا طاقم» and
// open the cafe, while the stopped theater — the missing type
// worth +30 — was never named; the satisfaction cause already
// prefers theater > restaurant > cafe among idle venues
// (V3.1397). One venue, one truth: the idle theater is named
// and opened first, degraded words match its state.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorEntertainmentState } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1409, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v31409-advisor-entertainment-theater-first-test.ts'"));

const cube = (patch: Partial<Cube>): Cube => ({
  id: 0, row: 0, col: 0, owner: 'player', themeId: null,
  secondThemeId: null, naturalFeature: null, degraded: false,
  privateOwnerId: null, builtAt: 1, secondBuiltAt: 1, ...patch,
} as Cube);

// No citizens: nobody staffs anything.
const cafe = cube({ id: 10, themeId: 'cafe' as ThemeId });
const restaurant = cube({ id: 15, themeId: 'restaurant' as ThemeId });
const stoppedTheater = cube({
  id: 20, themeId: 'theater' as ThemeId, degraded: true,
});
const crewlessTheater = cube({ id: 20, themeId: 'theater' as ThemeId });
const stoppedCafe = cube({
  id: 10, themeId: 'cafe' as ThemeId, degraded: true,
});

for (const [order, cubes] of [
  ['cafe first', [cafe, stoppedTheater]],
  ['theater first', [stoppedTheater, cafe]],
] as const) {
  const st = advisorEntertainmentState([...cubes], [], 0);
  ok(`${order}: stopped theater named degraded`,
    st.degraded && !st.working, JSON.stringify(st));
  ok(`${order}: destination is the stopped theater`,
    st.idleCubeId === 20, JSON.stringify(st));
}

// Degraded cafe first must not hide the crewless theater: the
// theater is the missing type the step keys on.
const mixed = advisorEntertainmentState([stoppedCafe, crewlessTheater], [], 0);
ok('stopped cafe + crewless theater: theater opened, not degraded',
  !mixed.degraded && mixed.idleCubeId === 20, JSON.stringify(mixed));

// Restaurant outranks cafe when no theater stands (same order
// as the satisfaction cause).
const noTheater = advisorEntertainmentState([cafe, restaurant], [], 0);
ok('no theater: restaurant before cafe',
  !noTheater.degraded && noTheater.idleCubeId === 15,
  JSON.stringify(noTheater));

// Cafe alone still opens itself; stopped theater in second half.
const alone = advisorEntertainmentState([cafe], [], 0);
ok('cafe alone opens itself',
  !alone.degraded && alone.idleCubeId === 10, JSON.stringify(alone));
const half = advisorEntertainmentState([
  cafe,
  cube({ id: 30, secondThemeId: 'theater' as ThemeId, degraded: true }),
], [], 0);
ok('stopped theater in second half: destination is it',
  half.degraded && half.idleCubeId === 30, JSON.stringify(half));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
