// V3.724: prayer attendee selection measured mosque distance from
// raw homeCubeId — a standing-hotel tenant (sheltered, V3.704) got
// distance MAX, ranked last and lost his mosque place; a stale
// home id on a farm next to the mosque ranked first though
// roofless. Distance anchor must read standing shelter.
import { createFreshGameState } from '../src/game/gameState';
import { selectPrayerAttendees } from '../src/game/prayer';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.724', parseFloat(GAME_VERSION.slice(1)) >= 3.724, GAME_VERSION);
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const dist = (c: Cube) => Math.abs(c.row - mosque.row) + Math.abs(c.col - mosque.col);
const byDist = [...fresh.cubes].filter((c) => c.id !== mosque.id).sort((a, b) => dist(a) - dist(b));
const near = byDist[0];
const far = byDist[byDist.length - 1];
const cubes = fresh.cubes.map((c) => {
  if (c.id === near.id) return { ...c, owner: 'player' as const, themeId: 'hotel' as const, secondThemeId: null, degraded: false };
  if (c.id === far.id) return { ...c, owner: 'player' as const, themeId: 'house' as const, secondThemeId: null, degraded: false };
  return c;
});
const mosqueCube = cubes.find((c) => c.id === mosque.id)!;
const base = fresh.citizens.find((c) => c.id === 7)!;
const mk = (id: number, extra: Partial<Citizen>) => ({
  ...base, id, inCamp: false, jobCubeId: null, jobThemeId: null,
  birthMonth: fresh.totalMonths - 30 * 12, ...extra,
}) as Citizen;
// 24 housed far away fill the mosque capacity exactly.
const housedFar = Array.from({ length: 24 }, (_, i) =>
  mk(4000 + i, { homeCubeId: far.id, hotelCubeId: null }));
const hotelTenant = mk(4999, { homeCubeId: null, hotelCubeId: near.id });
const state = {
  clock: { ...fresh.clock, totalGameSeconds: 15 * 3600 },
  cubes, totalMonths: fresh.totalMonths, population: 25,
  citizens: [...housedFar, hotelTenant],
};
const sel = selectPrayerAttendees(state, [mosqueCube], undefined, 'isha', 1240);
ok('capacity filled', sel.length === 24, String(sel.length));
ok('hotel tenant near mosque selected over far housed',
  sel.some((s) => s.citizenId === 4999), JSON.stringify(sel.map((s) => s.citizenId)));
// Stale home on a farm beside the mosque must not rank as housed.
const cubes2 = cubes.map((c) => c.id === near.id
  ? { ...c, themeId: 'farm' as const } : c);
const stale = mk(4998, { homeCubeId: near.id, hotelCubeId: null });
const sel2 = selectPrayerAttendees(
  { ...state, cubes: cubes2, citizens: [...housedFar, stale] },
  [mosqueCube], undefined, 'isha', 1240);
ok('stale farm home does not take a mosque place',
  !sel2.some((s) => s.citizenId === 4998), JSON.stringify(sel2.map((s) => s.citizenId)));
console.log(fails ? `${fails} FAIL` : 'v3724 ok');
process.exit(fails ? 1 : 0);
