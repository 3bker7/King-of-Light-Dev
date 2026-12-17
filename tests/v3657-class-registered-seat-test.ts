// V3.657 — class employment/income read a standing seat only
// (V3.613), not a REGISTERED seat: a phantom-employer record on a
// crown cube, a crown claim on a private cube, a private
// second-slot record, the owner seated as his own employee, the
// owner's spouse, or a child holder each read as employed with a
// monthly wage though no registered seat pays them. Same
// registered-seat law as workingCitizenIds (V3.611).
import { readFileSync } from 'node:fs';
import { buildClassContext, classInputsFor, explainClassAr } from '../src/game/classes';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.657', parseFloat(GAME_VERSION.slice(1)) >= 3.657, GAME_VERSION);

const TM = 200;
const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, name: 'مواطن', householdId: 10, birthMonth: TM - 30,
  homeCubeId: 130, inCamp: false,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 10, opinionOfKing: 0, wageSilver: 0,
  ...patch,
} as Citizen);
const cube = (over: Partial<Cube>): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: null, ...over,
} as Cube);
const owner = citizen({
  id: 900, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
});

const inputs = (citizens: Citizen[], cubes: Cube[], id = 1) =>
  classInputsFor(
    citizens.find((c) => c.id === id) as Citizen,
    buildClassContext(citizens, cubes, undefined, undefined, TM)
  );
const noWork = (n: string, citizens: Citizen[], cubes: Cube[]) => {
  const i = inputs(citizens, cubes);
  ok(n, i.employed === false && i.monthlyIncome === 0,
    `employed=${i.employed} income=${i.monthlyIncome}`);
};

// Controls: real registered seats still class as employed with income.
const crown = inputs([citizen()], [cube({})]);
ok('crown standing seat employed with income',
  crown.employed === true && crown.monthlyIncome > 0,
  `employed=${crown.employed} income=${crown.monthlyIncome}`);
const crownSecond = inputs([citizen({ jobSlot: 1 })],
  [cube({ themeId: 'garden', secondThemeId: 'farm' })]);
ok('crown second-slot seat employed', crownSecond.employed === true,
  `employed=${crownSecond.employed}`);
const priv = inputs([owner, citizen({ employerId: 900 })],
  [cube({ privateOwnerId: 900 })]);
ok('registered private employee employed with income',
  priv.employed === true && priv.monthlyIncome > 0,
  `employed=${priv.employed} income=${priv.monthlyIncome}`);

// Defects: phantom records are not employment and pay no class income.
noWork('phantom employer on crown cube', [citizen({ employerId: 999 })], [cube({})]);
noWork('crown claim on private cube', [owner, citizen()], [cube({ privateOwnerId: 900 })]);
noWork('private second-slot record',
  [owner, citizen({ employerId: 900, jobSlot: 1 })],
  [cube({ themeId: 'garden', secondThemeId: 'farm', privateOwnerId: 900 })]);
{
  const i = inputs(
    [{ ...owner, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm', employerId: 900 }],
    [cube({ privateOwnerId: 900 })], 900);
  ok('owner as own employee', i.employed === false && i.monthlyIncome === 0,
    `employed=${i.employed} income=${i.monthlyIncome}`);
}
noWork('owner spouse record',
  [{ ...owner, spouseId: 1 }, citizen({ employerId: 900, spouseId: 900 })],
  [cube({ privateOwnerId: 900 })]);
noWork('child holder', [citizen({ birthMonth: TM - 10 })], [cube({})]);
noWork('dead employer record',
  [citizen({ employerId: 900 })], [cube({ privateOwnerId: 900 })]);

// Card explanation follows the same law.
const phantomExplain = explainClassAr(
  citizen({ employerId: 999 }), [citizen({ employerId: 999 })], [cube({})], TM);
ok('card explains no wage for phantom record',
  !phantomExplain.reasonsAr.some((r) => r.includes('بأجر شهري')),
  phantomExplain.reasonsAr.join('|'));
const privExplain = explainClassAr(
  citizen({ employerId: 900 }), [owner, citizen({ employerId: 900 })],
  [cube({ privateOwnerId: 900 })], TM);
ok('card still explains private wage',
  privExplain.reasonsAr.some((r) => r.includes('عند صاحب مشروع خاص')),
  privExplain.reasonsAr.join('|'));

// Wiring: class context reads workingCitizenIds, derive passes the month.
const classes = readFileSync(new URL('../src/game/classes.ts', import.meta.url), 'utf8');
ok('class context uses workingCitizenIds', classes.includes('workingCitizenIds(cubes, citizens, totalMonths)'));
ok('derive passes totalMonths',
  classes.includes('buildClassContext(citizens, cubes, privateAds, investmentContracts, totalMonths)'));

console.log(fails === 0 ? 'v3657 OK' : `v3657 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
