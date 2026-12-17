// V3.646 — land-request applicant job label in Inspector read raw
// jobThemeId: an applicant seated in a degraded stopped workplace, a
// demolished/repurposed workplace, or a child holding a record was
// shown with a job name though nobody works there. Same
// registered-seat law as workingCitizenIds (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import * as workplaceNaming from '../src/game/workplaceNaming';
import { readFileSync } from 'node:fs';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.646', parseFloat(GAME_VERSION.slice(1)) >= 3.646, GAME_VERSION);

const label = (workplaceNaming as any).landApplicantJobLabelAr;
ok('landApplicantJobLabelAr exists', typeof label === 'function');

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const cube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  birthMonth: TM - 30, ...over,
});
const worker = (over: any = {}): any => mk({
  id: 1, householdId: 901, jobCubeId: cube.id, jobSlot: 0,
  jobThemeId: 'farm', ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === cube.id
    ? { ...c, themeId: 'farm', secondThemeId: null, privateOwnerId: null, degraded: false, ...patch }
    : c);
const n = (citizen: any, cubes: any[]) =>
  typeof label === 'function' ? label(citizen, cubes, [citizen], TM) : '<missing>';

ok('standing worker shows job name', n(worker(), cubesWith({})) === 'مزرعة خضروات',
  String(n(worker(), cubesWith({}))));
ok('second-slot standing worker shows job name',
  n(worker({ jobSlot: 1 }), cubesWith({ themeId: 'wheat_farm', secondThemeId: 'farm' })) === 'مزرعة خضروات');
ok('degraded worker named stopped, not working',
  n(worker(), cubesWith({ degraded: true })) === 'شغله واقف صيانة',
  String(n(worker(), cubesWith({ degraded: true }))));
ok('demolished workplace applicant is job seeker',
  n(worker({ jobCubeId: 99999 }), cubesWith({})) === 'باحث عن عمل',
  String(n(worker({ jobCubeId: 99999 }), cubesWith({}))));
ok('repurposed workplace applicant is job seeker',
  n(worker(), cubesWith({ themeId: 'wheat_farm' })) === 'باحث عن عمل',
  String(n(worker(), cubesWith({ themeId: 'wheat_farm' }))));
ok('child record holder is minor, not worker',
  n(worker({ birthMonth: TM - 10 }), cubesWith({})) === 'قاصر — لا يبحث عن عمل',
  String(n(worker({ birthMonth: TM - 10 }), cubesWith({}))));
ok('adult without record is job seeker',
  n(mk({ id: 2, householdId: 902 }), cubesWith({})) === 'باحث عن عمل');

const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok('inspector applicant label reads registered label',
  inspector.includes('landApplicantJobLabelAr(applicant, state.cubes, state.citizens, state.totalMonths)'));
ok('raw applicant jobThemeId label gone from inspector',
  !inspector.includes('STRINGS.themes[applicant.jobThemeId].name'));

console.log(fails ? `${fails} FAIL` : 'v3646 ok');
process.exit(fails ? 1 : 0);
