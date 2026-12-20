// V3.1453 — the paid advisor's face promises «ينبّه ويجهّز» and
// the 5-gold salary is deducted every month, but dismissing the
// advice pill hid that step id for the whole session: the same
// step next month never alerted again while the salary kept
// being taken. Pressing the remedy button also dismissed the
// pill before the step was done, so cancelling the prepared
// build left no pill to return to. Dismissal is now scoped to
// the month it was pressed in, and only the ✕ dismisses.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1453, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31453-advisor-pill-dismissal-test.ts'"));

const key = advisor.advisorPillDismissalKey;
const dismissed = advisor.advisorPillDismissed;
ok('dismissal helper exists',
  typeof key === 'function' && typeof dismissed === 'function');

if (typeof key === 'function' && typeof dismissed === 'function') {
  const k = key(3, 'water');
  ok('dismissed in its own month', dismissed(k, 3, 'water') === true);
  ok('alerts again next month', dismissed(k, 4, 'water') === false);
  ok('other step still alerts same month',
    dismissed(k, 3, 'food_stock') === false);
  ok('no dismissal alerts', dismissed(null, 3, 'water') === false);
  ok('fractional month truncates', dismissed(key(3.9, 'water'), 3, 'water') === true);
}

const app = readFileSync('src/App.tsx', 'utf8');
ok('pill dismissal is month-scoped in App',
  app.includes('advisorPillDismissed(') &&
  app.includes('addAdvisorPillDismissal(')); // V3.1456 set shape
ok('remedy press does not dismiss the pill',
  !/setDismissed\w*\(step\.id\); handleExecuteRemedy/.test(app) &&
  !app.includes('dismissedFirstStepId'));

// The salary the alert is paid for still deducts at month rollover.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const older: any = { ...s, totalMonths: 3 };
const on: any = gameReducer(older,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
const month4: any = { ...on, totalMonths: 4 };
const ticked: any = gameReducer(month4, { type: 'TICK' } as any);
ok('month rollover still charges salary once',
  ticked.gold === month4.gold - 5 &&
  ticked.advisorHelp?.paidMonth === 4,
  `${month4.gold} -> ${ticked.gold}`);

let sim: any = on;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
