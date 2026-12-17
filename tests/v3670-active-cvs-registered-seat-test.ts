// V3.670: the active-CV queue read the raw job record — a CV holder
// with a fake-employer / crown-on-private / private-second-slot /
// owner-self / wife / dead-employer record, or a degraded seat, was
// hidden from the labour queue (advisor, inspector, business
// signals, wage-pressure waiters) although no wage reaches him.
// Registered working seats only (workerCounts law, V3.611); a real
// standing crown first/second seat and a registered private
// employee stay out of the queue.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getActiveCVs, computeWaitingByTheme } from '../src/game/laborOffice';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.670', parseFloat(GAME_VERSION.slice(1)) >= 3.670, GAME_VERSION);

function fixture(kind: string) {
  const s = createFreshGameState(3);
  const tm = s.totalMonths;
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const priv = ['crownOnPrivate', 'privateSecond', 'ownerSelf', 'wife', 'deadEmployer', 'private'].includes(kind);
  const cube: Cube = { ...base, id: 9201,
    degraded: kind === 'degradedSeat',
    privateOwnerId: priv ? 7101 : null,
    themeId: kind === 'crownSecond' ? 'house' : 'farm',
    secondThemeId: kind === 'crownSecond' ? 'farm' : null };
  const owner: Citizen = { ...s.citizens[1], id: 7101, wealth: 0, householdId: 711,
    birthMonth: tm - 30, jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, cvFiled: false, spouseId: kind === 'wife' ? 7102 : null };
  const holder: Citizen = { ...s.citizens[0], id: kind === 'ownerSelf' ? 7101 : 7102,
    wealth: 0, householdId: 712, birthMonth: tm - 30,
    cvFiled: true, cvFiledMonth: tm - 3,
    spouseId: kind === 'wife' ? 7101 : null,
    employerId: kind === 'fakeEmployer' ? 7999
      : kind === 'crownOnPrivate' ? null : priv ? 7101 : null,
    jobCubeId: kind === 'demolished' ? 999999 : cube.id,
    jobSlot: kind === 'privateSecond' ? 1 : kind === 'crownSecond' ? 1 : 0,
    jobThemeId: 'farm' };
  const citizens = kind === 'deadEmployer' ? [holder]
    : kind === 'ownerSelf' ? [holder] : [holder, owner];
  return { tm, cubes: [cube], citizens, holderId: holder.id };
}
const queued = (kind: string) => {
  const f = fixture(kind);
  const cvs = getActiveCVs(f.citizens, f.tm, f.cubes);
  const waiting = computeWaitingByTheme(f.citizens, f.tm, f.cubes);
  const waiters = Object.values(waiting).reduce((a, b) => a + b, 0);
  return { inQueue: cvs.some((c) => c.citizenId === f.holderId), waiters };
};

for (const kind of ['fakeEmployer', 'crownOnPrivate', 'privateSecond',
  'ownerSelf', 'wife', 'deadEmployer', 'degradedSeat', 'demolished']) {
  const r = queued(kind);
  ok(`${kind} CV holder stays in labour queue`, r.inQueue && r.waiters === 1,
    `inQueue=${r.inQueue} waiters=${r.waiters}`);
}
for (const kind of ['crown', 'crownSecond', 'private']) {
  const r = queued(kind);
  ok(`${kind} registered seat stays out of queue`, !r.inQueue && r.waiters === 0,
    `inQueue=${r.inQueue} waiters=${r.waiters}`);
}

console.log(fails ? `${fails} FAIL` : 'v3670 ok');
process.exit(fails ? 1 : 0);
