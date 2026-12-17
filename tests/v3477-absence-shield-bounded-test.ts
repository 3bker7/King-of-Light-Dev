// V3.477 — absence return shield bounded on re-entry.
// The only honest writer (simulateOfflineProgress return) grants
// absenceShieldUntilDay = return day + 7 (or +2) with a floor of
// population minus a 10% allowance. But hydrate accepted any finite
// day/floor: one forged record (until day 1e9, floor = population)
// loaded as a permanent defection shield — satisfaction shrink
// could never take population below the floor again, in live play
// and in every later absence settlement. Law: a shield ending more
// than the granted 7 days past the saved day, or with a floor above
// every citizen id ever issued, is impossible honestly and is
// dropped whole (never clamped into a free shield); the honest
// full-window shield survives exact; the save writer never writes
// a forged shield back out.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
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
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction, 'day', sim.day);
check('simulation ran', sim.citizens.length > 0);

// Honest full-window shield (return day + 7, floor under population)
// survives exact through serialize/hydrate.
const honestUntil = sim.day + 7;
const honestFloor = Math.max(0, sim.citizens.length - 1);
const honest: GameState = {
  ...sim, absenceShieldUntilDay: honestUntil, absenceShieldFloor: honestFloor,
};
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest shield until survives exact',
  restored.absenceShieldUntilDay === honestUntil, String(restored.absenceShieldUntilDay));
check('honest shield floor survives exact',
  restored.absenceShieldFloor === honestFloor, String(restored.absenceShieldFloor));

const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);

// Forged far-future shield is dropped whole, not a permanent shield.
const forged = hydrateGameState({
  ...unstamped,
  absenceShieldUntilDay: 1e9 as never,
  absenceShieldFloor: sim.citizens.length as never,
});
check('forged far-future shield until dropped',
  forged.absenceShieldUntilDay === undefined, String(forged.absenceShieldUntilDay));
check('forged far-future shield floor dropped',
  forged.absenceShieldFloor === undefined, String(forged.absenceShieldFloor));

// One day past the granted window is already impossible honestly.
const overWindow = hydrateGameState({
  ...unstamped, absenceShieldUntilDay: (sim.day + 8) as never,
});
check('shield past granted window dropped',
  overWindow.absenceShieldUntilDay === undefined &&
  overWindow.absenceShieldFloor === undefined,
  `${overWindow.absenceShieldUntilDay}/${overWindow.absenceShieldFloor}`);

// Forged floor above every citizen ever issued, inside the window,
// is dropped whole instead of a total shield.
const forgedFloor = hydrateGameState({
  ...unstamped, absenceShieldFloor: 1e9 as never,
});
check('forged impossible floor dropped whole',
  forgedFloor.absenceShieldFloor === undefined &&
  forgedFloor.absenceShieldUntilDay === undefined,
  `${forgedFloor.absenceShieldFloor}/${forgedFloor.absenceShieldUntilDay}`);

// Junk invents no shield.
const junk = hydrateGameState({
  ...unstamped,
  absenceShieldUntilDay: 'forever' as never,
  absenceShieldFloor: -5 as never,
});
check('junk shield dropped',
  junk.absenceShieldUntilDay === undefined &&
  junk.absenceShieldFloor === undefined,
  `${junk.absenceShieldUntilDay}/${junk.absenceShieldFloor}`);

// The save writer never writes a forged shield back out.
const written = serializeGameState(
  { ...sim, absenceShieldUntilDay: 1e9, absenceShieldFloor: sim.citizens.length }, T);
check('writer omits forged shield',
  written.absenceShieldUntilDay === undefined &&
  written.absenceShieldFloor === undefined,
  `${written.absenceShieldUntilDay}/${written.absenceShieldFloor}`);
const writtenHonest = serializeGameState(honest, T);
check('writer keeps honest shield exact',
  writtenHonest.absenceShieldUntilDay === honestUntil &&
  writtenHonest.absenceShieldFloor === honestFloor,
  `${writtenHonest.absenceShieldUntilDay}/${writtenHonest.absenceShieldFloor}`);

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
