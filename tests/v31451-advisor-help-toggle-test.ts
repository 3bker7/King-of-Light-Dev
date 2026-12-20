// V3.1451 — toggling the paid advisor off and back on inside
// the same month must not charge the 5-gold salary twice: the
// month is already paid (paidMonth === totalMonths), so
// re-enabling is free, and a treasury under 5 gold cannot
// refuse a month the player already bought.
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1451, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31451-advisor-help-toggle-test.ts'"));

const s: any = { ...createFreshGameState(1_700_000_000_000, 4242), totalMonths: 3 }; // V3.1452: first month free
const paid: any = gameReducer(s,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('salary paid once by press', paid.gold === s.gold - 5,
  `${s.gold} -> ${paid.gold}`);

const stopped: any = gameReducer(paid,
  { type: 'SET_ADVISOR_HELP', enabled: false } as any);
ok('stopped keeps the paid month',
  stopped.advisorHelp?.enabled === false &&
  stopped.advisorHelp?.paidMonth === stopped.totalMonths);

const back: any = gameReducer(stopped,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('re-enable same month is free', back.gold === stopped.gold,
  `${stopped.gold} -> ${back.gold}`);
ok('re-enable same month turns help on',
  back.advisorHelp?.enabled === true &&
  back.advisorHelp?.paidMonth === back.totalMonths);
const toastText = back.toasts?.[back.toasts.length - 1]?.message ?? '';
ok('toast names the month already paid',
  toastText.includes('مدفوع') && toastText.split(/\s+/).length < 12,
  toastText);

// A treasury under 5 gold cannot refuse a month already bought.
const poor: any = { ...stopped, gold: 3 };
const poorBack: any = gameReducer(poor,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('poor treasury re-enables the paid month free',
  poorBack.gold === 3 && poorBack.advisorHelp?.enabled === true,
  `${poorBack.gold} ${JSON.stringify(poorBack.advisorHelp)}`);

// A new month still charges: last month's payment buys nothing now.
const nextMonth: any = { ...stopped, totalMonths: stopped.totalMonths + 1 };
const charged: any = gameReducer(nextMonth,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('new month charges again', charged.gold === nextMonth.gold - 5 &&
  charged.advisorHelp?.paidMonth === charged.totalMonths,
  `${nextMonth.gold} -> ${charged.gold}`);

// Never paid and poor: still refused honestly, no free help.
const neverPoor: any = { ...s, gold: 3 };
const refused: any = gameReducer(neverPoor,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('unpaid poor treasury still refused',
  refused.gold === 3 && refused.advisorHelp?.enabled !== true);

let sim: any = back;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
