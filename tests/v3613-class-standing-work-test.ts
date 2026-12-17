// V3.613: citizen class derivation counted raw job records — a
// worker seated in a degraded stopped building (produces nothing,
// paid no wage) or a demolished/repurposed workplace read as
// employed with monthly income, so his card classed him working
// and explained a wage never paid. Class must read standing
// workplaces only, like V3.611 goals and V3.612 defection.
import { buildClassContext, classInputsFor, deriveCitizenClasses, explainClassAr } from '../src/game/classes';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.613', parseFloat(GAME_VERSION.slice(1)) >= 3.613, GAME_VERSION);

const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, name: 'مواطن', householdId: 10, birthMonth: -360,
  homeCubeId: 130, inCamp: false,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 10, opinionOfKing: 0, wageSilver: 0,
  ...patch,
} as Citizen);
const cube = (over: Partial<Cube>): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  row: 0, col: 0, degraded: false, ...over,
} as Cube);

const inputs = (c: Citizen, cubes: Cube[]) =>
  classInputsFor(c, buildClassContext([c], cubes));
const klass = (c: Citizen, cubes: Cube[]) =>
  deriveCitizenClasses([c], cubes, 10).get(c.id);

const standing = inputs(citizen(), [cube({})]);
const degraded = inputs(citizen(), [cube({ degraded: true })]);
const degradedSecond = inputs(citizen({ jobSlot: 1 }),
  [cube({ themeId: 'garden', secondThemeId: 'farm', degraded: true })]);
const demolished = inputs(citizen(), [cube({ themeId: 'garden' })]);
const jobless = inputs(citizen({ jobCubeId: null, jobThemeId: null }), [cube({})]);
const standingSecond = inputs(citizen({ jobSlot: 1 }),
  [cube({ themeId: 'garden', secondThemeId: 'farm' })]);

ok('degraded workplace is not employment', degraded.employed === false,
  `employed=${degraded.employed}`);
ok('degraded workplace pays no class income', degraded.monthlyIncome === 0,
  `income=${degraded.monthlyIncome} standing=${standing.monthlyIncome}`);
ok('degraded second-slot is not employment', degradedSecond.employed === false && degradedSecond.monthlyIncome === 0,
  `employed=${degradedSecond.employed} income=${degradedSecond.monthlyIncome}`);
ok('demolished workplace is not employment', demolished.employed === false && demolished.monthlyIncome === 0,
  `employed=${demolished.employed} income=${demolished.monthlyIncome}`);
ok('degraded worker classes as jobless', klass(citizen(), [cube({ degraded: true })]) === klass(citizen({ jobCubeId: null, jobThemeId: null }), [cube({})]),
  `degraded=${klass(citizen(), [cube({ degraded: true })])} jobless=${klass(citizen({ jobCubeId: null, jobThemeId: null }), [cube({})])}`);
ok('standing workplace still employed with income', standing.employed === true && standing.monthlyIncome > 0,
  `employed=${standing.employed} income=${standing.monthlyIncome}`);
ok('standing second-slot still employed', standingSecond.employed === true && standingSecond.monthlyIncome === standing.monthlyIncome,
  `employed=${standingSecond.employed} income=${standingSecond.monthlyIncome}`);

const degradedExplain = explainClassAr(citizen(), [citizen()], [cube({ degraded: true })], 10);
ok('card does not explain a wage for degraded seat',
  !degradedExplain.reasonsAr.some((r) => r.includes('بأجر شهري')),
  degradedExplain.reasonsAr.join('|'));
const standingExplain = explainClassAr(citizen(), [citizen()], [cube({})], 10);
ok('card still explains standing wage',
  standingExplain.reasonsAr.some((r) => r.includes('بأجر شهري')),
  standingExplain.reasonsAr.join('|'));

console.log(fails === 0 ? 'v3613 OK' : `v3613 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
