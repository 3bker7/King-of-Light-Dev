// V3.479 — citizen-spending month guard bounded on re-entry.
// Honest writers stamp lastSpentMonth with the month that just ran
// (<= totalMonths; fresh kingdoms start at 0). But hydrate, the save
// writer and absence settlement accepted any finite month: one forged
// record (1e9) loaded as a permanent freeze — runCitizenSpending's
// idempotency guard (lastSpentMonth >= currentMonth) returned early
// forever, so citizens never bought food/leisure again and the living
// allowance (same guard) never paid. Law: a month after the saved
// totalMonths is impossible honestly and drops to never-ran (0),
// never clamped into a free freeze; the honest stamp survives exact;
// the engine itself treats a future stamp as impossible and runs.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { runCitizenSpending } from '../src/game/spending';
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

const honest: GameState = { ...sim, lastSpentMonth: sim.totalMonths };
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest lastSpentMonth survives exact',
  restored.lastSpentMonth === sim.totalMonths, String(restored.lastSpentMonth));

const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);

// Forged far-future guard: dropped to never-ran, not a freeze.
const forged = hydrateGameState({ ...unstamped, lastSpentMonth: 1e9 as never });
check('forged guard month dropped to never-ran',
  forged.lastSpentMonth === 0, String(forged.lastSpentMonth));

// One month past the saved total is already impossible honestly.
const over = hydrateGameState({
  ...unstamped, lastSpentMonth: (sim.totalMonths + 1) as never,
});
check('guard month past saved total dropped',
  over.lastSpentMonth === 0, String(over.lastSpentMonth));

// Junk invents nothing.
const junk = hydrateGameState({ ...unstamped, lastSpentMonth: 'forever' as never });
check('junk guard month dropped', junk.lastSpentMonth === 0, String(junk.lastSpentMonth));
const negative = hydrateGameState({ ...unstamped, lastSpentMonth: -5 as never });
check('negative guard month dropped', negative.lastSpentMonth === 0, String(negative.lastSpentMonth));

// The save writer never writes a forged guard back out.
const written = serializeGameState({ ...sim, lastSpentMonth: 1e9 }, T);
check('writer drops forged guard month', written.lastSpentMonth === 0, String(written.lastSpentMonth));
const writtenHonest = serializeGameState(honest, T);
check('writer keeps honest guard exact',
  writtenHonest.lastSpentMonth === sim.totalMonths, String(writtenHonest.lastSpentMonth));

// Absence settlement: a forged guard must not freeze the offline
// months either — after a settled absence the stamp is a real month
// the kingdom lived, never the forged future.
const away = simulateOfflineProgress(
  { ...unstamped, lastSpentMonth: 1e9 as never, lastSavedAt: T },
  T + 2 * 24 * 3600 * 1000,
);
check('absence settlement drops forged guard',
  typeof away.restored.lastSpentMonth === 'number' &&
  away.restored.lastSpentMonth <= (away.restored.totalMonths ?? 0),
  `${away.restored.lastSpentMonth}/${away.restored.totalMonths}`);

// The engine itself: a future stamp is impossible, spending runs and
// stamps the real month instead of freezing forever.
const nextMonth = sim.totalMonths + 1;
const ran = runCitizenSpending({
  cubes: sim.cubes, warehouse: sim.warehouse, gold: sim.gold,
  population: sim.citizens.length, inflationIndex: sim.inflationIndex,
  prices: sim.prices, citizens: sim.citizens, totalMonths: nextMonth,
  lastSpentMonth: 1e9, palaceOfPeople: sim.palaceOfPeople,
  treasurySilver: sim.treasurySilver, chains: sim.chains,
  rng: createSeededRng(7),
});
check('engine runs past a forged future stamp',
  ran.lastSpentMonth === nextMonth, String(ran.lastSpentMonth));

// Honest idempotency is unchanged: already spent this month = no
// second charge.
const again = runCitizenSpending({
  cubes: sim.cubes, warehouse: sim.warehouse, gold: sim.gold,
  population: sim.citizens.length, inflationIndex: sim.inflationIndex,
  prices: sim.prices, citizens: sim.citizens, totalMonths: nextMonth,
  lastSpentMonth: nextMonth, palaceOfPeople: sim.palaceOfPeople,
  treasurySilver: sim.treasurySilver, chains: sim.chains,
  rng: createSeededRng(7),
});
check('honest same-month stamp still blocks double charge',
  again.lastSpentMonth === nextMonth && again.totalCitizenSpent === 0,
  `${again.lastSpentMonth}/${again.totalCitizenSpent}`);

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
