// V3.459 — the level-2 milestone banners must survive a reload.
// level2UnlockedNotice / level2CompletedNotice are clickable banners
// that stay until the player presses them (App.tsx), but neither was
// serialized and hydrate hardcoded both false. Reloading before the
// press erased the banner forever: the level is already 2 so the
// unlock never re-fires, and level2CompletedShown IS persisted so
// the completion never re-fires either — the player loses the
// «المستوى الثاني جاهز» / level-3 doorway with no way back.
// Law: a pending banner persists only while true; on hydrate the
// unlock banner revives only at level 2 and the completion banner
// only with its own level2CompletedShown record — a forged banner
// never invents a milestone.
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

// Player reached level 2 and finished it; both banners pending,
// neither pressed yet — exactly what evaluateObjectivesAndProgression
// leaves behind.
const pending: GameState = {
  ...fresh,
  level: 2,
  level2UnlockedNotice: true,
  level2CompletedNotice: true,
  level2CompletedShown: true,
};
const restored = hydrateGameState(serializeGameState(pending, T));
check('level-2 unlock banner survives reload', restored.level2UnlockedNotice === true);
check('level-2 completion banner survives reload', restored.level2CompletedNotice === true);

// Pressed banners stay gone: a save with both false writes neither
// field and loads with neither banner.
const pressed: GameState = { ...pending, level2UnlockedNotice: false, level2CompletedNotice: false };
const pressedSave = serializeGameState(pressed, T) as unknown as Record<string, unknown>;
check('pressed banners absent from save',
  !('level2UnlockedNotice' in pressedSave) && !('level2CompletedNotice' in pressedSave));
const pressedRestored = hydrateGameState(serializeGameState(pressed, T));
check('pressed banners stay gone after reload',
  pressedRestored.level2UnlockedNotice === false && pressedRestored.level2CompletedNotice === false);

// Forged banners are dropped, not trusted. (Integrity stamp removed:
// a stamped-but-edited save is quarantined whole by hydrate; the
// sanitizers guard the unstamped legacy path.)
const { integrity: _stamp, ...unstamped } = serializeGameState(pending, T);
const forgedLevel1 = hydrateGameState({ ...unstamped, level: 1 } as never);
check('forged unlock banner at level 1 dropped', forgedLevel1.level2UnlockedNotice === false);
const forgedNoRecord = hydrateGameState({ ...unstamped, level2CompletedShown: false } as never);
check('forged completion banner without its record dropped',
  forgedNoRecord.level2CompletedNotice === false);

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
