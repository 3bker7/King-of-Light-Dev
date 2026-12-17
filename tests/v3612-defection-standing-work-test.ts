// V3.612: household defection loyalty counted raw job records —
// a worker seated in a degraded stopped building (produces
// nothing, paid no wage) or a demolished/repurposed workplace
// counted as employed, so the family escaped the unemployment
// penalty and took the wage-arrears hit for a wage never paid.
// Loyalty must read standing workplaces only, like V3.611 goals.
import { readFileSync } from 'node:fs';
import { assessHousehold, type DefectionContext } from '../src/game/defection';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.612', parseFloat(GAME_VERSION.slice(1)) >= 3.612, GAME_VERSION);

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
  degraded: false, ...over,
} as Cube);
const ctx = (cubes: Cube[], arrears = 0): DefectionContext => ({
  totalMonths: 10, satisfaction: 55, reputation: 55,
  taxPolicy: { mode: 'none', percent: 0 } as DefectionContext['taxPolicy'],
  arrears, cubes,
} as DefectionContext);
const assess = (cs: Citizen[], cubes: Cube[], arrears = 0) =>
  assessHousehold(10, cs, ctx(cubes, arrears));

const standing = assess([citizen()], [cube({})]);
const degraded = assess([citizen()], [cube({ degraded: true })]);
const degradedSecond = assess([citizen({ jobSlot: 1 })],
  [cube({ themeId: 'garden', secondThemeId: 'farm', degraded: true })]);
const demolished = assess([citizen()], [cube({ themeId: 'garden' })]);
const jobless = assess([citizen({ jobCubeId: null, jobThemeId: null })], [cube({})]);
const standingSecond = assess([citizen({ jobSlot: 1 })],
  [cube({ themeId: 'garden', secondThemeId: 'farm' })]);

ok('degraded workplace counts as no work', degraded.score === jobless.score,
  `degraded=${degraded.score} jobless=${jobless.score} standing=${standing.score}`);
ok('degraded second-slot counts as no work', degradedSecond.score === jobless.score,
  `degradedSecond=${degradedSecond.score} jobless=${jobless.score}`);
ok('demolished workplace counts as no work', demolished.score === jobless.score,
  `demolished=${demolished.score} jobless=${jobless.score}`);
ok('degraded worker family hears unemployment reason',
  degraded.reasonsAr.some((r) => r.includes('بلا عمل')), degraded.reasonsAr.join('|'));
ok('standing workplace still employed', standing.score > jobless.score,
  `standing=${standing.score} jobless=${jobless.score}`);
ok('standing second-slot still employed', standingSecond.score === standing.score,
  `standingSecond=${standingSecond.score} standing=${standing.score}`);

// Wage arrears hit only families actually earning a wage.
const standingArrears = assess([citizen()], [cube({})], 400);
const degradedArrears = assess([citizen()], [cube({ degraded: true })], 400);
ok('arrears do not hit degraded-seated family as wage earners',
  !degradedArrears.reasonsAr.some((r) => r.includes('متأخرات')),
  degradedArrears.reasonsAr.join('|'));
ok('arrears still hit standing wage family',
  standingArrears.reasonsAr.some((r) => r.includes('متأخرات')),
  standingArrears.reasonsAr.join('|'));

// Live callers pass the cubes so the law applies in play.
for (const f of ['src/game/monthlyProcessor.ts', 'src/game/integrationAudit.ts']) {
  const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  ok(`${f} passes cubes to defection`, /defection[\s\S]{0,400}cubes/.test(src) || src.includes('cubes,'));
}

console.log(fails === 0 ? 'v3612 OK' : `v3612 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
