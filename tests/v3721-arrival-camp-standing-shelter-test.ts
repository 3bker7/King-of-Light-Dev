// V3.721: arrival-camp unhoused list read raw homeCubeId — a
// housing-queue applicant whose stale home id sits on a farm or a
// foreign house was excluded from the camp although every system
// since V3.704 calls him roofless, so no tent ever sheltered him.
// Unhoused must read standing shelter (V3.704 law): standing
// house any slot (degraded keeps residents) or standing hotel.
import { createFreshGameState } from '../src/game/gameState';
import { getUnhousedQueueApplicantIds } from '../src/game/arrivalCamp';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.721', Number(GAME_VERSION.replace('V3.', '')) >= 721, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 100;
const plotId = fresh.cubes[0].id;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 401, birthMonth: TM - 30, householdId: 401,
  spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: TM - 3,
  attrs: { ...template.attrs, health: 90 },
  ...over,
});
const cubesWith = (a: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) =>
    i === 0 ? { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...a } : c);
const unhoused = (cit: Citizen[], cubes: Cube[]) =>
  getUnhousedQueueApplicantIds(cit, TM, cubes).includes(401);

// stale home on farm: roofless, belongs in camp list
ok('stale farm home unhoused', unhoused([mk({ homeCubeId: plotId })], cubesWith({ themeId: 'farm' })));
// foreign house: roofless too
ok('foreign house unhoused', unhoused([mk({ homeCubeId: plotId })],
  cubesWith({ themeId: 'house', owner: 'neighbor' as Cube['owner'] })));
// no home at all: unhoused (control)
ok('no home unhoused', unhoused([mk({})], cubesWith({})));
// degraded hotel does not shelter: unhoused
ok('degraded hotel unhoused', unhoused([mk({ hotelCubeId: plotId })],
  cubesWith({ themeId: 'hotel', degraded: true })));

// standing shelter controls: not in camp list
for (const [name, cit, a] of [
  ['house', mk({ homeCubeId: plotId }), { themeId: 'house' }],
  ['second-slot house', mk({ homeCubeId: plotId }), { themeId: 'farm', secondThemeId: 'house' }],
  ['degraded house', mk({ homeCubeId: plotId }), { themeId: 'house', degraded: true }],
  ['hotel', mk({ hotelCubeId: plotId }), { themeId: 'hotel' }],
  ['second-slot hotel', mk({ hotelCubeId: plotId }), { themeId: 'farm', secondThemeId: 'hotel' }],
] as Array<[string, Citizen, Partial<Cube>]>) {
  ok(`${name} not unhoused`, !unhoused([cit], cubesWith(a)));
}

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3721 arrival-camp standing shelter OK');
