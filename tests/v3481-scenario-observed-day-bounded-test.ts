// V3.481 — scenario lastObservedDay bounded on re-entry.
// Honest writers stamp the day just observed (at most the saved
// day: rollover increments the day, observes it, and the state
// carries that same day). Hydrate, the save writer and absence
// settlement accepted any finite day: one forged record (1e9)
// froze the nightly mission observation forever — the engine
// guard (facts.day <= lastObservedDay) could never pass again,
// so roofs/market windows never advanced and no mission could
// complete. Law: a stamp past the saved day is impossible and
// drops to never-observed (0), never clamped to the saved day
// (that would skip a real observation); honest stamps survive
// exact; the engine itself treats a future stamp as impossible
// and observes the real day.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { createScenarioState, observeScenarioDay } from '../src/game/scenarioMissions';
import { createKingsCoinState } from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.now();
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction, 'day', sim.day, 'months', sim.totalMonths);
check('simulation ran', sim.citizens.length > 0);
check('simulation carries scenario book', sim.scenarioEnabled === true && !!sim.scenario);

const withObserved = (day: number): GameState => ({
  ...sim,
  scenario: sim.scenario && { ...sim.scenario, lastObservedDay: day },
});

// Honest bound survives exact: observed the saved day itself.
const honest = withObserved(sim.day);
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest observed day survives exact',
  restored.scenario?.lastObservedDay === sim.day, String(restored.scenario?.lastObservedDay));

const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);
const forgedSave = (day: number) => ({
  ...unstamped,
  scenario: unstamped.scenario && { ...unstamped.scenario, lastObservedDay: day },
});

// Forged far-future stamp: dropped to never-observed, not frozen.
const forged = hydrateGameState(forgedSave(1e9) as never);
check('forged observed day dropped', forged.scenario?.lastObservedDay === 0,
  String(forged.scenario?.lastObservedDay));

// One past the saved day is already impossible.
const over = hydrateGameState(forgedSave(sim.day + 1) as never);
check('observed day past saved day dropped', over.scenario?.lastObservedDay === 0,
  String(over.scenario?.lastObservedDay));

// Junk invents nothing.
const junk = hydrateGameState(forgedSave('forever' as never) as never);
check('junk observed day dropped', junk.scenario?.lastObservedDay === 0,
  String(junk.scenario?.lastObservedDay));
const negative = hydrateGameState(forgedSave(-5) as never);
check('negative observed day dropped', negative.scenario?.lastObservedDay === 0,
  String(negative.scenario?.lastObservedDay));

// The save writer never writes a forged stamp back out.
const written = serializeGameState(withObserved(1e9), T);
check('writer drops forged observed day', written.scenario?.lastObservedDay === 0,
  String(written.scenario?.lastObservedDay));
const writtenHonest = serializeGameState(honest, T);
check('writer keeps honest observed day exact',
  writtenHonest.scenario?.lastObservedDay === sim.day,
  String(writtenHonest.scenario?.lastObservedDay));

// Absence settlement: a forged stamp must not freeze the offline
// nights either — what returns is a day the kingdom lived.
const away = simulateOfflineProgress(
  { ...forgedSave(1e9), lastSavedAt: T } as never,
  T + 2 * 24 * 3600 * 1000,
);
check('absence settlement drops forged observed day',
  typeof away.restored.scenario?.lastObservedDay === 'number' &&
  away.restored.scenario.lastObservedDay <= (away.restored.day ?? 0),
  `${away.restored.scenario?.lastObservedDay}/${away.restored.day}`);

// The engine itself: a future stamp is impossible, so tonight's
// real facts observe and stamp the real day instead of freezing.
const scn = {
  ...createScenarioState(),
  missions: {
    ...createScenarioState().missions,
    roofs: { status: 'active' as const, windowDays: 3, lockedPriceSilver: 0 },
  },
  lastObservedDay: 1e9,
};
const obs = observeScenarioDay(scn, createKingsCoinState(), {
  day: 40, totalMonths: 1, level: 1, homelessResidents: 0,
  business: null, kingTransferToBusinessSilver: 0,
});
check('engine observes past a forged future stamp',
  obs.scenario.lastObservedDay === 40 && obs.scenario.missions.roofs.windowDays === 4,
  `${obs.scenario.lastObservedDay}/${obs.scenario.missions.roofs.windowDays}`);

// Honest idempotence unchanged: same day observed twice counts once.
const again = observeScenarioDay(obs.scenario, obs.coin, {
  day: 40, totalMonths: 1, level: 1, homelessResidents: 0,
  business: null, kingTransferToBusinessSilver: 0,
});
check('honest same-day observation still idempotent',
  again.scenario.lastObservedDay === 40 && again.scenario.missions.roofs.windowDays === 4,
  `${again.scenario.lastObservedDay}/${again.scenario.missions.roofs.windowDays}`);

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
