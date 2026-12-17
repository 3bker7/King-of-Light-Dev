// V3.720: housed-household head read raw homeCubeId — a stale
// home id on a farm/foreign plot made its holder a "housed head",
// so the housing queue skipped him and his request was cleared
// although every system since V3.704 calls him roofless. Head
// must read standing house (any slot, player land; degraded
// house keeps residents). Hotel tenants stay non-heads: their
// housing request is preserved by design.
import { createFreshGameState } from '../src/game/gameState';
import { getHousedHouseholdHeadIds, countHousedHouseholds } from '../src/game/aging';
import { getHousingQueue } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.720', parseFloat(GAME_VERSION.slice(1)) >= 3.72, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 100;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: TM - 3,
  attrs: { ...template.attrs, health: 90 },
  ...over,
});
const plotId = fresh.cubes[0].id;
const cubesWith = (a: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) =>
    i === 0 ? { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...a } : c);

const solo = (over: Partial<Citizen>) =>
  mk({ id: 401, birthMonth: TM - 30, householdId: 401, ...over });

// stale home on farm: not a head, stays in queue
let cit = [solo({ homeCubeId: plotId })];
let cubes = cubesWith({ themeId: 'farm' });
ok('stale farm home not head', !getHousedHouseholdHeadIds(cit, TM, cubes).has(401));
ok('stale farm home in queue', getHousingQueue(cit, TM, cubes).some((q) => q.applicantId === 401),
  JSON.stringify(getHousingQueue(cit, TM, cubes).map((q) => q.applicantId)));
ok('stale farm home not counted housed', countHousedHouseholds(cit, TM, cubes) === 0);

// foreign house: not a head either
cubes = cubesWith({ themeId: 'house', owner: 'neighbor' as Cube['owner'] });
ok('foreign house not head', !getHousedHouseholdHeadIds(cit, TM, cubes).has(401));
ok('foreign house in queue', getHousingQueue(cit, TM, cubes).some((q) => q.applicantId === 401));

// standing house controls: head, out of queue, counted
for (const [name, a] of [
  ['house', { themeId: 'house' }],
  ['second-slot house', { themeId: 'farm', secondThemeId: 'house' }],
  ['degraded house', { themeId: 'house', degraded: true }],
] as Array<[string, Partial<Cube>]>) {
  cubes = cubesWith(a);
  ok(`${name} head`, getHousedHouseholdHeadIds(cit, TM, cubes).has(401));
  ok(`${name} out of queue`, !getHousingQueue(cit, TM, cubes).some((q) => q.applicantId === 401));
  ok(`${name} counted housed`, countHousedHouseholds(cit, TM, cubes) === 1);
}

// hotel tenant: sheltered but request preserved — not a head, in queue
cit = [solo({ hotelCubeId: plotId })];
cubes = cubesWith({ themeId: 'hotel' });
ok('hotel tenant not head', !getHousedHouseholdHeadIds(cit, TM, cubes).has(401));
ok('hotel tenant keeps queue place', getHousingQueue(cit, TM, cubes).some((q) => q.applicantId === 401));

// married couple on stale home: neither spouse is a housed head
const husband = mk({ id: 402, birthMonth: TM - 32, householdId: 402, spouseId: 403, homeCubeId: plotId });
const wife = mk({ id: 403, gender: 'f', birthMonth: TM - 30, householdId: 402, spouseId: 402, homeCubeId: plotId });
cubes = cubesWith({ themeId: 'farm' });
const heads = getHousedHouseholdHeadIds([husband, wife], TM, cubes);
ok('stale-home couple not heads', !heads.has(402) && !heads.has(403));
cubes = cubesWith({ themeId: 'house' });
const heads2 = getHousedHouseholdHeadIds([husband, wife], TM, cubes);
ok('housed couple co-heads', heads2.has(402) && heads2.has(403));

console.log(fails === 0 ? 'v3720 OK' : `v3720 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
