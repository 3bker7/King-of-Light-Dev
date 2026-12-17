// V3.557: a degraded (stopped, unpaid upkeep) hotel still granted
// temporary lodging and emptied the arrival camp, although a degraded
// building serves no one (spending venue rule) and grants no standing
// benefit (V3.552). Families were recorded roofed in a stopped hotel.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runHousingOffice, housingCapacityView } from '../src/game/housingOffice';
import { getUnhousedQueueApplicantIds } from '../src/game/arrivalCamp';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.557', parseFloat(GAME_VERSION.slice(1)) >= 3.557, GAME_VERSION);

const base = createFreshGameState();
const hotelCubeId = base.cubes[0].id;
const cubes = (degraded: boolean) => base.cubes.map((c, i) => i === 0
  ? { ...c, owner: 'player' as const, themeId: 'hotel' as never, secondThemeId: undefined, degraded }
  : { ...c, themeId: undefined, secondThemeId: undefined });
// Adults, unhoused, queued for housing; no houses anywhere.
const citizens = base.citizens.map((c) => ({
  ...c,
  birthMonth: base.totalMonths - 30 * 12,
  homeCubeId: null,
  hotelCubeId: null,
  housingRequestMonth: base.totalMonths - 3,
  spouseId: null,
}));

const stopped = runHousingOffice(citizens as never, cubes(true) as never, base.totalMonths, [], []);
ok('degraded hotel grants no lodging', stopped.hotelGranted === 0, String(stopped.hotelGranted));
ok('nobody recorded in degraded hotel',
  stopped.citizens.every((c) => c.hotelCubeId == null));

const standing = runHousingOffice(citizens as never, cubes(false) as never, base.totalMonths, [], []);
ok('standing hotel still lodges', standing.hotelGranted > 0, String(standing.hotelGranted));

// A resident whose hotel stops is no longer roofed there.
const lodged = citizens.map((c, i) => i === 0 ? { ...c, hotelCubeId } : c);
const view = housingCapacityView(lodged as never, cubes(true) as never, base.totalMonths);
ok('degraded hotel resident not counted roofed', view.hotelResidents === 0, String(view.hotelResidents));
ok('degraded hotel resident back in unhoused queue',
  getUnhousedQueueApplicantIds(lodged as never, base.totalMonths, cubes(true) as never).includes(lodged[0].id));

console.log(fails ? `${fails} FAIL` : 'v3557 ok');
process.exit(fails ? 1 : 0);
