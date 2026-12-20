// V3.1407 — advisor school step: the reason came from
// school.degraded while the button opened school.idleCubeId.
// With a teacherless school listed before a maintenance-stopped
// one, the words said «واقفة صيانة» but the button opened the
// teacherless school. Message and destination must name the
// same school in both orders (ChatGPT audit, confirmed in code).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorSchoolState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1407, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31407-advisor-school-message-destination-test.ts'"));

const cube = (patch: Partial<Cube>): Cube => ({
  id: 0, row: 0, col: 0, owner: 'player', themeId: null,
  secondThemeId: null, naturalFeature: null, degraded: false,
  privateOwnerId: null, builtAt: 1, secondBuiltAt: 1, ...patch,
} as Cube);
const teacherless = cube({ id: 10, themeId: 'school' as ThemeId });
const stopped = cube({ id: 20, themeId: 'school' as ThemeId, degraded: true });

// No citizens: nobody staffs either school.
for (const [name, cubes] of [
  ['teacherless first', [teacherless, stopped]],
  ['stopped first', [stopped, teacherless]],
] as const) {
  const st = advisorSchoolState(cubes, [], 0);
  ok(`${name}: degraded named`, st.degraded && !st.working, JSON.stringify(st));
  ok(`${name}: destination is the stopped school`,
    st.idleCubeId === 20, JSON.stringify(st));
}

// Teacherless alone: honest no-teacher destination, no maintenance claim.
const alone = advisorSchoolState([teacherless], [], 0);
ok('teacherless alone: not degraded, opens itself',
  !alone.degraded && alone.idleCubeId === 10, JSON.stringify(alone));

// The step (advisor.ts) reads only degraded + idleCubeId, so the
// state contract is the player contract: degraded words must
// point at a degraded cube, in either cube order, either half.
const stoppedHalf = cube({ id: 30, secondThemeId: 'school' as ThemeId, degraded: true });
const halfState = advisorSchoolState([teacherless, stoppedHalf], [], 0);
ok('stopped school in second half: destination is it',
  halfState.degraded && halfState.idleCubeId === 30, JSON.stringify(halfState));
void deriveFirstStep;

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
