// V3.325 — alerts problem/cause/fix honesty: one view over the
// same live derivation as badge and card. Degraded upkeep is one
// cube-level alert naming its real payer (never a duplicate per
// slot claiming the whole due, never the treasury for a private
// owner), a warehouse-covered shortage opens no purchase route,
// routes declare navigation/arm/transaction limits, and a waiting
// private project prices build + materials/import against the
// owner's wealth + wage silver. No numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  actualShortageInput,
  alertRoutes,
  buildingAlertProblemCauseFixView,
  deriveBuildingAlerts,
} from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.325 (${GAME_VERSION})`);

const state = createFreshGameState(Date.UTC(2026, 11, 15, 12), 11, createSeededRng(11));
const cube = state.cubes.find((c) => c.owner === 'player')!;
cube.themeId = 'bakery';
cube.secondThemeId = 'clinic';
cube.degraded = true;
cube.shortage = 'no_flour';
cube.secondShortage = null;
cube.privateOwnerId = 42;
const owner = state.citizens[0];
owner.id = 42;
owner.wealth = 0;
owner.wageSilver = 0;
const warehouse = { ...state.warehouse, flour: 99, water: 52 };
const alerts = deriveBuildingAlerts({
  cubes: [cube],
  citizens: state.citizens,
  landRequests: [],
  gold: 999,
  treasurySilver: 0,
  palaceGold: 999,
  palaceSilver: 0,
  prices: state.prices,
  population: state.population,
  totalMonths: 24,
  warehouse,
});
const degraded = alerts.filter((a) => a.kind === 'degraded');
ok(degraded.length === 1, 'two-slot degraded cube emits one upkeep alert', degraded);
ok(degraded[0]?.titleAr.includes('مخبز') && degraded[0]?.titleAr.includes('عيادة'),
  'the one degraded alert names both buildings', degraded[0]?.titleAr);
ok(degraded[0]?.upkeepPayer === 'private_owner' &&
  degraded[0].detailAr.includes('مش من خزينة المملكة') &&
  degraded[0].remedyAr.includes('ناقصه 1 ذهب') &&
  !degraded[0].remedyAr.includes('الخزينة تكفي'),
  'private upkeep names the owner payer and his shortfall, never a treasury promise',
  degraded[0]);
const privateRoutes = alertRoutes(degraded[0]);
ok(privateRoutes.length === 4 && !privateRoutes.some((r) => r.id === 'kingdom') &&
  privateRoutes.every((r) => !r.hintAr.includes('تُدفع من الخزينة')),
  'private degraded routes never claim the treasury pays', privateRoutes);

const shortage = alerts.find((a) => a.kind === 'shortage')!;
ok(shortage.missingResource === null &&
  shortage.detailAr.includes('المخزن المركزي مغطي') &&
  shortage.remedyAr.includes('شراء مدخل مغطى'),
  'warehouse-covered shortage opens no phantom purchase', shortage);
ok(!alertRoutes(shortage).some((r) => r.resource === 'flour'),
  'covered shortage routes carry no flour buy/build/request', alertRoutes(shortage));
ok(actualShortageInput('bakery', 'no_flour', warehouse) === null,
  'actual shortage input is null when the warehouse covers both inputs');
const missingWater = actualShortageInput('bakery', 'no_flour', { ...warehouse, water: 0 });
ok(missingWater?.resource === 'water' && missingWater.quantity === 1,
  'shortage routes to the input actually missing, not the mapped one', missingWater);
const composite = actualShortageInput('workshop', 'no_iron_wood', {
  ...warehouse, iron: 99, wood: 0,
});
ok(composite?.resource === 'wood', 'composite shortage still follows the actual input', composite);

// Crown degraded: total + order + no guarantee, treasury silver counted.
cube.privateOwnerId = null;
cube.shortage = null;
const crown = deriveBuildingAlerts({
  cubes: [cube], citizens: state.citizens, landRequests: [],
  gold: 1, treasurySilver: 50, palaceGold: 2, palaceSilver: 25,
  prices: state.prices, population: state.population,
  totalMonths: 24, warehouse,
}).find((a) => a.kind === 'degraded')!;
ok(crown.upkeepPayer === 'crown' && crown.detailAr.includes('خزينتك 1 ذهب و50 فضة') &&
  crown.detailAr.includes('قصر الشعب 2 ذهب و25 فضة') &&
  crown.detailAr.includes('صيانة المملكة كلها') &&
  crown.remedyAr.includes('مش ضمان'),
  'crown degraded shows treasury+palace value, total upkeep and no guarantee', crown);
ok(alertRoutes(crown).some((r) => r.id === 'kingdom' && r.hintAr.includes('مش فورًا')),
  'crown treasury route declares monthly settlement, not instant payment');

// Waiting private project: derived build + materials/import vs
// wealth + wage silver, retries declared.
const plot = state.cubes.find((c) => c.id !== cube.id)!;
plot.owner = 'player';
plot.themeId = null;
plot.secondThemeId = null;
plot.degraded = false;
plot.shortage = null;
plot.secondShortage = null;
plot.privateOwnerId = 42;
plot.privateIntendedTheme = 'bakery';
plot.privateBuildRetries = 2;
owner.wealth = 70;
owner.wageSilver = 25;
const waiting = deriveBuildingAlerts({
  cubes: [plot], citizens: state.citizens, landRequests: [],
  gold: 0, prices: state.prices, population: state.population,
  totalMonths: 24, warehouse: state.warehouse,
}).find((a) => a.kind === 'project_waiting')!;
ok(waiting.detailAr.includes('فاتورته دلوقتي 70 ذهب و50 فضة') &&
  waiting.detailAr.includes('معاه 70 ذهب و25 فضة') &&
  waiting.detailAr.includes('ينقصه 25 فضة') &&
  waiting.detailAr.includes('المسجلة 2'),
  'waiting project prices build+materials against wealth+wage silver with retries',
  waiting);
ok(waiting.remedyAr.includes('مش بتدفع عنه') && waiting.remedyAr.includes('بيرجع الأرض للتاج'),
  'waiting project declares route limits and reversion', waiting.remedyAr);

// One view: counts and route limits.
const view = buildingAlertProblemCauseFixView({
  alerts, selectedCubeId: cube.id, alliedCount: 0,
});
ok(view.total === alerts.length && view.cubes === 1 &&
  view.selectedTotal === alerts.length && view.counts.degraded === 1 &&
  view.counts.shortage === 1,
  'view counts total/cubes/selected/kinds from the live derivation', view);
const text = view.linesAr.join(' ');
ok(text.includes('مش مخزن ولا وعد') && text.includes('ما بيصرفش') &&
  text.includes('حل تنبيه واحد ما بيمسحش') &&
  text.includes('السكان مش للشراء') &&
  text.includes('المخزن المركزي مغطي') &&
  text.includes('من غير حليف') &&
  text.includes('تكرار الفشل بيرجع الأرض للتاج'),
  'view declares live derivation, no spend, multiplicity and route limits', view.linesAr);

// UI wiring: Inspector renders the view and passes real inputs;
// App arms fix routes by level + materials, not treasury gold alone.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok(inspector.includes('buildingAlertProblemCauseFixView') &&
  inspector.includes('التنبيهات — مشكلة وسبب وطريق') &&
  inspector.includes('treasurySilver: state.treasurySilver') &&
  inspector.includes('palaceGold: state.palaceOfPeople.gold') &&
  inspector.includes('prices: state.prices'),
  'Inspector renders the view with treasury/palace/prices inputs');
const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('resolveLevelGate(def.unlockLevel, mainObjectiveLevel, isDeveloperModeActive).open') &&
  app.includes('resolveLevelGate(houseDef.unlockLevel, mainObjectiveLevel, isDeveloperModeActive).open') &&
  !app.includes('state.gold >= derivedBuildCost(producerTheme') &&
  !app.includes('state.gold >= houseDef.cost'),
  'fix routes arm by level lock + materials, not treasury gold alone');

if (failures > 0) {
  console.error(`v3324 alert problem/cause/fix: ${failures} failure(s)`);
  process.exit(1);
}
console.log('v3324 alert problem/cause/fix: all checks passed');
