// V3.478 — defection book months bounded on re-entry.
// The honest writers stamp book.lastMonth / lastShieldMonth /
// household lastMonth / readySinceMonth / departure month with the
// month that just ran (<= totalMonths), and shieldedMonths grows by
// one per shielded month. But hydrate accepted any finite month:
// one forged record (lastMonth 1e9) loaded as a permanent freeze —
// runDefectionMonth's idempotency guard (lastMonth >= month) returned
// early forever, so no household could ever warn, become ready, or
// leave again; a forged readySinceMonth likewise blocked every exit.
// Law: a month after the saved totalMonths is impossible honestly
// and is dropped (guard resets to never-ran, ready stamp to null,
// future departure log entries dropped, impossible shielded count
// to zero) — never clamped into a free freeze; the honest book
// survives exact; the save writer never writes a forged book out.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { runDefectionMonth } from '../src/game/defection';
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

const hid = sim.citizens[0].householdId;
const honestBook = {
  households: {
    [hid]: {
      stage: 4, score: 30, reasonsAr: ['سبب'],
      readySinceMonth: sim.totalMonths, lastMonth: sim.totalMonths,
    },
  },
  lastMonth: sim.totalMonths,
  shieldedMonths: sim.totalMonths + 1,
  lastShieldMonth: sim.totalMonths,
  pendingShieldReport: true,
  departures: [{
    householdId: 999001, month: sim.totalMonths, members: 2,
    reasonsAr: ['سبب'], destinationAr: 'خروج',
  }],
};
const honest: GameState = { ...sim, defection: honestBook as never };
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest book lastMonth survives exact',
  restored.defection?.lastMonth === sim.totalMonths, String(restored.defection?.lastMonth));
check('honest readySinceMonth survives exact',
  restored.defection?.households[hid]?.readySinceMonth === sim.totalMonths,
  String(restored.defection?.households[hid]?.readySinceMonth));
check('honest shieldedMonths survives exact',
  restored.defection?.shieldedMonths === sim.totalMonths + 1,
  String(restored.defection?.shieldedMonths));
check('honest departure survives',
  restored.defection?.departures.length === 1, String(restored.defection?.departures.length));

const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);

// Forged far-future guard month: dropped to never-ran, not a freeze.
const forged = hydrateGameState({
  ...unstamped,
  defection: {
    ...honestBook, lastMonth: 1e9, lastShieldMonth: 1e9, shieldedMonths: 1e9,
    households: {
      [hid]: { ...honestBook.households[hid], readySinceMonth: 1e9, lastMonth: 1e9 },
    },
    departures: [{ ...honestBook.departures[0], month: 1e9 }],
  } as never,
});
check('forged guard month dropped to never-ran',
  forged.defection?.lastMonth === -1, String(forged.defection?.lastMonth));
check('forged lastShieldMonth dropped',
  forged.defection?.lastShieldMonth === null, String(forged.defection?.lastShieldMonth));
check('impossible shieldedMonths dropped to zero',
  forged.defection?.shieldedMonths === 0, String(forged.defection?.shieldedMonths));
check('forged readySinceMonth dropped to null',
  forged.defection?.households[hid]?.readySinceMonth === null,
  String(forged.defection?.households[hid]?.readySinceMonth));
check('forged future departure dropped',
  forged.defection?.departures.length === 0, String(forged.defection?.departures.length));

// The repaired book actually runs next month instead of freezing.
const ran = runDefectionMonth(forged.defection, forged.citizens, {
  totalMonths: sim.totalMonths + 1, satisfaction: 20,
  reputation: 50, taxPolicy: forged.taxPolicy, arrears: 0,
} as never, false);
check('repaired book runs and stamps the month',
  ran.book.lastMonth === sim.totalMonths + 1, String(ran.book.lastMonth));

// One month past the saved total is already impossible honestly.
const over = hydrateGameState({
  ...unstamped,
  defection: { ...honestBook, lastMonth: sim.totalMonths + 1 } as never,
});
check('guard month past saved total dropped',
  over.defection?.lastMonth === -1, String(over.defection?.lastMonth));

// Junk invents nothing.
const junk = hydrateGameState({
  ...unstamped,
  defection: {
    ...honestBook, lastMonth: 'forever', shieldedMonths: -5,
    lastShieldMonth: 'never',
  } as never,
});
check('junk guard month dropped',
  junk.defection?.lastMonth === -1, String(junk.defection?.lastMonth));
check('junk shieldedMonths zero',
  junk.defection?.shieldedMonths === 0, String(junk.defection?.shieldedMonths));

// The save writer never writes a forged book back out.
const written = serializeGameState(
  { ...sim, defection: { ...honestBook, lastMonth: 1e9 } as never }, T);
check('writer drops forged guard month',
  written.defection?.lastMonth === -1, String(written.defection?.lastMonth));
const writtenHonest = serializeGameState(honest, T);
check('writer keeps honest book exact',
  writtenHonest.defection?.lastMonth === sim.totalMonths &&
  writtenHonest.defection?.shieldedMonths === sim.totalMonths + 1,
  `${writtenHonest.defection?.lastMonth}/${writtenHonest.defection?.shieldedMonths}`);

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
