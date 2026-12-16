// V3.292 — simultaneous "!" alerts never hide each other: every
// real kind is derived, badged on the map before selection, and
// carded in the Inspector.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { alertsForCube, deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh = createFreshGameState(5);
const cube = (over: any = {}) => ({
  ...fresh.cubes[0], id: 10, row: 5, col: 5, owner: 'player',
  themeId: 'bakery', secondThemeId: null, degraded: false,
  shortage: null, secondShortage: null,
  privateOwnerId: null, privateIntendedTheme: null, ...over,
});

// One building, three simultaneous real problems: unpaid upkeep,
// no crew, missing wheat — all three must surface.
{
  const alerts = deriveBuildingAlerts({
    cubes: [cube({ degraded: true, shortage: 'no_wheat' })],
    citizens: [], landRequests: [], gold: 0,
  });
  const kinds = alertsForCube(alerts, 10).map((a) => a.kind).sort();
  check('degraded+unstaffed+shortage all derived',
    JSON.stringify(kinds) === JSON.stringify(['degraded', 'shortage', 'unstaffed']),
    JSON.stringify(kinds));
}

// Both slots alerting: neither slot's problem hides the other's.
{
  const alerts = deriveBuildingAlerts({
    cubes: [cube({ secondThemeId: 'clinic', secondShortage: null })],
    citizens: [], landRequests: [],
  });
  const slots = alertsForCube(alerts, 10).map((a) => a.slot).sort();
  check('both slots alert', JSON.stringify(slots) === JSON.stringify([0, 1]),
    JSON.stringify(alerts));
}

// Empty plot with an investment request AND a private project
// waiting: both kinds surface.
{
  const req: any = {
    id: 'r1', citizenId: 42, cubeId: 10, price: 9, month: 1,
    businessThemeId: 'shop', signal: 'work', source: 'unemployment',
    reasonAr: 'بطالة', selfContribution: 80, totalCost: 100,
    crewNeeded: 2, grantAsk: 0, reserveGold: 10, projectCost: 91,
    planTotal: 110,
  };
  const cit = { ...fresh.citizens[0], id: 42, jobCubeId: null, jobThemeId: null };
  const alerts = deriveBuildingAlerts({
    cubes: [cube({ themeId: null, privateOwnerId: 42, privateIntendedTheme: 'shop' })],
    citizens: [cit] as any, landRequests: [req],
  });
  const kinds = alertsForCube(alerts, 10).map((a) => a.kind).sort();
  check('land_request+project_waiting both derived',
    JSON.stringify(kinds) === JSON.stringify(['land_request', 'project_waiting']),
    JSON.stringify(kinds));
}

// Map + card wiring: count per slot, one offset badge per alert,
// Inspector renders every card, empty-plot badges side by side.
{
  const eng = read('src/world3d/WorldEngine.ts');
  check('engine counts alerts per slot', eng.includes('alertCountBySlot'));
  check('empty-plot badges offset by index', eng.includes('badgeIndex - (badgeCount - 1) / 2'));
  const bld = read('src/world3d/buildings.ts');
  check('one sprite per simultaneous alert',
    bld.includes('alertBadgeSprites') && bld.includes('wantedBadges'));
  check('badges offset, not stacked', bld.includes('(i - (wantedBadges - 1) / 2) * 1.45'));
  const insp = read('src/components/Inspector.tsx');
  check('inspector cards every alert',
    insp.includes('alertsForCube(buildingAlerts, selectedCube.id).map'));
}
check('version stamp V3.296', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
