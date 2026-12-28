// V3.2434 — building-alert «فتح البورصة» route press changed
// nothing visible. buildingAlerts openBourse (shortage without
// resource, degraded x2, project_waiting) promises «بيفتح
// البورصة للأسعار بس» at level >= 2, rendered in the selected-
// cube alert card; its runRoute branch without resource/quantity
// only called onChangeTab('bourse') = setInspectorTab, and
// activeTab is read only inside renderKingdomSummary while the
// alert card lives in the selected-cube body — press changed
// latent state, zero visible change at both sizes (inspector
// panel inset-x-2 max-h-[62dvh]: 374x523 at 390x844, 828x241
// at 844x390). Fix mirrors onOpenBank: optional onOpenBourse
// prop, App passes closeScenePanelsOnPhone() +
// setBourseModalOpen(true) (the real BourseModal, level-gated
// at render), else-branch calls onOpenBourse?.(). Instant-buy
// branch, kingdom-summary bourse tab and level lock unchanged.
// Choice recorded: open the real modal over switching the
// inspector body to kingdom summary (loses the alert context)
// or relabeling the route (hides the broken promise). No
// economy/aria-label/-used/face-text change. Pinned classes,
// not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/Inspector.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const alerts = readFileSync('src/game/buildingAlerts.ts', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2434', Number(GAME_VERSION.replace('V3.', '')) >= 2434, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32434-alert-open-bourse-test.ts'));
ok('open-bourse routes promise prices only, four hints',
  (alerts.match(/openBourse\('/g) ?? []).length === 4 &&
  alerts.includes("labelAr: 'فتح البورصة'"));
ok('locked route names reason, button disabled',
  alerts.includes("labelAr: 'فتح البورصة — مقفول'") &&
  src.includes('disabled={Boolean(route.lockedReasonAr)}'));
ok('instant-buy branch kept', src.includes(
  'onBuyMaterials?.({ [route.resource]: route.quantity });'));
ok('else branch opens bourse, no latent tab switch',
  src.includes('} else onOpenBourse?.();') &&
  !src.includes("else onChangeTab('bourse')"));
ok('prop declared optional beside onOpenBank',
  src.includes('onOpenBourse?: () => void;') &&
  src.indexOf('onOpenBourse?: () => void;') >
    src.indexOf('onOpenBank?: () => void;'));
ok('prop destructured', src.includes('  onOpenBourse,\n'));
ok('app passes modal opener like bank',
  (app.match(/onOpenBourse=\{\(\) => \{/g) ?? []).length >= 3 &&
  app.includes('closeScenePanelsOnPhone();\n          setBourseModalOpen(true);'));
ok('kingdom-summary bourse tab kept sole tab switch',
  (src.match(/onChangeTab\('bourse'\)/g) ?? []).length === 1 &&
  src.includes("aria-pressed={activeTab === 'bourse'}"));
const bodyIdx = src.indexOf('const renderBody = () => {');
const cubeBody = src.slice(
  src.indexOf('if (selectedCube) {', bodyIdx),
  src.indexOf('return renderKingdomSummary();'));
ok('alert card body never reads activeTab (defect root)',
  cubeBody.includes('alertRoutes(alert') &&
  !cubeBody.includes('activeTab'));
ok('modal render level-gated in app', app.includes(
  '{bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive) && ('));
ok('modal caps pinned', modals.includes(
  'w-full max-w-xl max-h-[86vh] max-lg:max-h-[calc(100dvh-152px)]'));
ok('inspector panel geometry pinned', src.includes(
  'fixed bottom-[70px] inset-x-2 lg:inset-x-auto lg:bottom-3 lg:left-3 lg:w-[320px] max-h-[62dvh]'));

// Geometry model (pinned classes, not live DOM):
const panelPortrait = { w: 390 - 16, h: Math.floor(0.62 * 844) };
const panelLandscape = { w: 844 - 16, h: Math.floor(0.62 * 390) };
const modalPortrait = { w: Math.min(576, 390 - 32), cap: 844 - 152 };
const modalLandscape = { w: Math.min(576, 844 - 32), cap: 390 - 152 };
ok('portrait panel 374x523, modal fits 358 cap 692',
  panelPortrait.w === 374 && panelPortrait.h === 523 &&
  modalPortrait.w === 358 && modalPortrait.cap === 692);
ok('landscape panel 828x241, modal fits 576 cap 238',
  panelLandscape.w === 828 && panelLandscape.h === 241 &&
  modalLandscape.w === 576 && modalLandscape.cap === 238);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
