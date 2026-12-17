// V3.715: the conversation snapshot's housing need read raw
// homeCubeId — a standing-hotel tenant (lodged at registry,
// satisfaction, advisor, card, book, loyalty, provinces, roofs
// mission, people panel and health, V3.702-V3.714) still carried
// the top housing need 85/75 in his conversation, and a stale home
// id on a plot with no house (or a foreign house) hid real
// homelessness from the snapshot.
import { speakerSnapshotOf } from '../src/game/modelWiring';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.715', parseFloat(GAME_VERSION.slice(1)) >= 3.715, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, householdId: 9001, wealth: 100,
  memories: [], preferredVenueCubeId: null, housingRequestMonth: TM,
  ...over,
});
const listener = mk({ id: 92, householdId: 9002, housingRequestMonth: null });
const emptyIdx = fresh.cubes.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const cubesWith = (over: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => (i === emptyIdx ? { ...c, ...over } : c));
const plotId = fresh.cubes[emptyIdx].id;
const housingNeed = (c: Citizen, cubes: Cube[]) =>
  speakerSnapshotOf(c, listener, {
    citizens: [c, listener], cubes, totalMonths: TM, eternalRecord: [],
  }).needs.find((n) => n.key === 'housing')?.level;

const roofless = mk({});
const hotelTenant = mk({ hotelCubeId: plotId });
const staleHome = mk({ homeCubeId: plotId });

const none = housingNeed(roofless, cubesWith({ themeId: 'farm' }));
ok('roofless housing need 85 with request', none === 85, `none=${none}`);
ok('standing-hotel tenant no housing need',
  housingNeed(hotelTenant, cubesWith({ themeId: 'hotel' })) === undefined);
ok('standing-hotel second-slot tenant no housing need',
  housingNeed(hotelTenant, cubesWith({ themeId: 'garden', secondThemeId: 'hotel' })) === undefined);
ok('degraded-hotel tenant housing need like roofless',
  housingNeed(hotelTenant, cubesWith({ themeId: 'hotel', degraded: true })) === none);
ok('stale home on farm housing need like roofless',
  housingNeed(staleHome, cubesWith({ themeId: 'farm' })) === none);
ok('foreign house housing need like roofless',
  housingNeed(staleHome, cubesWith({ themeId: 'house', owner: 'neighbor' as Cube['owner'] })) === none);
ok('standing house no housing need',
  housingNeed(staleHome, cubesWith({ themeId: 'house' })) === undefined);
ok('standing house second slot no housing need',
  housingNeed(staleHome, cubesWith({ themeId: 'garden', secondThemeId: 'house' })) === undefined);
ok('degraded house keeps home, no housing need',
  housingNeed(staleHome, cubesWith({ themeId: 'house', degraded: true })) === undefined);

console.log(fails === 0 ? 'v3715 OK' : `v3715 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
