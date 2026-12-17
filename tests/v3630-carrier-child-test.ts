// V3.630 — carrier eligibility trusted raw job/CV records: a child
// holding a job record (or a forged CV stamp) read as an eligible
// transport carrier, although the carrier law says children never
// carry. When the kingdom month is known, age gates eligibility
// before any record. Adult controls keep carrying.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { isEligibleCarrier } from '../src/game/chains';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.630', parseFloat(GAME_VERSION.slice(1)) >= 3.630, GAME_VERSION);

const base: any = createFreshGameState();
const totalMonths = base.totalMonths;
const cubeId = base.cubes.find((c: any) => c.owner === 'player').id;
const citizen = (id: number, patch: any = {}) => ({
  ...base.citizens[0], id, householdId: id, spouseId: null,
  birthMonth: totalMonths - 30, inCamp: false, illness: null,
  jobCubeId: null, jobSlot: 0, jobThemeId: null, employerId: null,
  cvFiled: false, ...patch,
});

// A child with a job record never carries.
ok('child with job record does not carry',
  !isEligibleCarrier(citizen(9301, {
    birthMonth: totalMonths - 10, jobCubeId: cubeId, jobThemeId: 'farm',
  }) as any, totalMonths));
// A child with a CV stamp never carries.
ok('child with CV stamp does not carry',
  !isEligibleCarrier(citizen(9302, {
    birthMonth: totalMonths - 10, cvFiled: true,
  }) as any, totalMonths));
// A 17-year-old with both records still does not carry.
ok('minor with job+CV does not carry',
  !isEligibleCarrier(citizen(9303, {
    birthMonth: totalMonths - 17, jobCubeId: cubeId,
    jobThemeId: 'farm', cvFiled: true,
  }) as any, totalMonths));

// Controls: adults keep carrying by job, by CV, and by age alone.
ok('adult with job carries',
  isEligibleCarrier(citizen(9304, {
    jobCubeId: cubeId, jobThemeId: 'farm',
  }) as any, totalMonths));
ok('adult with CV carries',
  isEligibleCarrier(citizen(9305, { cvFiled: true }) as any, totalMonths));
ok('adult by age carries',
  isEligibleCarrier(citizen(9306) as any, totalMonths));
ok('exactly 18 carries',
  isEligibleCarrier(citizen(9307, {
    birthMonth: totalMonths - 18, cvFiled: true,
  }) as any, totalMonths));

console.log(fails ? `${fails} FAIL` : 'v3630 ok');
process.exit(fails ? 1 : 0);
