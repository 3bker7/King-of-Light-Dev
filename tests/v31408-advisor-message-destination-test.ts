// V3.1408 — advisor steps: reason words read `degraded` while
// the button opens `idleCubeId` (first idle). With an unstaffed
// building listed before a maintenance-stopped one, the words
// said «واقف صيانة» but the button opened the unstaffed one —
// same defect fixed for the school in V3.1407, still live for
// food source, clinic, shop and clothing shop.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  advisorClinicState, advisorClothingShopState, advisorShopState,
  foodSourceState,
} from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1408, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31408-advisor-message-destination-test.ts'"));

const cube = (patch: Partial<Cube>): Cube => ({
  id: 0, row: 0, col: 0, owner: 'player', themeId: null,
  secondThemeId: null, naturalFeature: null, degraded: false,
  privateOwnerId: null, builtAt: 1, secondBuiltAt: 1, ...patch,
} as Cube);

// No citizens: nobody staffs anything.
const cases = [
  ['food', 'farm', (cs: Cube[]) => foodSourceState(cs, 0, [])],
  ['clinic', 'clinic', (cs: Cube[]) => advisorClinicState(cs, [], 0)],
  ['shop', 'shop', (cs: Cube[]) => advisorShopState(cs, [], 0)],
  ['clothing', 'clothing_shop',
    (cs: Cube[]) => advisorClothingShopState(cs, [], 0)],
] as const;

for (const [name, theme, state] of cases) {
  const unstaffed = cube({ id: 10, themeId: theme as ThemeId });
  const stopped = cube({ id: 20, themeId: theme as ThemeId, degraded: true });
  for (const [order, cubes] of [
    ['unstaffed first', [unstaffed, stopped]],
    ['stopped first', [stopped, unstaffed]],
  ] as const) {
    const st = state([...cubes]);
    ok(`${name} ${order}: degraded named`,
      st.degraded && !st.working, JSON.stringify(st));
    ok(`${name} ${order}: destination is the stopped one`,
      st.idleCubeId === 20, JSON.stringify(st));
  }
  const alone = state([unstaffed]);
  ok(`${name} unstaffed alone: not degraded, opens itself`,
    !alone.degraded && alone.idleCubeId === 10, JSON.stringify(alone));
  const stoppedHalf = cube({
    id: 30, secondThemeId: theme as ThemeId, degraded: true,
  });
  const half = state([unstaffed, stoppedHalf]);
  ok(`${name} stopped in second half: destination is it`,
    half.degraded && half.idleCubeId === 30, JSON.stringify(half));
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
