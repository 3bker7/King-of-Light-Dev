// V3.629 — the unstaffed-building alert counted raw job records
// by cube+theme: a child holder, a worker seated in the other
// slot, or a crew in a degraded stopped building read as working
// crew, so the "!" card could hide the alert or state a crew /
// missing count that is not real. Crew now means a registered
// adult seat in that exact standing slot. Standing first/second
// slot controls keep their true counts.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.629', parseFloat(GAME_VERSION.slice(1)) >= 3.629, GAME_VERSION);

const base: any = createFreshGameState();
const totalMonths = base.totalMonths;
const cubeId = base.cubes.find((c: any) => c.owner === 'player').id;

const citizen = (id: number, patch: any = {}) => ({
  ...base.citizens[0], id, householdId: id, spouseId: null,
  birthMonth: totalMonths - 30,
  jobCubeId: cubeId, jobSlot: 0, jobThemeId: 'farm', employerId: null,
  ...patch,
});
const alertsFor = (citizens: any[], cubePatch: any = {}) => {
  const cubes = base.cubes.map((c: any) =>
    c.id === cubeId
      ? { ...c, owner: 'player', themeId: 'farm', secondThemeId: null,
          degraded: false, shortage: null, secondShortage: null,
          privateOwnerId: null, ...cubePatch }
      : c);
  return deriveBuildingAlerts({
    cubes, citizens, landRequests: [], totalMonths,
    population: citizens.length,
  } as any).filter((a) => a.cubeId === cubeId);
};
const unstaffed = (citizens: any[], cubePatch: any = {}) =>
  alertsFor(citizens, cubePatch).find((a) => a.kind === 'unstaffed');

// Farm needs 2. One real adult + one child record is NOT a crew.
const childCrew = unstaffed([
  citizen(9201),
  citizen(9202, { birthMonth: totalMonths - 10 }),
]);
ok('child record does not complete crew', !!childCrew,
  JSON.stringify(alertsFor([citizen(9201), citizen(9202, { birthMonth: totalMonths - 10 })])));
ok('child crew count is honest', !!childCrew && childCrew.detailAr.includes('ويعمل فيه 1 عامل الآن'),
  childCrew?.detailAr);
ok('child crew missing count is honest', !!childCrew && childCrew.detailAr.includes('ينقص 1'),
  childCrew?.detailAr);

// A worker seated in slot 1 does not crew the slot-0 farm.
const wrongSlot = unstaffed([
  citizen(9203),
  citizen(9204, { jobSlot: 1 }),
], { secondThemeId: 'garden' });
ok('other-slot worker does not complete crew', !!wrongSlot && wrongSlot.slot === 0,
  JSON.stringify(alertsFor([citizen(9203), citizen(9204, { jobSlot: 1 })], { secondThemeId: 'garden' })));
ok('other-slot crew count is honest', !!wrongSlot && wrongSlot.detailAr.includes('ويعمل فيه 1 عامل الآن'),
  wrongSlot?.detailAr);

// A degraded stopped farm has nobody working in it now.
const degraded = unstaffed([citizen(9205), citizen(9206)], { degraded: true });
ok('degraded crew count is zero', !!degraded && degraded.detailAr.includes('ويعمل فيه 0 عامل الآن'),
  degraded?.detailAr);

// Controls: two standing adults really crew the farm (no alert),
// in the first slot and in the second slot alike.
ok('standing first-slot crew: no unstaffed alert',
  !unstaffed([citizen(9207), citizen(9208)]));
ok('standing second-slot crew: no unstaffed alert',
  !alertsFor(
    [citizen(9209, { jobSlot: 1 }), citizen(9210, { jobSlot: 1 })],
    { themeId: 'garden', secondThemeId: 'farm' },
  ).some((a) => a.kind === 'unstaffed' && a.slot === 1));

console.log(fails ? `${fails} FAIL` : 'v3629 ok');
process.exit(fails ? 1 : 0);
