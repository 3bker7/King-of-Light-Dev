// V3.56 — yellow "!" badge: pressing it opens a card saying exactly
// what is wanted inside (real citizen/building state), and the badge
// + card disappear/update when solved. Derivation is pure and live.
// Run: bun tests/v356-yellow-alert-card-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { deriveBuildingAlerts, alertForCube } from '../src/game/buildingAlerts';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh = createFreshGameState(5);
const cube = (over: any = {}) => ({ ...fresh.cubes[0], id: 10, row: 5, col: 5, owner: 'player', themeId: 'clinic', secondThemeId: null, degraded: false, shortage: null, secondShortage: null, privateOwnerId: null, privateIntendedTheme: null, ...over });
const worker = (id: number, cubeId: number, theme: string) => ({ ...fresh.citizens[0], id, jobCubeId: cubeId, jobThemeId: theme });

// Unstaffed clinic: badge alert names the missing crew exactly.
{
  const alerts = deriveBuildingAlerts({ cubes: [cube()], citizens: [], landRequests: [] });
  const a = alertForCube(alerts, 10);
  check('unstaffed clinic alert exists', !!a && a.kind === 'unstaffed', JSON.stringify(alerts));
  check('alert says what is wanted inside', !!a && a.detailAr.includes('عيادة') && /عامل|طاقم/.test(a.detailAr + a.remedyAr), a?.detailAr);
}
// Solved: staffed clinic -> no alert (badge disappears).
{
  const staff = [worker(1, 10, 'clinic'), worker(2, 10, 'clinic'), worker(3, 10, 'clinic'), worker(4, 10, 'clinic')];
  const alerts = deriveBuildingAlerts({ cubes: [cube()], citizens: staff as any, landRequests: [] });
  check('staffed clinic: no alert', !alertForCube(alerts, 10), JSON.stringify(alerts));
}
// Degraded + shortage are named, not generic.
{
  const alerts = deriveBuildingAlerts({ cubes: [cube({ degraded: true })], citizens: [worker(1, 10, 'clinic')] as any, landRequests: [] });
  check('degraded alert named', alertForCube(alerts, 10)?.kind === 'degraded');
  const alerts2 = deriveBuildingAlerts({ cubes: [cube({ themeId: 'bakery', shortage: 'no_wheat' })], citizens: [worker(1, 10, 'bakery'), worker(2, 10, 'bakery'), worker(3, 10, 'bakery')] as any, landRequests: [] });
  const a2 = alertForCube(alerts2, 10);
  check('shortage alert names missing input', a2?.kind === 'shortage' && /قمح/.test(a2.detailAr), a2?.detailAr);
}
// Investment request on an empty plot: badge alert with grant ask.
{
  const req: any = { id: 'r1', citizenId: 42, cubeId: 10, price: 9, month: 1, businessThemeId: 'shop', signal: 'work', source: 'unemployment', reasonAr: 'بطالة', selfContribution: 80, totalCost: 100, crewNeeded: 2, grantAsk: 55, reserveGold: 124, projectCost: 91, planTotal: 224 };
  const cit = { ...fresh.citizens[0], id: 42, name: 'طالب الاستثمار', jobCubeId: null, jobThemeId: null };
  const alerts = deriveBuildingAlerts({ cubes: [cube({ themeId: null })], citizens: [cit] as any, landRequests: [req] });
  const a = alertForCube(alerts, 10);
  check('land request alert with who + grant', a?.kind === 'land_request' && a.detailAr.includes('طالب الاستثمار') && a.detailAr.includes('55'), a?.detailAr);
  const solved = deriveBuildingAlerts({ cubes: [cube({ themeId: null })], citizens: [cit] as any, landRequests: [] });
  check('request resolved: alert gone', !alertForCube(solved, 10));
}
// Private plot waiting to build: alert names owner + intended project.
{
  const cit = { ...fresh.citizens[0], id: 42, name: 'صاحب المشروع', jobCubeId: null, jobThemeId: null };
  const alerts = deriveBuildingAlerts({ cubes: [cube({ themeId: null, privateOwnerId: 42, privateIntendedTheme: 'shop' })], citizens: [cit] as any, landRequests: [] });
  const a = alertForCube(alerts, 10);
  check('private waiting alert', a?.kind === 'project_waiting' && a.detailAr.includes('صاحب المشروع'), a?.detailAr);
}
// Wiring: badge sprite carries cubeId, raycast hits it before ground,
// Inspector renders the live alert card for the selected cube.
{
  check('badge sprite tagged with cubeId', /unstaffedSprite\.userData\.cubeId|sprite\.userData\.cubeId = handle\.cubeId/.test(read('src/world3d/buildings.ts')));
  const eng = read('src/world3d/WorldEngine.ts');
  check('engine raycasts alert badges on tap', eng.includes('raycastAlertBadgeAtClient'));
  const insp = read('src/components/Inspector.tsx');
  check('inspector shows live alert card', insp.includes('deriveBuildingAlerts') && insp.includes('alertForCube'));
}
check('version is V3.56 or later', /V3\.(5[6-9]|[6-9][0-9])/.test(read('src/game/updateGuard.ts')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
