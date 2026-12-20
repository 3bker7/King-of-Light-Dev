// V3.937 — alerts/advisor + visit claims verified by execution:
// advisor routes navigate/arm/open only and never auto-fix; a
// building alert is live-derived and disappears when its cause
// clears. Visit movement is a local simulation capped at 28 and
// an absent owner means the last published picture, not a live
// broadcast. Face defect pinned here: shortage bourse route hints
// carry explicit line breaks, so Inspector must preserve them and
// every visual segment must stay under 12 words.
import { readFileSync } from 'node:fs';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import {
  alertRoutes, buildingAlertProblemCauseFixView, deriveBuildingAlerts,
  type BuildingAlert,
} from '../src/game/buildingAlerts';
import { createFreshGameState } from '../src/game/gameState';
import {
  buildKingdomShape, MAX_PUBLISHED_APPEARANCES,
  visitKingdomPublishedSimulationView,
} from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (lines: readonly string[]) =>
  lines.every((line) => line.split('\n').every((part) => words(part) < 12));

const fresh = createFreshGameState(1_700_000_000_000);
const advisor = advisorDiagnosisRouteFixView(fresh);
const advisorText = advisor.linesAr.join('\n');
check('advisor face says press does not build or pay',
  advisorText.includes('الضغط ما بيبنيش ولا يدفع'));
check('advisor face says press does not employ or fix cause',
  advisorText.includes('ولا يشغّل حد ولا يصلح السبب.'));
check('advisor face gives no solve-all guarantee',
  advisorText.includes('مفيش ضمان خطوة تحل الكل.'));
check('advisor face lines under 12 words', segmentsUnder12(advisor.linesAr),
  advisor.linesAr.filter((l) => !segmentsUnder12([l])).join(' | '));

// Live-derived alert: shortage stands, then vanishes with cause.
const cube = {
  ...fresh.cubes.find((c) => c.owner === 'player')!,
  themeId: 'bakery' as const,
  secondThemeId: null,
  degraded: false,
  shortage: 'no_flour' as const,
  secondShortage: null,
  privateOwnerId: null,
};
const alertInput = {
  citizens: fresh.citizens,
  landRequests: [],
  gold: fresh.gold,
  prices: fresh.prices,
  population: fresh.population,
  totalMonths: fresh.totalMonths,
  warehouse: { ...fresh.warehouse, flour: 0, water: 10 },
  staffedSlots: new Set([`${cube.id}:0`]),
};
const standing = deriveBuildingAlerts({ ...alertInput, cubes: [cube] });
check('shortage alert stands while cause stands',
  standing.length === 1 && standing[0].kind === 'shortage',
  JSON.stringify(standing));
const cleared = deriveBuildingAlerts({
  ...alertInput,
  cubes: [{ ...cube, shortage: null }],
});
check('alert disappears when cause clears', cleared.length === 0,
  JSON.stringify(cleared));

const alertView = buildingAlertProblemCauseFixView({
  alerts: standing, selectedCubeId: cube.id, alliedCount: 0,
});
check('alert view declares live, unstored, no spend',
  alertView.linesAr.join('\n').includes('مش مخزن ولا وعد') &&
  alertView.linesAr.join('\n').includes('ما بيصرفش'));
check('alert view lines under 12 words', segmentsUnder12(alertView.linesAr),
  alertView.linesAr.filter((l) => !segmentsUnder12([l])).join(' | '));

// Every route kind at both bourse lock states: hints declare
// navigation/arm limits and each visual segment stays short.
const routeAlerts: BuildingAlert[] = [
  standing[0],
  { ...standing[0], missingResource: null },
  { cubeId: cube.id, slot: 0, themeId: 'bakery', kind: 'unstaffed',
    titleAr: '', detailAr: '', remedyAr: '' },
  { cubeId: cube.id, slot: 0, themeId: 'bakery', kind: 'degraded',
    upkeepPayer: 'crown', titleAr: '', detailAr: '', remedyAr: '' },
  { cubeId: cube.id, slot: 0, themeId: 'bakery', kind: 'degraded',
    upkeepPayer: 'private_owner', titleAr: '', detailAr: '', remedyAr: '' },
  { cubeId: cube.id, slot: 0, themeId: 'bakery', kind: 'land_request',
    titleAr: '', detailAr: '', remedyAr: '' },
  { cubeId: cube.id, slot: 0, themeId: 'bakery', kind: 'project_waiting',
    titleAr: '', detailAr: '', remedyAr: '' },
];
const allHints = routeAlerts.flatMap((alert) => [
  ...alertRoutes(alert, 1).map((r) => r.hintAr),
  ...alertRoutes(alert, 2).map((r) => r.hintAr),
]);
check('all alert route hint segments under 12 words',
  segmentsUnder12(allHints),
  allHints.filter((l) => !segmentsUnder12([l])).join(' | '));
check('shortage advisor route declares it does not fix by itself',
  alertRoutes(routeAlerts[1], 2).some((r) =>
    r.id === 'advisor' && r.hintAr.includes('مش بيصلح التوقف بنفسه')));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('Inspector preserves alert route hint line breaks',
  /className="[^"]*whitespace-pre-line[^"]*">\{route\.hintAr\}/.test(inspector));

// Visit: executed view declares cap, local simulation and last
// published picture instead of a live broadcast.
check('visit cap remains 28', MAX_PUBLISHED_APPEARANCES === 28);
const visitShape = buildKingdomShape(fresh.cubes, 1_000, {
  population: 40,
  citizens: fresh.citizens,
  totalMonths: fresh.totalMonths,
  bridges: fresh.bridges ?? [],
});
const visit = visitKingdomPublishedSimulationView(visitShape, {
  kingdomNameAr: 'مملكة الاختبار', registryPopulation: 40,
  registryUpdatedAt: 1_000,
});
const visitText = visit.linesAr.join('\n');
check('visit face declares performance cap',
  visitText.includes('لحد أداء الزيارة (28 مواطنًا)'));
check('visit face declares movement is visit simulation',
  visitText.includes('حركة السكان للعرض في الزيارة') &&
  visitText.includes('وليست أماكنهم الحية عند صاحبهم'));
check('visit face declares absent owner is last published picture',
  visitText.includes('غيابه يعني آخر صورة منشورة') &&
  visitText.includes('مش بثًا حيًا من مملكته'));
check('visit face lines under 12 words', segmentsUnder12(visit.linesAr),
  visit.linesAr.filter((l) => !segmentsUnder12([l])).join(' | '));
const app = readFileSync('src/App.tsx', 'utf8');
check('App renders each visit line as its own block',
  app.includes('visitingView.linesAr.map') &&
  app.includes('<span key={i} className="block">{line}</span>'));

check('version bumped', Number(GAME_VERSION.replace('V3.','')) >= 937, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3937 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
