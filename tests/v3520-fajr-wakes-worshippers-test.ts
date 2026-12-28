// V3.520 — fajr attendance was 0 live (Instinct V3.509): fajr
// 03:35-05:20 falls inside sleep 22:00-05:00 and selection only
// took working/evening phases, so nobody was ever selected.
// Fajr wakes worshippers; other prayers keep the phase rule.
import { createFreshGameState } from '../src/game/gameState';
import { getStaffedMosqueCubes, selectPrayerAttendees } from '../src/game/prayer';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.520', Number(GAME_VERSION.replace('V3.', '')) >= 520, GAME_VERSION);
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const base = fresh.citizens.find((c) => c.id === 7)!;
const citizens = Array.from({ length: 10 }, (_, i) => ({
  ...base, id: 3000 + i, homeCubeId: mosque.id, inCamp: false,
  jobCubeId: null, jobThemeId: null,
  birthMonth: fresh.totalMonths - 30 * 12,
})) as Citizen[];
const staffed = getStaffedMosqueCubes(fresh.cubes, 10, citizens);
ok('mosque staffed', staffed.length >= 1, String(staffed.length));
// Start 08:00 + 21h20m = 05:20 next day (Dec fajr), still sleep phase edge;
// use 04:00: +20h.
const fajrState = {
  clock: { ...fresh.clock, totalGameSeconds: 20 * 3600 },
  cubes: fresh.cubes, totalMonths: fresh.totalMonths,
  population: 10, citizens,
};
const fajrSel = selectPrayerAttendees(fajrState, staffed, undefined, 'fajr');
ok('fajr wakes all eligible worshippers', fajrSel.length === 10, String(fajrSel.length));
const otherSel = selectPrayerAttendees(fajrState, staffed, undefined, 'dhuhr');
ok('non-fajr at sleep hour still selects none', otherSel.length === 0, String(otherSel.length));
console.log(fails ? `${fails} FAIL` : 'v3520 ok');
process.exit(fails ? 1 : 0);
