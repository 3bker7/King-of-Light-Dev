// V3.1454 — dismissing the advisor pill silences that step for
// its month (V3.1453), but the dismissal lived only in App
// memory: reloading inside the same month brought the dismissed
// step straight back, nagging the player who already pressed ✕.
// The dismissal key now persists (presentation state, like the
// tutorial progress), is validated on load so a forged value
// cannot silence a step, and a new reign clears it so the new
// king still gets first-month guidance.
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');
const advisor: any = await import('../src/game/advisor');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1454, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31454-advisor-pill-dismissal-persistence-test.ts'"));

const parse = advisor.parseAdvisorPillDismissalKey;
ok('dismissal persistence helpers exist',
  typeof parse === 'function' &&
  typeof advisor.ADVISOR_PILL_DISMISSAL_STORAGE_KEY === 'string');

if (typeof parse === 'function') {
  const k = advisor.advisorPillDismissalKey(3, 'water');
  ok('saved dismissal survives reload in its month',
    advisor.advisorPillDismissed(parse(k), 3, 'water') === true);
  ok('saved dismissal still expires next month',
    advisor.advisorPillDismissed(parse(k), 4, 'water') === false);
  ok('forged step id is dropped', parse('3:not_a_step') === null);
  ok('forged month is dropped', parse('-1:water') === null &&
    parse('x:water') === null && parse('3.5:water') === null);
  ok('empty/garbage is dropped', parse(null) === null &&
    parse('') === null && parse(42) === null && parse('water') === null);
}

const app = readFileSync('src/App.tsx', 'utf8');
ok('App loads the saved dismissal',
  app.includes('ADVISOR_PILL_DISMISSAL_STORAGE_KEY') &&
  app.includes('parseAdvisorPillDismissalKeys('));
ok('App saves the dismissal on ✕',
  /localStorage\.setItem\(ADVISOR_PILL_DISMISSAL_STORAGE_KEY/.test(app));
ok('new reign clears the saved dismissal',
  /localStorage\.removeItem\(ADVISOR_PILL_DISMISSAL_STORAGE_KEY\)/.test(app) &&
  app.includes('setDismissedPillKeys([])'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
