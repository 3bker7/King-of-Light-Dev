// V3.1456 — dismissing the advisor pill silences that step for
// its month (V3.1453) and the dismissal persists (V3.1454), but
// only ONE dismissal was kept: dismissing a second step in the
// same month overwrote the first, so when the first shortage
// derived again it nagged the player who already pressed ✕ on
// it that month. Dismissals are now a validated set for the
// month; a new month still alerts again, a forged entry still
// cannot silence a step, and the old single-key save still loads.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1456, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31456-advisor-pill-dismissal-set-test.ts'"));

const parseSet = advisor.parseAdvisorPillDismissalKeys;
const add = advisor.addAdvisorPillDismissal;
ok('dismissal set helpers exist',
  typeof parseSet === 'function' && typeof add === 'function');

if (typeof parseSet === 'function' && typeof add === 'function') {
  // The defect: two dismissals in one month, both stay silent.
  let keys = add([], 3, 'housing');
  keys = add(keys, 3, 'water');
  ok('second dismissal keeps the first silent',
    advisor.advisorPillDismissed(keys, 3, 'housing') === true &&
    advisor.advisorPillDismissed(keys, 3, 'water') === true,
    JSON.stringify(keys));
  ok('undismissed step still alerts',
    advisor.advisorPillDismissed(keys, 3, 'food_source') === false);
  ok('both dismissals expire next month',
    advisor.advisorPillDismissed(keys, 4, 'housing') === false &&
    advisor.advisorPillDismissed(keys, 4, 'water') === false);
  // Reload: the saved set round-trips.
  const reloaded = parseSet(JSON.stringify(keys));
  ok('saved set survives reload',
    advisor.advisorPillDismissed(reloaded, 3, 'housing') === true &&
    advisor.advisorPillDismissed(reloaded, 3, 'water') === true);
  // The pre-V3.1456 single-key save still loads.
  ok('legacy single key still loads',
    advisor.advisorPillDismissed(parseSet('3:water'), 3, 'water') === true);
  // Forged entries cannot silence a step.
  const forged = parseSet(JSON.stringify(['3:not_a_step', '-1:water', 'x:water', 42, '3:clinic']));
  ok('forged entries dropped, real kept',
    advisor.advisorPillDismissed(forged, 3, 'water') === false &&
    advisor.advisorPillDismissed(forged, 3, 'clinic') === true,
    JSON.stringify(forged));
  ok('garbage loads as empty set',
    Array.isArray(parseSet('not json')) && parseSet('not json').length === 0 &&
    parseSet(null).length === 0 && parseSet('').length === 0);
  // Dismissing again in a new month prunes the dead month.
  const next = add(keys, 4, 'housing');
  ok('new month dismissal prunes old month',
    next.every((k: string) => k.startsWith('4:')) &&
    advisor.advisorPillDismissed(next, 4, 'housing') === true,
    JSON.stringify(next));
  // No duplicates.
  ok('repeat dismissal does not duplicate',
    add(keys, 3, 'housing').length === keys.length);
}

const app = readFileSync('src/App.tsx', 'utf8');
ok('App loads the dismissal set',
  app.includes('parseAdvisorPillDismissalKeys('));
ok('App adds to the set on ✕',
  app.includes('addAdvisorPillDismissal(') &&
  /localStorage\.setItem\(ADVISOR_PILL_DISMISSAL_STORAGE_KEY/.test(app));
ok('new reign clears the dismissal set',
  /localStorage\.removeItem\(ADVISOR_PILL_DISMISSAL_STORAGE_KEY\)/.test(app) &&
  app.includes('setDismissedPillKeys([])'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
