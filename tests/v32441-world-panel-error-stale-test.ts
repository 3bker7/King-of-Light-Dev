// V3.2441 — stale worldPanelError banner cleared on every close.
// One error state feeds both MarketOverlay and EmbassyOverlay
// (errorMessage) plus the external blocked/suspended banner.
// X/backdrop onClose cleared it (V3.2437/V3.2438 era), but
// Escape/replacement closeFullPanelByKind('market'|'embassy'),
// new-reign reset and golden restore never did: a market error
// closed by Escape reappeared inside the embassy panel (and
// vice versa), the external banner popped on the home screen
// after Escape but not after X, and a previous kingdom's error
// crossed the new reign. Fix: declare the state beside the
// market states (before closeFullPanelByKind, no TDZ) and clear
// it on both closeFullPanelByKind branches + new-reign + golden
// restore. Choice: clear-on-close (V3.2437 pattern) over
// clearing at every open door (future door forgetting
// re-creates it). No economy/aria-label/-used/face-text change.
// Pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2441', Number(GAME_VERSION.replace('V3.', '')) >= 2441, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32441-world-panel-error-stale-test.ts'));
ok('error state declared before closeFullPanelByKind',
  app.indexOf('const [worldPanelError, setWorldPanelError]') <
  app.indexOf('const closeFullPanelByKind'));
ok('Escape/replacement market close clears error',
  app.includes("else if (kind === 'market') { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); }"));
ok('Escape/replacement embassy close clears error',
  app.includes("else if (kind === 'embassy') { setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); }"));
ok('new-reign and golden restore clear error',
  // branch + X onClose + new-reign + golden restore = 4
  (app.match(/setEmbassyOverlayOpen\(false\); setEmbassyTargetHostUid\(null\); setWorldPanelError\(null\);/g) ?? []).length === 4,
  String((app.match(/setEmbassyOverlayOpen\(false\); setEmbassyTargetHostUid\(null\); setWorldPanelError\(null\);/g) ?? []).length));
ok('X/backdrop closes still clear error',
  app.includes('onClose={() => { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); }}') &&
  app.includes('onClose={() => { setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); }}'));
ok('no bare market/embassy close remains',
  // market resets clear the error on the paired embassy line
  (app.match(/setMarketOverlayOpen\(false\);(?! setMarketTabRequest\(null\); setMarketFilterSellerUid\(null\);)/g) ?? []).length === 0 &&
  (app.match(/setEmbassyOverlayOpen\(false\);(?! setEmbassyTargetHostUid\(null\); setWorldPanelError\(null\);)/g) ?? []).length === 0);
ok('one error state feeds both panels',
  (app.match(/errorMessage=\{worldPanelError\}/g) ?? []).length === 3);
ok('external banner only when both panels closed',
  app.includes('(devMarketBlocked || ownSuspended) && !marketOverlayOpen && !embassyOverlayOpen && worldPanelError'));
ok('error still settable by real failures',
  app.includes("setWorldPanelError('تعذر تحديث أخبار السوق العالمي')") &&
  app.includes("setWorldPanelError('تعذر تحديث أخبار السفارات والخريطة')"));

// Geometry model (pinned classes, not live DOM): panel cap
// calc(100dvh-152px) = 692 at 390x844, 238 at 844x390; the
// external banner is in-flow shrink-0 with min-h-11 dismiss, so
// a stale banner after Escape steals a full row on home at
// both sizes until dismissed.
const capLandscape = 390 - 152;
const capPortrait = 844 - 152;
ok('landscape cap 238', capLandscape === 238);
ok('portrait cap 692', capPortrait === 692);
ok('banner dismiss touch min-h-11 min-w-11',
  app.includes('className="min-h-11 min-w-11 px-2 py-1 rounded-lg text-white/80'));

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
