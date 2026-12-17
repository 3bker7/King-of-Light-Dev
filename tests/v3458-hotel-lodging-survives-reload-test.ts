// V3.458 — hotel lodging must survive a reload. citizen.hotelCubeId
// (V3.410 temporary lodging while waiting for a permanent house) was
// serialized with the citizen record but dropped by
// sanitizeCitizensOnHydrate, which rebuilds each citizen field by
// field. On re-entry every hotel tenant lost the link: the housing
// office read them as unsheltered, the homeless count rose, and the
// camp sync could put them back in tents until the next daily
// housing run — the owner tents/hotel defect, one reload later.
// Law: a recorded hotel link survives only against a real player
// hotel cube, only while the citizen has no permanent home, and
// only within the hotel's real capacity (5 per unit); forged links
// are dropped, never invented.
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

// One real player hotel cube; the first two citizens lodge there
// with no permanent home, exactly as runHousingOffice leaves them.
const hotelCube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? fresh.cubes[0];
const cubes = fresh.cubes.map((c) =>
  c.id === hotelCube.id ? { ...c, owner: 'player' as const, themeId: 'hotel' as const } : c);
const lodgers = fresh.citizens.slice(0, 2).map((c) => c.id);
const withHotel: GameState = {
  ...fresh,
  cubes,
  citizens: fresh.citizens.map((c) =>
    lodgers.includes(c.id)
      ? { ...c, homeCubeId: null, hotelCubeId: hotelCube.id, inCamp: false }
      : c),
};
const restored = hydrateGameState(serializeGameState(withHotel, T));
for (const id of lodgers) {
  const c = restored.citizens.find((x) => x.id === id);
  check(`hotel lodging survives reload (citizen ${id})`,
    c?.hotelCubeId === hotelCube.id && c?.homeCubeId === null,
    JSON.stringify({ hotel: c?.hotelCubeId, home: c?.homeCubeId }));
}

// Forged links are dropped, not trusted. (Integrity stamp removed:
// a stamped-but-edited save is quarantined whole by hydrate; the
// sanitizers guard the unstamped legacy path.)
const { integrity: _stamp, ...unstamped } = serializeGameState(withHotel, T);
const houseCube = cubes.find((c) => c.owner === 'player' && c.themeId === 'house')!;
const forgedCubes = cubes;
const forgedCitizens = (unstamped.citizens ?? []).map((c, i) => {
  if (i === 0) return { ...c, homeCubeId: null, hotelCubeId: 999999 };
  if (i === 1) return { ...c, homeCubeId: houseCube.id, hotelCubeId: hotelCube.id };
  return c;
});
const forged = hydrateGameState({ ...unstamped, cubes: forgedCubes, citizens: forgedCitizens });
check('forged hotel link to a non-hotel cube dropped',
  forged.citizens[0]?.hotelCubeId == null,
  JSON.stringify(forged.citizens[0]?.hotelCubeId));
check('hotel link dropped once a permanent home exists',
  forged.citizens[1]?.hotelCubeId == null,
  JSON.stringify(forged.citizens[1]?.hotelCubeId));

// Capacity: one hotel unit lodges five. Seven recorded lodgers on
// one unit keep only the first five; the rest load unsheltered
// rather than overfilling the hotel.
const many = fresh.citizens.slice(0, 7).map((c) => c.id);
const overfilled: GameState = {
  ...fresh,
  cubes,
  citizens: fresh.citizens.map((c) =>
    many.includes(c.id)
      ? { ...c, homeCubeId: null, hotelCubeId: hotelCube.id, inCamp: false }
      : c),
};
const capped = hydrateGameState(serializeGameState(overfilled, T));
const kept = capped.citizens.filter((c) => c.hotelCubeId === hotelCube.id).length;
check('hotel capacity respected on reload (5 per unit)', kept === 5, `kept=${kept}`);

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
