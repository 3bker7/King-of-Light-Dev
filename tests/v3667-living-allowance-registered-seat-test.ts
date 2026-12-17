// V3.667: living-allowance income read the slot theme of any job
// record in a standing player cube — a fake-employer record on a
// crown cube, a crown claim on a private cube, a private second
// slot, the owner seated as his own employee, the owner's wife, or
// a dead-employer record was measured as earning a wage nobody
// pays, shrinking the household allowance gap. Registered working
// seats only (workerCounts law, V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { measureHouseholdIncome } from '../src/game/livingAllowance';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.667', parseFloat(GAME_VERSION.slice(1)) >= 3.667, GAME_VERSION);

const TM = 36;
function fixture(kind: string) {
  const s = createFreshGameState(3);
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const owner: Citizen = { ...s.citizens[1], id: 7001, wealth: 0, householdId: 701,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    spouseId: kind === 'wife' ? 7002 : null, birthMonth: TM - 40 };
  const worker: Citizen = { ...s.citizens[0], id: 7002, wealth: 0, householdId: 700,
    jobCubeId: base.id, jobThemeId: 'farm', birthMonth: TM - 30,
    jobSlot: kind === 'privateSecond' ? 1 : 0,
    employerId: ['crown','crownSecond','crownOnPrivate'].includes(kind) ? null
      : kind === 'ownerSelf' ? 7002 : 7001,
    spouseId: kind === 'wife' ? 7001 : null };
  if (kind === 'crownSecond') worker.jobSlot = 1;
  const priv = !['crown', 'crownSecond', 'fakeEmployer'].includes(kind);
  const cube: Cube = { ...base, degraded: false,
    privateOwnerId: priv ? (kind === 'ownerSelf' ? 7002 : 7001) : null,
    themeId: kind === 'crownSecond' || kind === 'privateSecond' ? 'house' : 'farm',
    secondThemeId: kind === 'crownSecond' || kind === 'privateSecond' ? 'farm' : null };
  const cubes = s.cubes.map((c) => (c.id === base.id ? cube : c));
  const citizens = kind === 'deadEmployer' ? [worker] : [worker, owner];
  return { worker, cubes, citizens };
}
const measure = (kind: string) => {
  const f = fixture(kind);
  return measureHouseholdIncome({ members: [f.worker], citizens: f.citizens,
    cubes: f.cubes, minimumWageGold: 12, totalMonths: TM } as never);
};

for (const kind of ['fakeEmployer', 'crownOnPrivate', 'privateSecond', 'ownerSelf', 'wife', 'deadEmployer']) {
  ok(`${kind} record earns no measured wage`, measure(kind) === 0, `income=${measure(kind)}`);
}
ok('standing crown first slot keeps wage 12', measure('crown') === 12, `income=${measure('crown')}`);
ok('standing crown second slot keeps wage 12', measure('crownSecond') === 12, `income=${measure('crownSecond')}`);
ok('registered private employee keeps measured wage', measure('private') > 0, `income=${measure('private')}`);

console.log(fails ? `${fails} FAIL` : 'v3667 ok');
process.exit(fails ? 1 : 0);
