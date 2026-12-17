// V3.671: the class "WHY" on the citizen card named a stopped
// maintenance job from the raw job record — a fake-employer /
// crown-on-private / private-second-slot / owner-self / wife /
// dead-employer / child / slotless record pointing at a degraded
// cube claimed «شغله واقف صيانة» for a seat never held. Registered
// seats only (workerCounts law, V3.611); a real registered seat in
// a degraded building still names the stop.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { explainClassAr } from '../src/game/classes';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.671', parseFloat(GAME_VERSION.slice(1)) >= 3.671, GAME_VERSION);

function fixture(kind: string) {
  const s = createFreshGameState(3);
  const tm = s.totalMonths;
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const priv = ['crownOnPrivate', 'privateSecond', 'ownerSelf', 'wife', 'deadEmployer', 'private'].includes(kind);
  const cube: Cube = { ...base, id: 9201,
    degraded: true,
    privateOwnerId: priv ? 7101 : null,
    themeId: kind === 'crownSecond' ? 'house' : 'farm',
    secondThemeId: kind === 'crownSecond' ? 'farm' : null };
  const owner: Citizen = { ...s.citizens[1], id: 7101, wealth: 0, householdId: 711,
    birthMonth: tm - 30, jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, cvFiled: false, spouseId: kind === 'wife' ? 7102 : null };
  const holder: Citizen = { ...s.citizens[0], id: kind === 'ownerSelf' ? 7101 : 7102,
    wealth: 0, householdId: 712,
    birthMonth: kind === 'child' ? tm - 10 : tm - 30,
    cvFiled: false, cvFiledMonth: null,
    spouseId: kind === 'wife' ? 7101 : null,
    employerId: kind === 'fakeEmployer' ? 7999
      : kind === 'crownOnPrivate' ? null : priv ? 7101 : null,
    jobCubeId: cube.id,
    jobSlot: kind === 'slotless' ? null
      : kind === 'privateSecond' ? 1 : kind === 'crownSecond' ? 1 : 0,
    jobThemeId: 'farm' };
  const citizens = kind === 'deadEmployer' ? [holder]
    : kind === 'ownerSelf' ? [holder] : [holder, owner];
  return { tm, cubes: [cube], citizens, holder };
}
const reasons = (kind: string) => {
  const f = fixture(kind);
  return explainClassAr(f.holder, f.citizens, f.cubes, f.tm).reasonsAr.join(' | ');
};

for (const kind of ['fakeEmployer', 'crownOnPrivate', 'privateSecond',
  'ownerSelf', 'wife', 'deadEmployer', 'child', 'slotless']) {
  const r = reasons(kind);
  ok(`${kind} record names no stopped job`, !r.includes('شغله واقف صيانة'), r);
}
for (const kind of ['crown', 'crownSecond', 'private']) {
  const r = reasons(kind);
  ok(`${kind} registered degraded seat names the stop`,
    r.includes('شغله واقف صيانة'), r);
}

console.log(fails ? `${fails} FAIL` : 'v3671 ok');
process.exit(fails ? 1 : 0);
