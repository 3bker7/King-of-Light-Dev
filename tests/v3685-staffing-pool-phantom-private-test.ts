// V3.685: computeStaffing's eligible pool excluded ANY raw
// employerId record before the CV check — a fake-employer,
// private-second-slot, owner-as-own-employee, owner's-wife or
// dead-employer record, or a seat in a degraded stopped private
// workplace, kept a CV holder out of the crown pool forever, so a
// crown building stayed unstaffed despite real job-seekers. Only a
// registered working private seat (workerCounts law, V3.611) is
// protected from the pool; phantom/stopped holders with a CV are
// eligible, like crown matching V3.672.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.685', parseFloat(GAME_VERSION.slice(1)) >= 3.685, GAME_VERSION);

function fixture(kind: string) {
  const s = createFreshGameState(3);
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const target: Cube = { ...base, id: 9101, degraded: false, privateOwnerId: null,
    themeId: 'farm', secondThemeId: null };
  const priv: Cube = { ...base, id: 9102, degraded: kind === 'degradedPrivate',
    privateOwnerId: 7001, themeId: 'farm', secondThemeId: null };
  const mk = (id: number): Citizen => ({ ...s.citizens[0], id, wealth: 0,
    householdId: 700 + id, cvFiled: true, spouseId: kind === 'wife' ? 7001 : null,
    employerId: kind === 'fakeEmployer' ? 9999 : kind === 'ownerSelf' ? id : 7001,
    jobCubeId: priv.id, jobSlot: kind === 'privateSecond' ? 1 : 0,
    jobThemeId: 'farm' });
  const owner: Citizen = { ...s.citizens[1], id: 7001, wealth: 0, householdId: 701,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    cvFiled: false, spouseId: kind === 'wife' ? 7002 : null };
  const citizens = kind === 'deadEmployer'
    ? [mk(7002), mk(7003)] : [mk(7002), mk(7003), owner];
  return { target, cubes: [target, priv], citizens };
}
const staffed = (kind: string) => {
  const f = fixture(kind);
  const st = computeStaffing(f.cubes, f.citizens.length, f.citizens);
  return st.staffedSlots.has(makeSlotKey(f.target.id, 0));
};

for (const kind of ['fakeEmployer', 'privateSecond', 'ownerSelf', 'wife',
  'deadEmployer', 'degradedPrivate']) {
  ok(`${kind} CV holder is eligible for crown pool`, staffed(kind));
}
ok('real private employee still protected from crown pool', !staffed('realPrivate'));

console.log(fails ? `${fails} FAIL` : 'v3685 ok');
process.exit(fails ? 1 : 0);
