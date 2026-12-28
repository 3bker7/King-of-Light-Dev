// V3.2446 — embassy return/search/alliance doors fetch like the rest.
// refreshEmbassyAndMapState loads nearest kingdoms, embassy
// agreements and pending payment, and reconciles embassy plots;
// agreements/payment/plots have no periodic path (60s tick is
// kingdoms only). Signal-tower, notice, TopBar and world-map
// propose doors fetched, but «ارجع», search «السفارات الثنائية»
// and the two material-card alliance doors (BuildDock + Inspector,
// enabled only at alliedCount==0 «لا حليف بعد») opened raw
// setEmbassyOverlayOpen(true) — an embassy request arriving during
// play never showed from those doors: counters, propose gate and
// dues stale unbounded with busy false. Fix: void
// refreshEmbassyAndMapState() after opening at the four doors
// (guest-safe early return; failure sets explicit errorMessage).
// Choice: fetch at the four doors over an embassyOverlayOpen
// effect (double fetch on the four doors that already fetch) or
// fetching inside the pure overlay. No economy/aria-label/-used/
// face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const fetcher = app.slice(
  app.indexOf('const refreshEmbassyAndMapState'),
  app.indexOf('const handleListMarketResource'));

ok('version at least V3.2446', Number(GAME_VERSION.replace('V3.', '')) >= 2446, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32446-embassy-open-doors-fetch-test.ts'));
ok('return pill fetches after opening',
  app.includes("else if (target.kind === 'embassy') { setEmbassyOverlayOpen(true); void refreshEmbassyAndMapState(); }"));
ok('search embassies door fetches after opening',
  app.includes("else if (menuId === 'embassies') { setEmbassyOverlayOpen(true); void refreshEmbassyAndMapState(); }"));
ok('both alliance doors fetch after opening',
  (app.match(/onOpenAlliance=\{\(\) => \{ closeScenePanelsOnPhone\(\); setEmbassyOverlayOpen\(true\); void refreshEmbassyAndMapState\(\); \}\}/g) ?? []).length === 2);
ok('exactly eight embassy open doors',
  (app.match(/setEmbassyOverlayOpen\(true\)/g) ?? []).length === 8,
  String((app.match(/setEmbassyOverlayOpen\(true\)/g) ?? []).length));
ok('four pre-existing doors already fetch after opening',
  (app.match(/setEmbassyOverlayOpen\(true\);\n\s+void refreshEmbassyAndMapState\(\);/g) ?? []).length === 4);
ok('guest-safe early return',
  fetcher.includes('if (!onlineConfigEnabled || !worldUser) return;'));
ok('fetcher sets busy and clears stale error',
  fetcher.includes('setWorldPanelBusy(true);') &&
  fetcher.includes('setWorldPanelError(null);'));
ok('fetcher loads agreements and payment',
  fetcher.includes('fetchMyEmbassyAgreements(worldUser.uid)') &&
  fetcher.includes('fetchMyEmbassyPayment(worldUser.uid)'));
ok('fetcher reconciles embassy plots',
  fetcher.includes('reconcileEmbassyPlots(') &&
  fetcher.includes("dispatch({ type: 'SET_EMBASSY_PLOTS', plots: nextPlots });"));
ok('periodic tick never refreshes agreements',
  app.includes('const id = setInterval(tick, 60000);') &&
  !/setInterval\([^)]*refreshEmbassyAndMapState/.test(app));
ok('overlay face reads fetched agreements/busy/error props',
  app.includes('agreements={embassyAgreements}') &&
  app.includes('busy={worldPanelBusy}') &&
  app.includes('errorMessage={worldPanelError}'));

// Geometry model (pinned classes, not live DOM): fixed inset-0 p-3,
// panel w-full max-w-[580px], max-lg cap calc(100dvh-152px).
// 390x844: width 390-24=366, cap 844-152=692.
// 844x390: width 580, cap 390-152=238.
const portraitW = Math.min(580, 390 - 24);
const portraitCap = 844 - 152;
const landscapeW = Math.min(580, 844 - 24);
const landscapeCap = 390 - 152;
ok('portrait panel 366 wide cap 692',
  portraitW === 366 && portraitCap === 692 &&
  overlay.includes('max-w-[580px]') &&
  overlay.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape panel 580 wide cap 238',
  landscapeW === 580 && landscapeCap === 238 &&
  overlay.includes('fixed inset-0 z-50 flex items-center justify-center p-3'));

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
