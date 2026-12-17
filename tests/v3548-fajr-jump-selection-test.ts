// V3.548 — Instinct V3.538: fajr day195 attendance 0 while
// dhuhr/asr/maghrib/isha were 16/10/15/14. Root cause: selection
// read the schedule phase at the tick's landing clock, not at the
// prayer minute. A closed/background page catch-up jump crossing
// fajr (03:45) and landing after 05:00 reads home_morning/commute
// for everyone, so zero worshippers are selected and attendance 0
// is logged at once — V3.520's fajr-wake rule never sees sleep.
// Phase must be judged at the prayer minute itself.
import { createFreshGameState } from '../src/game/gameState';
import { getStaffedMosqueCubes, selectPrayerAttendees } from '../src/game/prayer';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.548', parseFloat(GAME_VERSION.slice(1)) >= 3.548, GAME_VERSION);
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
// Landing clock 06:30 next day: start 08:00 + 22h30m.
const landedState = {
  clock: { ...fresh.clock, totalGameSeconds: 22.5 * 3600 },
  cubes: fresh.cubes, totalMonths: fresh.totalMonths,
  population: 10, citizens,
};
// Fajr minute 225 (03:45, July): judged at the prayer minute the
// worshippers are asleep and fajr wakes them, jump or not.
const fajrSel = selectPrayerAttendees(landedState, staffed, undefined, 'fajr', 225);
ok('fajr jump landing after dawn still selects worshippers', fajrSel.length === 10, String(fajrSel.length));
// Isha minute 1240 (20:40) judged at its minute: evening, selected
// even when the jump lands in sleep hours.
const sleepLanded = {
  ...landedState,
  clock: { ...fresh.clock, totalGameSeconds: 15 * 3600 }, // 23:00
};
const ishaSel = selectPrayerAttendees(sleepLanded, staffed, undefined, 'isha', 1240);
ok('isha jump landing in sleep still selects worshippers', ishaSel.length === 10, String(ishaSel.length));
console.log(fails ? `${fails} FAIL` : 'v3548 ok');
process.exit(fails ? 1 : 0);
