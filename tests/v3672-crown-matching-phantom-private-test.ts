// V3.672: crown labor matching protected ANY employerId record as
// a private employee and never cleared it — a fake-employer /
// private-second-slot / owner-self / wife / dead-employer record,
// or a seat in a degraded stopped private workplace, was never
// hired into a vacant crown seat despite sitting in the active CV
// queue (V3.670). Protection reads a registered working seat only
// (workerCounts law, V3.611); a real private employee is not poached.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runLaborMatching } from '../src/game/laborOffice';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.672', parseFloat(GAME_VERSION.slice(1)) >= 3.672, GAME_VERSION);

function fixture(kind: string) {
  const s = createFreshGameState(3);
  const tm = s.totalMonths;
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const crown: Cube = { ...base, id: 9201, degraded: false,
    privateOwnerId: null, themeId: 'farm', secondThemeId: null };
  const priv: Cube = { ...base, id: 9202,
    degraded: kind === 'degradedPrivate',
    privateOwnerId: 7101, themeId: 'farm',
    secondThemeId: kind === 'privateSecond' ? 'farm' : null };
  const owner: Citizen = { ...s.citizens[1], id: 7101, wealth: 0, householdId: 711,
    birthMonth: tm - 30, jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, cvFiled: false, spouseId: kind === 'wife' ? 7102 : null };
  const holder: Citizen = { ...s.citizens[0], id: kind === 'ownerSelf' ? 7101 : 7102,
    wealth: 0, householdId: 712, birthMonth: tm - 30,
    cvFiled: true, cvFiledMonth: tm - 6,
    spouseId: kind === 'wife' ? 7101 : null,
    employerId: kind === 'fakeEmployer' ? 7999 : 7101,
    jobCubeId: kind === 'fakeEmployer' ? crown.id : priv.id,
    jobSlot: kind === 'privateSecond' ? 1 : 0,
    jobThemeId: 'farm', jobSinceMonth: tm - 6 };
  const citizens = kind === 'deadEmployer' || kind === 'ownerSelf'
    ? [holder] : [holder, owner];
  return { tm, cubes: [crown, priv], citizens, holder };
}
const run = (kind: string) => {
  const f = fixture(kind);
  const r = runLaborMatching(f.citizens, f.cubes, 10, f.tm);
  return { ...f, r, after: r.citizens.find((c) => c.id === f.holder.id)! };
};

for (const kind of ['fakeEmployer', 'privateSecond', 'ownerSelf',
  'wife', 'deadEmployer', 'degradedPrivate']) {
  const { after, r } = run(kind);
  ok(`${kind} phantom record hired into vacant crown seat`,
    after.jobCubeId === 9201 && after.employerId === null && r.assignedCount >= 1,
    JSON.stringify({ job: after.jobCubeId, emp: after.employerId, n: r.assignedCount }));
}
{
  const { after, r } = run('private');
  ok('real private employee not poached',
    after.jobCubeId === 9202 && after.employerId === 7101 && r.assignedCount === 0,
    JSON.stringify({ job: after.jobCubeId, emp: after.employerId, n: r.assignedCount }));
}

console.log(fails ? `${fails} FAIL` : 'v3672 ok');
process.exit(fails ? 1 : 0);
