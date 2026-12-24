// V3.461 — an active prayer session must survive reload.
// The prayer trigger saves lastPrayerTriggerKey (so the prayer never
// refires that day), but the session itself — attendees walking to
// the mosque, who already completed, the 5-game-minute deadline —
// was never serialized and hydrate hardcoded null. Leaving during
// the session silently cancelled it forever: remaining attendees
// never completed (no buff/memory) and the attendance was never
// logged. Law: an unlogged session with attendees persists only
// while pending, revives only against real citizens and a real
// player mosque with its trigger key matching, and a forged
// session invents no attendance.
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

const T = Date.UTC(2026, 11, 17, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));
const mosqueBase = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
) ?? fresh.cubes[0];
const mosque = { ...mosqueBase, themeId: 'mosque' as const };
const [a, b] = fresh.citizens;
const pending: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => (c.id === mosque.id ? mosque : c)),
  day: 3,
  lastPrayerTriggerKey: '3:dhuhr',
  activePrayer: {
    id: 7, day: 3, key: 'dhuhr', nameAr: 'الظهر',
    triggerAbsMinute: 1000, deadlineAbsMinute: 1005,
    attendees: [
      { citizenId: a.id, mosqueCubeId: mosque.id, mosqueSlot: 0 },
      { citizenId: b.id, mosqueCubeId: mosque.id, mosqueSlot: 0 },
    ],
    completedCitizenIds: [a.id],
    logged: false,
  },
};
const restored = hydrateGameState(serializeGameState(pending, T));
check('active prayer survives reload', restored.activePrayer?.id === 7,
  JSON.stringify(restored.activePrayer));
check('attendees and completions intact',
  restored.activePrayer?.attendees.length === 2 &&
  restored.activePrayer?.completedCitizenIds[0] === a.id);
check('deadline intact', restored.activePrayer?.deadlineAbsMinute === 1005);

// No session: nothing written, loads null.
const none: GameState = { ...pending, activePrayer: null };
const noneSave = serializeGameState(none, T) as unknown as Record<string, unknown>;
check('no session absent from save', !('activePrayer' in noneSave));
check('no session loads null',
  hydrateGameState(serializeGameState(none, T)).activePrayer === null);

// Forged sessions invent nothing (unstamped legacy path): unknown
// citizen, non-mosque cube, trigger key that never fired, logged.
const { integrity: _stamp, ...unstamped } = serializeGameState(pending, T);
const forgedCitizen = hydrateGameState({ ...unstamped, activePrayer: {
  ...pending.activePrayer,
  attendees: [{ citizenId: 999999, mosqueCubeId: mosque.id, mosqueSlot: 0 }],
  completedCitizenIds: [],
} } as never);
check('forged citizen dropped', forgedCitizen.activePrayer === null);
const forgedMosque = hydrateGameState({ ...unstamped, activePrayer: {
  ...pending.activePrayer,
  attendees: [{ citizenId: a.id, mosqueCubeId: fresh.cubes.find(
    (c) => c.owner === 'player' && c.id !== mosque.id && c.themeId !== 'mosque'
  )!.id, mosqueSlot: 0 }],
  completedCitizenIds: [],
} } as never);
check('forged mosque dropped', forgedMosque.activePrayer === null);
const forgedKey = hydrateGameState({ ...unstamped,
  lastPrayerTriggerKey: '3:asr' } as never);
check('unfired trigger dropped', forgedKey.activePrayer === null);
const forgedLogged = hydrateGameState({ ...unstamped, activePrayer: {
  ...pending.activePrayer, logged: true,
} } as never);
check('logged session dropped', forgedLogged.activePrayer === null);

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
