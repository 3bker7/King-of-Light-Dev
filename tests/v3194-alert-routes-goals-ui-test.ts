// V3.194 (احمد): "!" opens four contextual choice boxes — routes
// depend on the case (residents cannot be bought); daily/weekly/
// monthly goal cards + challenge missions read real progress only.
import { readFileSync } from 'node:fs';
import { alertRoutes, type BuildingAlert } from '../src/game/buildingAlerts';
import { createOpenGoalsState, openGoalCards } from '../src/game/openGoals';
import {
  BLOCKED_NAME_TOKENS, cleanCitizenName, FAMILY_NAMES,
  FEMALE_NAMES, MALE_NAMES, pickFamilyName,
} from '../src/game/names';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};

const base: BuildingAlert = {
  cubeId: 7, slot: 0, themeId: 'wheat_farm', kind: 'shortage',
  titleAr: 'x', detailAr: 'x', remedyAr: 'x',
  missingResource: 'seeds', missingQty: 1,
};
const shortage = alertRoutes(base);
check('shortage: exactly 4 boxes', shortage.length === 4);
check('shortage: first box goes to the place', shortage[0].id === 'go');
check('shortage: build/buy/request the missing input',
  shortage[1].id === 'build' && shortage[1].resource === 'seeds' &&
  shortage[2].id === 'bourse' && shortage[2].resource === 'seeds' &&
  shortage[3].id === 'request' && shortage[3].resource === 'seeds');

const unstaffed = alertRoutes({ ...base, kind: 'unstaffed', missingResource: undefined });
check('unstaffed: 4 boxes, residents never for sale',
  unstaffed.length === 4 &&
  !unstaffed.some((r) => r.id === 'bourse' || r.id === 'request'));
check('unstaffed: housing route present',
  unstaffed.some((r) => r.id === 'house'));

for (const kind of ['degraded', 'land_request', 'project_waiting'] as const) {
  const routes = alertRoutes({ ...base, kind, missingResource: undefined });
  check(`${kind}: 4 boxes starting with go`,
    routes.length === 4 && routes[0].id === 'go');
}
const noRes = alertRoutes({ ...base, missingResource: null });
check('shortage without traded resource: no fake buy/request',
  !noRes.some((r) => r.id === 'request'));

// Goal cards: real progress, real claims, challenge tab exists.
const now = Date.UTC(2026, 11, 13, 12, 0, 0);
const g = {
  ...createOpenGoalsState(),
  collectedDay: 30, collectedWeek: 500, collectedMonth: 40000,
  loginDaysMonth: Array.from({ length: 22 }, (_, i) =>
    `2026-12-${String(i + 1).padStart(2, '0')}`),
  claimed: ['login:2026-12-13', 'collect-month35:2026-12'],
};
const cards = openGoalCards(g, 12, now);
const daily = cards.filter((c) => c.period === 'daily');
check('daily cards >= 15 open goals', daily.length >= 15, String(daily.length));
check('weekly card present', cards.some((c) => c.period === 'weekly'));
check('monthly cards present', cards.filter((c) => c.period === 'monthly').length >= 3);
check('challenge missions present',
  cards.filter((c) => c.period === 'challenge').length >= 4);
const collect50 = daily.find((c) => c.id.startsWith('collect-day'));
check('progress is real recorded progress',
  collect50?.progress === 30 && collect50?.target === 50 && !collect50?.claimed);
const login = daily.find((c) => c.id.startsWith('login'));
check('claimed reads real claim list', login?.claimed === true);
const play60 = daily.find((c) => c.id.startsWith('play60'));
check('hour goal optional, no invented minutes',
  play60?.optional === true && play60?.progress === null);
const month35 = cards.find((c) => c.id.startsWith('collect-month35'));
check('monthly 35k claimed + capped progress',
  month35?.claimed === true && month35?.progress === 35000);

// Wiring: badge tap flies camera; Inspector "!" opens boxes;
// Objectives has the four tabs.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('badge tap focuses intended cube',
  engine.includes('this.focusOnCube(alertCubeId)'));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('inspector alert opens route boxes',
  inspector.includes('alertRoutes(alert, playerLevelFromState(state), isDeveloper)') && inspector.includes('اضغط للحلول'));
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
check('objectives tabs daily/weekly/monthly/challenge',
  ['يومية', 'أسبوعية', 'شهرية', 'تحدي'].every((t) => objectives.includes(t)) &&
  objectives.includes('openGoalCards'));

// Name audit (احمد): no blocked/misread token in any pool, old
// saves cleaned, seeded picks never yield a blocked name.
const allNames = [...MALE_NAMES, ...FEMALE_NAMES, ...FAMILY_NAMES];
check('no blocked token in any name pool',
  !allNames.some((n) => (BLOCKED_NAME_TOKENS as readonly string[]).includes(n)));
check('old save name cleaned', cleanCitizenName('هند البزاز') === 'هند الحريري');
check('clean name untouched', cleanCitizenName('هند الحلبي') === 'هند الحلبي');
check('seeded family picks never blocked',
  Array.from({ length: 500 }, (_, i) => pickFamilyName(i * 37 + 5))
    .every((n) => !(BLOCKED_NAME_TOKENS as readonly string[]).includes(n)));
check('pools have no duplicates',
  new Set(allNames).size === allNames.length);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
