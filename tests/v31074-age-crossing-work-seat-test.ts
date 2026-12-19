// V3.1074 — age crossing 64 -> 65 and the work seat. Working age
// is 18..64 (workerCounts denominator), but the live-seat gate only
// checked age >= 18, so a 65+ holder still counted registered and
// working, sat in the crown crew for a wage, and stayed in the CV
// queue. Fix: one shared upper bound (65 exclusive) beside the
// minimum in citizens.ts, read by workerCounts and laborOffice.
import { createFreshGameState } from '../src/game/gameState';
import { getActiveCVs, getCrownCrewAssignments } from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeEmploymentCounts, workingCitizenIds } from '../src/game/workerCounts';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
check('boot stamp >=V3.1074', Number(GAME_VERSION.split('.')[1]) >= 1074, GAME_VERSION);

const s = createFreshGameState(99);
const TM = 100;
const farm = { ...s.cubes[0], owner: 'player' as const, themeId: 'farm' as const, secondThemeId: null, degraded: false, privateOwnerId: null };
const template: any = s.citizens[0];
const mk = (id: number, age: number, seated: boolean): any => ({
  ...template, id, birthMonth: TM - age, householdId: id,
  spouseId: null, parentIds: null, employerId: null,
  jobCubeId: seated ? farm.id : null,
  jobSlot: seated ? 0 : null,
  jobThemeId: seated ? 'farm' : null,
  cvFiled: true, cvFiledMonth: TM - 1,
});

// Control: age 64 seated counts registered + working + crew.
{
  const citizens = [mk(1, 64, true)];
  const counts = computeEmploymentCounts([farm], citizens, TM);
  check('64 seated: registered', counts.registered === 1, `reg ${counts.registered}`);
  check('64 seated: working', workingCitizenIds([farm], citizens, TM).has(1));
  const { crew } = getCrownCrewAssignments(citizens, [farm], 20, TM);
  check('64 seated: crown crew', crew.some((m) => m.citizen.id === 1), `crew ${crew.length}`);
}
// Defect: age 65 seated must not count, work, or draw a wage seat.
{
  const citizens = [mk(1, 65, true)];
  const counts = computeEmploymentCounts([farm], citizens, TM);
  check('65 seated: not registered', counts.registered === 0, `reg ${counts.registered}`);
  check('65 seated: not working', !workingCitizenIds([farm], citizens, TM).has(1));
  check('65: outside working age', counts.workingAge === 0, `wa ${counts.workingAge}`);
  const { crew } = getCrownCrewAssignments(citizens, [farm], 20, TM);
  check('65 seated: no crown wage seat', !crew.some((m) => m.citizen.id === 1),
    `crew ${crew.map((m) => m.citizen.id).join(',')}`);
}
// CV queue: 64 waits, 65 does not.
{
  const cvs = getActiveCVs([mk(1, 64, false), mk(2, 65, false)], TM, [farm]);
  check('CV queue: 64 in, 65 out',
    cvs.some((c) => c.citizenId === 1) && !cvs.some((c) => c.citizenId === 2),
    cvs.map((c) => c.citizenId).join(','));
}
// Crossing: same citizen, month passes 64 -> 65, seat stops counting.
{
  const citizen = mk(1, 64, true);
  const before = computeEmploymentCounts([farm], [citizen], TM);
  const after = computeEmploymentCounts([farm], [citizen], TM + 1);
  check('crossing 64->65: registered then not',
    before.registered === 1 && after.registered === 0,
    `${before.registered} -> ${after.registered}`);
}

// Legacy caller without the kingdom month: no crash, seat shape only.
{
  const { crew } = getCrownCrewAssignments([mk(1, 65, true)], [farm], 20);
  check('legacy no-month caller does not crash', Array.isArray(crew));
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
