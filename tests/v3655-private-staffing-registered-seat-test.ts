// V3.655 — private-building staffing in computeStaffing counted raw
// employer records: a repurposed-theme record, a null-slot record, a
// second-slot record, the owner seated as his own employee, or a
// record naming a dead owner staffed the private slot (production /
// chain legs ran) though no registered seat exists. Same registered-
// seat law as computeEmploymentCounts (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing, makeSlotKey } from '../src/game/production';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.655', parseFloat(GAME_VERSION.slice(1)) >= 3.655, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const cube0 = fresh.cubes.find((c: any) => c.owner === 'player') ?? fresh.cubes[0];
const owner = { ...template, id: 900, spouseId: null, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null, birthMonth: TM - 40 };
const mk = (over: any): any => ({
  ...template, gender: 'm', spouseId: null, parentIds: null,
  employerId: 900, homeCubeId: null, jobCubeId: cube0.id,
  jobSlot: 0, jobThemeId: 'shop', illness: null,
  affinities: [], skills: {}, birthMonth: TM - 30, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === cube0.id
    ? { ...c, owner: 'player', themeId: 'shop', secondThemeId: null,
        privateOwnerId: 900, degraded: false, ...patch }
    : { ...c, themeId: null, secondThemeId: null, privateOwnerId: null });
const staffed = (citizens: any[], cubes: any[], slot: 0 | 1 = 0): boolean =>
  computeStaffing(cubes, citizens.length, citizens).staffedSlots.has(makeSlotKey(cube0.id, slot));

// Control: a real registered private employee staffs the slot.
ok('registered private employee staffs',
  staffed([owner, mk({ id: 1 })], cubesWith({})) === true);

// Defects: phantom records do not staff.
ok('repurposed-theme record does not staff',
  staffed([owner, mk({ id: 1, jobThemeId: 'house' })], cubesWith({})) === false);
ok('null-slot record does not staff',
  staffed([owner, mk({ id: 1, jobSlot: null })], cubesWith({})) === false);
ok('second-slot record does not staff slot 0',
  staffed([owner, mk({ id: 1, jobSlot: 1 })], cubesWith({})) === false);
ok('owner as own employee does not staff',
  staffed([{ ...owner, jobCubeId: cube0.id, jobSlot: 0, jobThemeId: 'shop', employerId: 900 }], cubesWith({})) === false);
ok('dead-owner record does not staff',
  staffed([mk({ id: 1 })], cubesWith({})) === false);
ok('spouse-of-owner record does not staff',
  staffed([{ ...owner, spouseId: 1 }, mk({ id: 1, spouseId: 900 })], cubesWith({})) === false);
// The same single employee must not staff a second private slot too.
ok('one employee does not staff second slot',
  staffed([owner, mk({ id: 1 })],
    cubesWith({ secondThemeId: 'shop' }), 1) === false);

console.log(fails === 0 ? 'RESULT: all passed' : `RESULT: ${fails} failed`);
process.exit(fails === 0 ? 0 : 1);
