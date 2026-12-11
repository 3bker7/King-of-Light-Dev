// Noor Al-Shaab — signal tower basics (owner spec 2026-12-09).
// Run: bun tests/signal-tower-test.ts
// Pins: free ready crown building beside the palace at genesis AND in
// pre-existing kingdoms (save migration, nothing evicted), red beacon
// blinking every second, crown-only (never player-built/demolished/
// duplicated by a forged save), and the genesis farm+sea pair + door
// network unharmed by its measured site (cube 119).
import {
  createFreshGameState,
  createInitialCubes,
  gameReducer,
} from '../src/game/gameState';
import {
  STARTING_PALACE_COL,
  STARTING_PALACE_ROW,
  STARTING_SIGNAL_COL,
  STARTING_SIGNAL_ROW,
  THEMES,
} from '../src/game/constants';
import {
  canPlaceThemeOnCube,
  sanitizeCubesOnHydrate,
} from '../src/game/production';
import { loadPersistedSave, saveGameToStorage } from '../src/game/save';
import { signalBlinkOn } from '../src/world3d/buildings';
import {
  auditDoorReachability,
  validatePlacementClearance,
} from '../src/world3d/streetPathing';
import type { Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const now = 1700000000000;
const cubes = createInitialCubes(now);
const towerCube = cubes[STARTING_SIGNAL_ROW * 12 + STARTING_SIGNAL_COL];

check(
  'exactly one signal tower at genesis, player-owned, beside the palace',
  cubes.filter((c) => c.themeId === 'signal_tower').length === 1 &&
    towerCube.themeId === 'signal_tower' &&
    towerCube.owner === 'player' &&
    Math.max(
      Math.abs(STARTING_SIGNAL_ROW - STARTING_PALACE_ROW),
      Math.abs(STARTING_SIGNAL_COL - STARTING_PALACE_COL)
    ) === 1
);
check(
  'tower is free, ready, category-less, non-demolishable, employs nobody',
  THEMES.signal_tower.cost === 0 &&
    THEMES.signal_tower.category === null &&
    THEMES.signal_tower.nonDemolishable === true &&
    THEMES.signal_tower.workers === 0 &&
    THEMES.signal_tower.cycleSeconds === null &&
    towerCube.builtAt === now
);
const fresh = createFreshGameState(now);
check(
  'fresh satisfaction is 90 with tower + ready mosque standing (V3.60)',
  fresh.satisfaction === 90,
  `got ${fresh.satisfaction}`
);
check(
  'no genesis door is unreachable with the tower standing',
  auditDoorReachability(cubes, []).unreachable.length === 0
);
const farmLawful = cubes
  .filter((c) => c.owner === 'player' && c.themeId === null && !c.isRocky)
  .filter((c) => validatePlacementClearance(cubes, [], c.row, c.col, 'farm', 0).ok)
  .map((c) => c.id);
const seaLawful = cubes
  .filter((c) => c.owner === 'player' && c.themeId === null && !c.isRocky)
  .filter((c) => validatePlacementClearance(cubes, [], c.row, c.col, 'sea', 0).ok)
  .map((c) => c.id);
check(
  'first farm and sea both stay lawful on distinct genesis cubes',
  farmLawful.length >= 2 &&
    seaLawful.length >= 2 &&
    farmLawful.some((f) => {
      const withFarm = cubes.map((c) =>
        c.id === f ? { ...c, themeId: 'farm' as const } : c
      );
      return seaLawful.some(
        (s) =>
          s !== f &&
          validatePlacementClearance(withFarm, [], cubes[s].row, cubes[s].col, 'sea', 0).ok
      );
    }),
  `farm=${farmLawful} sea=${seaLawful}`
);

// Crown-only: never player-built, nothing built on it, never demolished.
const emptyOwned = cubes.find(
  (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
) as Cube;
check(
  'tower can never be player-built; its half cube refuses full themes but keeps the other half lawful',
  canPlaceThemeOnCube(emptyOwned, 'signal_tower', 2).valid === false &&
    canPlaceThemeOnCube(towerCube, 'farm', 2).valid === false &&
    canPlaceThemeOnCube(towerCube, 'well', 2).valid === true
);
const demolish = gameReducer(fresh, {
  type: 'DEMOLISH_THEME',
  cubeId: towerCube.id,
  slot: 0,
});
check(
  'tower cannot be demolished',
  demolish.cubes[towerCube.id].themeId === 'signal_tower'
);

// Forged save: duplicate on neutral land + second slot are stripped.
const forged = createInitialCubes(now).map((c) => ({ ...c }));
forged[50] = { ...forged[50], owner: 'neutral', themeId: 'signal_tower' };
forged[131] = { ...forged[131], secondThemeId: 'signal_tower' };
const cleaned = sanitizeCubesOnHydrate(forged, now);
check(
  'hydrate keeps exactly one tower (the genesis one), strips forgeries',
  cleaned.filter((c) => c.themeId === 'signal_tower').length === 1 &&
    cleaned[towerCube.id].themeId === 'signal_tower' &&
    cleaned[131].secondThemeId !== 'signal_tower'
);

// Beacon cadence: on one whole second, off the next, every second.
check(
  'red beacon blinks every second (on [0,1), off [1,2), on [2,3)…)',
  signalBlinkOn(0) === true &&
    signalBlinkOn(0.99) === true &&
    signalBlinkOn(1) === false &&
    signalBlinkOn(1.99) === false &&
    signalBlinkOn(2) === true &&
    signalBlinkOn(59.5) === false &&
    signalBlinkOn(60) === true
);

// Existing kingdom: a save without the tower gains it on load, on its
// genesis cube when empty, evicting nothing.
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
const oldKingdom = createFreshGameState(now);
oldKingdom.cubes = oldKingdom.cubes.map((c) =>
  c.themeId === 'signal_tower' ? { ...c, themeId: null, builtAt: null } : c
);
saveGameToStorage(oldKingdom);
const migrated = loadPersistedSave();
check(
  'pre-existing kingdom gains the tower on load (genesis cube, one only)',
  migrated !== null &&
    migrated.cubes.filter((c) => c.themeId === 'signal_tower').length === 1 &&
    migrated.cubes[towerCube.id].themeId === 'signal_tower'
);
// Occupied genesis cube: tower takes nearest empty owned cube, the
// occupant is NOT evicted.
const busyKingdom = createFreshGameState(now);
busyKingdom.cubes = busyKingdom.cubes.map((c) =>
  c.id === towerCube.id
    ? { ...c, themeId: 'farm' as const }
    : c.themeId === 'signal_tower'
      ? { ...c, themeId: null, builtAt: null }
      : c
);
saveGameToStorage(busyKingdom);
const migratedBusy = loadPersistedSave();
check(
  'occupied genesis cube: tower relocates to empty owned cube, farm untouched',
  migratedBusy !== null &&
    migratedBusy.cubes[towerCube.id].themeId === 'farm' &&
    migratedBusy.cubes.filter((c) => c.themeId === 'signal_tower').length === 1 &&
    migratedBusy.cubes.find((c) => c.themeId === 'signal_tower')?.owner ===
      'player'
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
