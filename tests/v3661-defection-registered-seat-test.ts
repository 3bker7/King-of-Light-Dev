// V3.661: household defection loyalty read a standing workplace
// only (V3.612), not a registered seat — a phantom-employer record
// on a crown cube, a crown claim on a private cube, a private
// second-slot record, the owner seated as his own employee, his
// spouse, or a dead employer escaped the unemployment penalty and
// took the wage-arrears hit for a wage never paid. Loyalty must
// read workingCitizenIds, like V3.611 goals.
import { assessHousehold, type DefectionContext } from '../src/game/defection';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.661', parseFloat(GAME_VERSION.slice(1)) >= 3.661, GAME_VERSION);

const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, name: 'مواطن', householdId: 10, birthMonth: -360,
  homeCubeId: 130, inCamp: false,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 500, opinionOfKing: 0,
  needHistory7: [80, 80, 80], cvFiled: false, cvFiledMonth: null,
  deniedLandMonth: null, illness: null, memories: [],
  traits: { ambition: 'balanced' } as Citizen['traits'],
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
const cube = (over: Partial<Cube>): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  degraded: false, privateOwnerId: null, ...over,
} as Cube);
const owner = citizen({ id: 99, householdId: 20, jobThemeId: null, jobCubeId: null });
const assess = (cs: Citizen[], cubes: Cube[], arrears = 0, all: Citizen[] = cs) =>
  assessHousehold(10, cs, {
    totalMonths: 10, satisfaction: 55, reputation: 55,
    taxPolicy: { mode: 'none', percent: 0 },
    arrears, cubes, citizens: all,
  } as DefectionContext);

const standing = assess([citizen()], [cube({})]);
const jobless = assess([citizen({ jobCubeId: null, jobThemeId: null })], [cube({})]);
const cases: Array<[string, Citizen, Cube, Citizen[]]> = [
  ['phantom employer on crown cube', citizen({ employerId: 99 }), cube({}), [citizen({ employerId: 99 }), owner]],
  ['crown claim on private cube', citizen(), cube({ privateOwnerId: 99 }), [citizen(), owner]],
  ['private second slot', citizen({ jobSlot: 1, employerId: 99 }), cube({ themeId: 'garden', secondThemeId: 'farm', privateOwnerId: 99 }), [citizen({ jobSlot: 1, employerId: 99 }), owner]],
  ['owner as own employee', citizen({ id: 99, employerId: 99 }), cube({ privateOwnerId: 99 }), [citizen({ id: 99, employerId: 99 })]],
  ['owner spouse', citizen({ employerId: 99, spouseId: 99 }), cube({ privateOwnerId: 99 }), [citizen({ employerId: 99, spouseId: 99 }), owner]],
  ['dead employer', citizen({ employerId: 99 }), cube({ privateOwnerId: 99 }), [citizen({ employerId: 99 })]],
];
for (const [name, c, cb, all] of cases) {
  const a = assess([c], [cb], 0, all);
  ok(`${name} counts as no work`, a.score === jobless.score,
    `${name}=${a.score} jobless=${jobless.score} standing=${standing.score}`);
  const arr = assess([c], [cb], 400, all);
  ok(`${name} family not hit by arrears`, !arr.reasonsAr.some((r) => r.includes('متأخرات')),
    arr.reasonsAr.join('|'));
}
// Controls: registered crown first/second slot and private employee.
const standingSecond = assess([citizen({ jobSlot: 1 })],
  [cube({ themeId: 'garden', secondThemeId: 'farm' })]);
ok('standing second-slot still employed', standingSecond.score === standing.score,
  `standingSecond=${standingSecond.score} standing=${standing.score}`);
const priv = assess([citizen({ employerId: 99 })], [cube({ privateOwnerId: 99 })], 0,
  [citizen({ employerId: 99 }), owner]);
ok('registered private employee still employed', priv.score === standing.score,
  `priv=${priv.score} standing=${standing.score}`);
ok('standing workplace still employed', standing.score > jobless.score,
  `standing=${standing.score} jobless=${jobless.score}`);

console.log(fails === 0 ? 'v3661 OK' : `v3661 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
