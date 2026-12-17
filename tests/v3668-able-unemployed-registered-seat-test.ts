// V3.668: able-unemployed for the «شغل للجميع» mission read the
// raw job record — a fake-employer record on a crown cube, a crown
// claim on a private cube, a private second slot, the owner seated
// as his own employee, the owner's wife, a dead-employer record, or
// a seat in a degraded stopped workplace hid a CV holder with no
// working seat, so the work mission's month could read clean and
// pay its coin. Registered working seats only (workerCounts law,
// V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { countAbleUnemployed } from '../src/game/scenarioMissions';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.668', parseFloat(GAME_VERSION.slice(1)) >= 3.668, GAME_VERSION);

const TM = 36;
function fixture(kind: string) {
  const s = createFreshGameState(3);
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const owner: Citizen = { ...s.citizens[1], id: 7001, wealth: 0, householdId: 701,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    cvFiled: false, spouseId: kind === 'wife' ? 7002 : null, birthMonth: TM - 40 };
  const worker: Citizen = { ...s.citizens[0], id: 7002, wealth: 0, householdId: 700,
    jobCubeId: base.id, jobThemeId: 'farm', birthMonth: TM - 30, cvFiled: true,
    jobSlot: kind === 'privateSecond' ? 1 : 0,
    employerId: ['crown','crownSecond','crownOnPrivate','degraded'].includes(kind) ? null
      : kind === 'ownerSelf' ? 7002 : 7001,
    spouseId: kind === 'wife' ? 7001 : null };
  if (kind === 'crownSecond') worker.jobSlot = 1;
  const priv = !['crown', 'crownSecond', 'fakeEmployer', 'degraded'].includes(kind);
  const cube: Cube = { ...base, degraded: kind === 'degraded',
    privateOwnerId: priv ? (kind === 'ownerSelf' ? 7002 : 7001) : null,
    themeId: kind === 'crownSecond' || kind === 'privateSecond' ? 'house' : 'farm',
    secondThemeId: kind === 'crownSecond' || kind === 'privateSecond' ? 'farm' : null };
  const cubes = s.cubes.map((c) => (c.id === base.id ? cube : c));
  const citizens = kind === 'deadEmployer' ? [worker] : [worker, owner];
  return { worker, cubes, citizens };
}
const count = (kind: string) => {
  const f = fixture(kind);
  return countAbleUnemployed(f.citizens, TM, f.cubes);
};

for (const kind of ['fakeEmployer', 'crownOnPrivate', 'privateSecond', 'ownerSelf', 'wife', 'deadEmployer', 'degraded']) {
  ok(`${kind} CV holder counts able-unemployed`, count(kind) === 1, `n=${count(kind)}`);
}
ok('standing crown first slot not unemployed', count('crown') === 0, `n=${count('crown')}`);
ok('standing crown second slot not unemployed', count('crownSecond') === 0, `n=${count('crownSecond')}`);
ok('registered private employee not unemployed', count('private') === 0, `n=${count('private')}`);

console.log(fails ? `${fails} FAIL` : 'v3668 ok');
process.exit(fails ? 1 : 0);
