// V3.1452 — the first month's guidance pill already shows free
// (isFirstMonthKingdom), so pressing «شغّل المساعدة» in month 0
// must not charge the 5-gold salary for a month the player
// already sees, only to charge again when month 1 begins.
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');
const { isFirstMonthKingdom } = await import('../src/game/advisor');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1452, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31452-advisor-first-month-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
ok('fresh kingdom is first month', isFirstMonthKingdom(s) === true,
  `totalMonths=${s.totalMonths}`);

const on: any = gameReducer(s,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('first month enable is free', on.gold === s.gold,
  `${s.gold} -> ${on.gold}`);
ok('first month enable turns help on',
  on.advisorHelp?.enabled === true &&
  on.advisorHelp?.paidMonth === on.totalMonths,
  JSON.stringify(on.advisorHelp));
const toastText = (on.toasts ?? [])
  .map((t: any) => t.message).find((m: string) => m.includes('المستشار')) ?? '';
ok('toast names the free first month',
  toastText.includes('أول شهر') && toastText.split(/\s+/).length < 12,
  toastText);

// A poor first-month treasury is not refused a free month.
const poor: any = { ...s, gold: 3 };
const poorOn: any = gameReducer(poor,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('poor first month enables free',
  poorOn.gold === 3 && poorOn.advisorHelp?.enabled === true,
  `${poorOn.gold} ${JSON.stringify(poorOn.advisorHelp)}`);

// Month 1 still charges the declared salary once.
const month1: any = { ...on, totalMonths: 1 };
const ticked: any = gameReducer(month1, { type: 'TICK' } as any);
ok('month 1 charges salary once',
  ticked.gold === month1.gold - 5 &&
  ticked.advisorHelp?.paidMonth === 1,
  `${month1.gold} -> ${ticked.gold}`);

// An older kingdom enabling from scratch still pays at press.
const older: any = { ...s, totalMonths: 3 };
const olderOn: any = gameReducer(older,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('older kingdom still pays at press',
  olderOn.gold === older.gold - 5 &&
  olderOn.advisorHelp?.paidMonth === 3,
  `${older.gold} -> ${olderOn.gold}`);

let sim: any = on;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
