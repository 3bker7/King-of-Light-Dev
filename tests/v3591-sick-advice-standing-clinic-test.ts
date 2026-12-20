// V3.591: population-dashboard sick advice counted a degraded
// (maintenance-stopped) clinic as a treating clinic — "open the
// existing clinic and follow treatment" — although a stopped
// clinic treats nobody. Standing clinic advice unchanged; no
// clinic still routes to build.
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.591', parseFloat(GAME_VERSION.slice(1)) >= 3.591, GAME_VERSION);

const citizen = (over: Record<string, unknown>) => ({
  id: 1, name: 'مواطن', birthMonth: 70, jobCubeId: null, jobSlot: null,
  jobThemeId: null, employerId: null, homeCubeId: 7, householdId: 1,
  spouseId: null, illness: { kind: 'fever' }, ...over,
});
// V3.1361: the standing clinic needs its doctor seated
// (cvFiled) to keep the treatment advice — a doctorless
// clinic is named doctorless instead.
const sickStat = (cubes: unknown[]) => populationDashboard({
  totalMonths: 100, cubes, eternalRecord: [], population: 2,
  citizens: [citizen({}), citizen({ id: 2, illness: null, cvFiled: true })],
} as never).stats.find((s) => s.id === 'sick')!;

const stopped = sickStat([
  { id: 9, owner: 'player', themeId: 'clinic', secondThemeId: null, degraded: true },
]);
ok('stopped clinic named stopped, not treating',
  (stopped.adviceAr ?? '').includes('واقفة صيانة'), stopped.adviceAr);
ok('stopped clinic fix routes to it for repair',
  stopped.fix?.kind === 'cube' && (stopped.fix as { cubeId?: number }).cubeId === 9,
  JSON.stringify(stopped.fix));

const stoppedSecond = sickStat([
  { id: 10, owner: 'player', themeId: 'house', secondThemeId: 'clinic', degraded: true },
]);
ok('second-slot stopped clinic named stopped',
  (stoppedSecond.adviceAr ?? '').includes('واقفة صيانة'), stoppedSecond.adviceAr);

const standing = sickStat([
  { id: 9, owner: 'player', themeId: 'clinic', secondThemeId: null, degraded: true },
  { id: 11, owner: 'player', themeId: 'house', secondThemeId: 'clinic', degraded: false },
]);
ok('standing clinic keeps treatment advice',
  standing.adviceAr === 'افتح العيادة الموجودة وتابع العلاج.', standing.adviceAr);
ok('standing clinic fix routes to standing cube',
  standing.fix?.kind === 'cube' && (standing.fix as { cubeId?: number }).cubeId === 11,
  JSON.stringify(standing.fix));

const none = sickStat([]);
ok('no clinic routes to build',
  none.fix?.kind === 'build' && (none.fix as { themeId?: string }).themeId === 'clinic',
  JSON.stringify(none.fix));

console.log(fails ? `${fails} FAIL` : 'v3591 ok');
process.exit(fails ? 1 : 0);
