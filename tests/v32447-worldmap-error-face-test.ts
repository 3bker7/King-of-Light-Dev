// V3.2447 — world-map face shows fetch failure like market/embassy.
// refreshEmbassyAndMapState puts «تعذر تحديث أخبار السفارات
// والخريطة» in worldPanelError on any Promise.all rejection and
// stops busy, but WorldMapOverlay had no errorMessage prop (the
// same state reaches MarketOverlay + EmbassyOverlay) — the spinner
// stopped silently and the «أقرب N» counter / empty face showed
// stale or zero as truth; the external banner is blocked/suspended
// only and sits behind the map z-50. Fix: errorMessage prop +
// role=alert strip (embassy template) first in the scroll body +
// App passes worldPanelError + clear on map close (Escape/
// replacement branch and X/backdrop onClose), else a guest reopen
// shows it stale because the fetcher returns early before clearing.
// Choice: shared-state prop over a map-only error state (one fetch,
// one truth) or toast on failure (vanishes, counter still lies).
// Remainder declared: a fetch failing after close can still set the
// shared error later (existing market/embassy behaviour).
// No economy/aria-label/-used/face-text change.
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
const embassy = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const fetcher = app.slice(
  app.indexOf('const refreshEmbassyAndMapState'),
  app.indexOf('const handleListMarketResource'));

ok('version at least V3.2447', Number(GAME_VERSION.replace('V3.', '')) >= 2447, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32447-worldmap-error-face-test.ts'));
ok('fetcher failure sets shared error and stops busy',
  fetcher.includes("setWorldPanelError('تعذر تحديث أخبار السفارات والخريطة');") &&
  fetcher.includes('setWorldPanelBusy(false);'));
ok('overlay declares errorMessage prop',
  overlay.includes('errorMessage: string | null;'));
ok('overlay destructures errorMessage',
  /export function WorldMapOverlay\(\{[^}]*errorMessage,/.test(overlay));
ok('alert strip renders errorMessage',
  overlay.includes('{errorMessage && (') &&
  overlay.includes('<div role="alert"') &&
  overlay.includes('{errorMessage}'));
ok('alert strip uses embassy template colours',
  embassy.includes('bg-[#FBE2DF] border border-[#E5ABA3] text-[#8E2A1F]') &&
  overlay.includes('bg-[#FBE2DF] border border-[#E5ABA3] text-[#8E2A1F]'));
ok('alert is first in scroll body, before player-id strip',
  overlay.indexOf('overflow-y-auto flex flex-col') <
    overlay.indexOf('{errorMessage && (') &&
  overlay.indexOf('{errorMessage && (') <
    overlay.indexOf('{myPlayerId && ('));
ok('app passes shared error to map',
  (app.match(/errorMessage=\{worldPanelError\}/g) ?? []).length === 3,
  String((app.match(/errorMessage=\{worldPanelError\}/g) ?? []).length));
ok('escape/replacement close clears error',
  app.includes("else if (kind === 'worldmap') { setWorldMapOpen(false); setWorldPanelError(null); }"));
ok('X/backdrop close clears error',
  app.includes('onClose={() => { setWorldMapOpen(false); setWorldPanelError(null); }}'));
ok('guest fetcher returns before clearing (why close must clear)',
  fetcher.indexOf('if (!onlineConfigEnabled || !worldUser) return;') <
    fetcher.indexOf('setWorldPanelError(null);'));
ok('external banner still blocked/suspended only',
  app.includes('(devMarketBlocked || ownSuspended) && !marketOverlayOpen && !embassyOverlayOpen && worldPanelError'));

// Geometry model (pinned classes, not live DOM): fixed inset-0 p-3,
// panel w-full max-w-[700px], max-lg cap calc(100dvh-152px).
// 390x844: width 390-24=366, cap 844-152=692.
// 844x390: width 700, cap 390-152=238. Alert strip inside the
// scroll body, so it scrolls instead of clipping at either size.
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
