// V3.669: the crown staffing pool read the raw job record — a
// demolished/repurposed/degraded/private-cube/slotless record, or
// the same citizen listed twice, counted as an eligible worker and
// staffed a crown building (production runs) with nobody really
// seated and no CV filed. Registered crown seats only
// (workerCounts law, V3.611); CV holders stay eligible.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.669', parseFloat(GAME_VERSION.slice(1)) >= 3.669, GAME_VERSION);

function fixture(kind: string) {
  const s = createFreshGameState(3);
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const target: Cube = { ...base, id: 9101, degraded: false, privateOwnerId: null,
    themeId: kind === 'crownSecond' ? 'house' : 'farm',
    secondThemeId: kind === 'crownSecond' ? 'farm' : null };
  const record: Cube = { ...base, id: 9102,
    degraded: kind === 'degradedSeat',
    privateOwnerId: kind === 'crownOnPrivate' ? 7001 : null,
    themeId: kind === 'repurposed' ? 'house' : 'farm', secondThemeId: null };
  const mk = (id: number): Citizen => ({ ...s.citizens[0], id, wealth: 0,
    householdId: 700 + id, cvFiled: kind === 'cv', employerId: null, spouseId: null,
    jobCubeId: kind === 'cv' ? null : kind === 'demolished' ? 999999
      : ['degradedSeat', 'repurposed', 'crownOnPrivate'].includes(kind) ? record.id : target.id,
    jobSlot: kind === 'slotless' ? null : kind === 'crownSecond' ? 1 : 0,
    jobThemeId: kind === 'cv' ? null : 'farm' });
  const owner: Citizen = { ...s.citizens[1], id: 7001, wealth: 0, householdId: 701,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    cvFiled: false, spouseId: null };
  const w1 = mk(7002); const w2 = mk(7003);
  const citizens = kind === 'duplicate' ? [w1, w1] : [w1, w2, owner];
  const cubes = [target, record];
  return { target, cubes, citizens };
}
const staffed = (kind: string) => {
  const f = fixture(kind);
  const st = computeStaffing(f.cubes, f.citizens.length, f.citizens);
  const slot = kind === 'crownSecond' ? 1 : 0;
  return { staffed: st.staffedSlots.has(makeSlotKey(f.target.id, slot as 0 | 1)),
    employed: st.totalWorkersEmployed };
};

for (const kind of ['demolished', 'degradedSeat', 'repurposed', 'crownOnPrivate', 'slotless']) {
  const r = staffed(kind);
  ok(`${kind} record does not staff crown building`, !r.staffed && r.employed === 0,
    `staffed=${r.staffed} employed=${r.employed}`);
}
{
  const r = staffed('duplicate');
  ok('same citizen twice does not staff a 2-worker building', !r.staffed,
    `staffed=${r.staffed} employed=${r.employed}`);
}
ok('standing crown first-slot crew still staffs', staffed('crown').staffed);
ok('standing crown second-slot crew still staffs', staffed('crownSecond').staffed);
ok('CV holders still staff', staffed('cv').staffed);

console.log(fails ? `${fails} FAIL` : 'v3669 ok');
process.exit(fails ? 1 : 0);
