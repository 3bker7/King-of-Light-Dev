// V3.2445 — world-map search/return doors fetch like TopBar.
// refreshEmbassyAndMapState loads nearest 200 kingdoms, embassy
// agreements and pending payment, and reconciles embassy plots.
// The 60s periodic tick refreshes kingdoms only — agreements,
// payment and plot reconciliation have no periodic path. TopBar
// door fetched, but the «ارجع» pill and search «خريطة العالم»
// opened raw setWorldMapOpen(true) — nearest counter, agreement
// routes/chips and empty face could be stale with busy false.
// Fix: void refreshEmbassyAndMapState() after opening at both
// doors (guest-safe early return). Known remainder, not claimed:
// on fetch failure the map face shows no error (WorldMapOverlay
// has no error prop) — parity with the TopBar door as-is; an
// error face is a separate candidate slice.
// Choice: fetch at the two doors over a worldMapOpen effect
// (double fetch on the TopBar door) or fetching inside the pure
// overlay. No economy/aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const fetcher = app.slice(
  app.indexOf('const refreshEmbassyAndMapState'),
  app.indexOf('const handleListMarketResource'));

ok('version at least V3.2445', Number(GAME_VERSION.replace('V3.', '')) >= 2445, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32445-worldmap-open-doors-fetch-test.ts'));
ok('return pill fetches after opening',
  app.includes("else if (target.kind === 'worldmap') { setWorldMapOpen(true); void refreshEmbassyAndMapState(); }"));
ok('search worldmap door fetches after opening',
  app.includes("else if (menuId === 'worldmap') { setWorldMapOpen(true); void refreshEmbassyAndMapState(); }"));
ok('exactly three worldmap open doors',
  (app.match(/setWorldMapOpen\(true\)/g) ?? []).length === 3,
  String((app.match(/setWorldMapOpen\(true\)/g) ?? []).length));
ok('TopBar door already fetches after opening',
  app.includes('setWorldMapOpen(true);\n          void refreshEmbassyAndMapState();'));
ok('guest-safe early return',
  fetcher.includes('if (!onlineConfigEnabled || !worldUser) return;'));
ok('fetcher sets busy and clears stale error',
  fetcher.includes('setWorldPanelBusy(true);') &&
  fetcher.includes('setWorldPanelError(null);'));
ok('fetcher loads nearest 200, agreements, payment',
  fetcher.includes('fetchWorldKingdomsNearest(myPos, 200)') &&
  fetcher.includes('fetchMyEmbassyAgreements(worldUser.uid)') &&
  fetcher.includes('fetchMyEmbassyPayment(worldUser.uid)'));
ok('fetcher reconciles embassy plots',
  fetcher.includes('reconcileEmbassyPlots(') &&
  fetcher.includes("dispatch({ type: 'SET_EMBASSY_PLOTS', plots: nextPlots });"));
ok('periodic tick refreshes kingdoms only, never agreements',
  app.includes('const id = setInterval(tick, 60000);') &&
  !/setInterval\([^)]*refreshEmbassyAndMapState/.test(app));
ok('nearest counter face reads fetched kingdoms',
  overlay.includes('أقرب {otherKingdomsCountAr(nearestOtherKingdoms.length)}'));
ok('loading drives the refresh spinner',
  overlay.includes("loading ? 'animate-spin' : ''"));

// Geometry model (pinned classes, not live DOM): fixed inset-0 p-3,
// panel w-full max-w-[700px], max-lg cap calc(100dvh-152px).
// 390x844: width 390-24=366, cap 844-152=692.
// 844x390: width 700, cap 390-152=238.
const portraitW = Math.min(700, 390 - 24);
const portraitCap = 844 - 152;
const landscapeW = Math.min(700, 844 - 24);
const landscapeCap = 390 - 152;
ok('portrait panel 366 wide cap 692',
  portraitW === 366 && portraitCap === 692 &&
  overlay.includes('max-w-[700px]') &&
  overlay.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape panel 700 wide cap 238',
  landscapeW === 700 && landscapeCap === 238 &&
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
