// V3.600: a degraded (stopped, unpaid upkeep) house still received
// NEW families from the housing office and counted as free capacity
// in its view/queue reason, although V3.593 already removed it from
// housing capacity and a degraded hotel lodges nobody (V3.557).
// Residents already home keep their home; only new grants stop.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runHousingOffice, housingCapacityView } from '../src/game/housingOffice';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.600', parseFloat(GAME_VERSION.slice(1)) >= 3.600, GAME_VERSION);

const base = createFreshGameState();
const houseCubeId = base.cubes[0].id;
const cubes = (degraded: boolean, secondSlot = false) => base.cubes.map((c, i) => i === 0
  ? {
      ...c, owner: 'player' as const, degraded,
      themeId: (secondSlot ? 'shop' : 'house') as never,
      secondThemeId: (secondSlot ? 'house' : undefined) as never,
    }
  : { ...c, themeId: undefined, secondThemeId: undefined });
// Adults, unhoused, queued for housing.
const citizens = base.citizens.map((c) => ({
  ...c,
  birthMonth: base.totalMonths - 30 * 12,
  homeCubeId: null,
  hotelCubeId: null,
  housingRequestMonth: base.totalMonths - 3,
  spouseId: null,
}));

const stopped = runHousingOffice(citizens as never, cubes(true) as never, base.totalMonths, [], []);
ok('degraded house grants nobody new', stopped.housingGranted === 0, String(stopped.housingGranted));
ok('nobody recorded home in degraded house',
  stopped.citizens.every((c) => c.homeCubeId !== houseCubeId));

const stoppedSecond = runHousingOffice(citizens as never, cubes(true, true) as never, base.totalMonths, [], []);
ok('degraded second-slot house grants nobody', stoppedSecond.housingGranted === 0,
  String(stoppedSecond.housingGranted));

const standing = runHousingOffice(citizens as never, cubes(false) as never, base.totalMonths, [], []);
ok('control: standing house still grants', standing.housingGranted > 0, String(standing.housingGranted));

// View: degraded house is no free capacity, and the line says so.
const view = housingCapacityView(citizens as never, cubes(true) as never, base.totalMonths);
ok('degraded house free places zero', view.freePlaces === 0, String(view.freePlaces));
ok('degraded house capacity zero', view.capacity === 0, String(view.capacity));
ok('view names stopped house truthfully',
  view.linesAr.some((l) => l.includes('مش بيستقبل سكان جداد')),
  view.linesAr.join(' | '));
ok('queue reason does not promise the stopped house',
  !view.queue.some((q) => q.waitingReasonAr.includes('مكان مناسب')),
  view.queue.map((q) => q.waitingReasonAr).join(' | '));

// Residents already home in a house that stops keep their home.
const resident = citizens.map((c, i) => i === 0
  ? { ...c, homeCubeId: houseCubeId, housingRequestMonth: null }
  : c);
const kept = runHousingOffice(resident as never, cubes(true) as never, base.totalMonths, [], []);
ok('existing resident keeps home', kept.citizens[0].homeCubeId === houseCubeId);
const residentView = housingCapacityView(resident as never, cubes(true) as never, base.totalMonths);
ok('existing resident still counted housed', residentView.housed >= 1, String(residentView.housed));

console.log(fails ? `${fails} FAIL` : 'v3600 ok');
process.exit(fails ? 1 : 0);
