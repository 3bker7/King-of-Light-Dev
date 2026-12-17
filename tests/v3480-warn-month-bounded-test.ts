// V3.480 — warning month guards bounded on re-entry.
// Honest writers stamp lastInflationWarnMonth with the calendar
// month (at most totalMonths + 1: the day-31 rollover warns for
// month 2 before the monthly processor lifts totalMonths to 1)
// and lastBankNetWorthWarnMonth with the processed month (at most
// totalMonths). Hydrate, the save writer and absence settlement
// accepted any finite month: one forged record (1e9) silenced
// both warnings forever — the inflation toast guard
// (stamp < currentMonth) and the bank fax guard
// (totalMonths - stamp >= 3) could never pass again. Law: a stamp
// past its honest bound is impossible and drops to never-warned
// (0), never clamped; honest stamps survive exact; the engines
// themselves treat a future stamp as never-warned.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { processBankMonth } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.now();
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction, 'day', sim.day, 'months', sim.totalMonths);
check('simulation ran', sim.citizens.length > 0);

// Honest bounds survive exact: inflation may sit one past the
// saved total (rollover order), bank at the saved total.
const honest: GameState = {
  ...sim,
  lastInflationWarnMonth: sim.totalMonths + 1,
  lastBankNetWorthWarnMonth: sim.totalMonths,
};
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest inflation warn month survives exact',
  restored.lastInflationWarnMonth === sim.totalMonths + 1, String(restored.lastInflationWarnMonth));
check('honest bank warn month survives exact',
  restored.lastBankNetWorthWarnMonth === sim.totalMonths, String(restored.lastBankNetWorthWarnMonth));

const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);

// Forged far-future stamps: dropped to never-warned, not silence.
const forged = hydrateGameState({
  ...unstamped,
  lastInflationWarnMonth: 1e9 as never,
  lastBankNetWorthWarnMonth: 1e9 as never,
});
check('forged inflation warn month dropped', forged.lastInflationWarnMonth === 0, String(forged.lastInflationWarnMonth));
check('forged bank warn month dropped', forged.lastBankNetWorthWarnMonth === 0, String(forged.lastBankNetWorthWarnMonth));

// One past each honest bound is already impossible.
const over = hydrateGameState({
  ...unstamped,
  lastInflationWarnMonth: (sim.totalMonths + 2) as never,
  lastBankNetWorthWarnMonth: (sim.totalMonths + 1) as never,
});
check('inflation warn month past bound dropped', over.lastInflationWarnMonth === 0, String(over.lastInflationWarnMonth));
check('bank warn month past bound dropped', over.lastBankNetWorthWarnMonth === 0, String(over.lastBankNetWorthWarnMonth));

// Junk invents nothing.
const junk = hydrateGameState({
  ...unstamped,
  lastInflationWarnMonth: 'forever' as never,
  lastBankNetWorthWarnMonth: -5 as never,
});
check('junk inflation warn month dropped', junk.lastInflationWarnMonth === 0, String(junk.lastInflationWarnMonth));
check('negative bank warn month dropped', junk.lastBankNetWorthWarnMonth === 0, String(junk.lastBankNetWorthWarnMonth));

// The save writer never writes forged stamps back out.
const written = serializeGameState(
  { ...sim, lastInflationWarnMonth: 1e9, lastBankNetWorthWarnMonth: 1e9 }, T);
check('writer drops forged inflation warn month', written.lastInflationWarnMonth === 0, String(written.lastInflationWarnMonth));
check('writer drops forged bank warn month', written.lastBankNetWorthWarnMonth === 0, String(written.lastBankNetWorthWarnMonth));
const writtenHonest = serializeGameState(honest, T);
check('writer keeps honest inflation warn exact',
  writtenHonest.lastInflationWarnMonth === sim.totalMonths + 1, String(writtenHonest.lastInflationWarnMonth));
check('writer keeps honest bank warn exact',
  writtenHonest.lastBankNetWorthWarnMonth === sim.totalMonths, String(writtenHonest.lastBankNetWorthWarnMonth));

// Absence settlement: forged stamps must not silence the offline
// months either — what returns is a month the kingdom lived.
const away = simulateOfflineProgress(
  { ...unstamped, lastInflationWarnMonth: 1e9 as never, lastBankNetWorthWarnMonth: 1e9 as never, lastSavedAt: T },
  T + 2 * 24 * 3600 * 1000,
);
check('absence settlement drops forged bank warn month',
  typeof away.restored.lastBankNetWorthWarnMonth === 'number' &&
  away.restored.lastBankNetWorthWarnMonth <= (away.restored.totalMonths ?? 0),
  `${away.restored.lastBankNetWorthWarnMonth}/${away.restored.totalMonths}`);
check('absence settlement drops forged inflation warn month',
  typeof away.restored.lastInflationWarnMonth === 'number' &&
  away.restored.lastInflationWarnMonth <= (away.restored.totalMonths ?? 0) + 1,
  `${away.restored.lastInflationWarnMonth}/${away.restored.totalMonths}`);

// The bank engine itself: a future stamp is impossible, so the
// net-worth warning fires and stamps the real month instead of
// staying silent forever. People's Bank gold alone (5000) is
// over 3x a 1-gold treasury.
const bankBase = {
  cubes: sim.cubes, gold: 1, treasurySilver: 0,
  palaceOfPeople: sim.palaceOfPeople, bankTrust: 70, bankLoans: [],
  peoplesBank: { gold: 5000, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
  prices: sim.prices, dailyBought: {}, dailySold: {},
  totalMonths: sim.totalMonths + 1, day: sim.day, isOffline: false,
};
const warned = processBankMonth({ ...bankBase, lastBankNetWorthWarnMonth: 1e9 } as never);
check('bank engine warns past a forged future stamp',
  warned.lastBankNetWorthWarnMonth === sim.totalMonths + 1 &&
  warned.officeFaxes.some((f) => f.id === `fax-bankwarn-${sim.totalMonths + 1}`),
  `${warned.lastBankNetWorthWarnMonth}/${warned.officeFaxes.length}`);

// Honest cooldown unchanged: warned last month = no repeat fax.
const cooled = processBankMonth({ ...bankBase, lastBankNetWorthWarnMonth: sim.totalMonths + 1 } as never);
check('honest recent bank warn still cools down',
  cooled.lastBankNetWorthWarnMonth === sim.totalMonths + 1 &&
  !cooled.officeFaxes.some((f) => f.id.startsWith('fax-bankwarn-')),
  `${cooled.lastBankNetWorthWarnMonth}/${cooled.officeFaxes.length}`);

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
