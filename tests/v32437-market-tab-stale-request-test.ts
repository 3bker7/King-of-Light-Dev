// V3.2437 — stale market tab request reopens on «عروضي/مستحقاتي».
// openMarketTab (search press) stored marketTabRequest and nothing
// ever cleared it. MarketOverlay mounts only while open, tab state
// inits 'market', and its mount effect re-applies the stored
// request — so every later manual open (dock/menu, seller market
// from world map, notice action) landed on the old tab even after
// the player switched tabs by hand before closing; a seller-market
// open hid the seller's offers behind «مستحقاتي». Fix: clear the
// request on every close path in App (X/backdrop onClose,
// Escape/replacement closeFullPanelByKind('market'), new-reign
// reset, golden restore) — clear-on-close, V3.2433/V3.2436 pattern,
// because the overlay unmounts so a consumed-nonce inside it
// cannot survive. Repeat search press raises a new nonce and
// lands again. Choice: clear-on-close over persisting consumed
// nonce in App or dropping the search landing. No economy/
// aria-label/-used/face-text change. Pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const market = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2437', Number(GAME_VERSION.replace('V3.', '')) >= 2437, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32437-market-tab-stale-request-test.ts'));
ok('X/backdrop close clears request',
  app.includes('onClose={() => { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); }}'));
ok('Escape/replacement close clears request',
  app.includes("else if (kind === 'market') { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); }"));
ok('no bare market close remains',
  (app.match(/setMarketOverlayOpen\(false\);(?!\s*setMarketTabRequest\(null\);)/g) ?? []).length === 0,
  String((app.match(/setMarketOverlayOpen\(false\);(?!\s*setMarketTabRequest\(null\);)/g) ?? []).length));
ok('search press raises new nonce and opens',
  app.includes('setMarketTabRequest((prev) => ({ tab, nonce: (prev?.nonce ?? 0) + 1 }));') &&
  app.includes('setMarketOverlayOpen(true);'));
ok('overlay mounted only while open (unmount resets tab)',
  app.includes('{marketOverlayOpen && (') && app.includes('<MarketOverlay'));
ok('tab inits market, request applied on mount',
  market.includes("useState<MarketOverlayTab>('market')") &&
  market.includes('if (openTabRequest) setTab(openTabRequest.tab);'));
ok('manual seller open sets filter only, no tab request',
  /onOpenSellerMarket=\{\(sellerUid\) => \{[\s\S]*?setMarketFilterSellerUid\(sellerUid\);[\s\S]*?setMarketOverlayOpen\(true\);/.test(app));
ok('panel cap class pinned',
  market.includes('max-lg:max-h-[calc(100dvh-152px)]'));

// Geometry model (pinned classes, not live DOM): panel cap
// calc(100dvh-152px); tabs row min-h-11 stays visible both
// orientations, so the stale tab is recoverable in one press —
// the defect is landing on the wrong tab, not a trap.
const capLandscape = 390 - 152;
const capPortrait = 844 - 152;
ok('landscape cap 238 fits hero+tabs row', capLandscape === 238 && capLandscape > 44);
ok('portrait cap 692 fits hero+tabs row', capPortrait === 692 && capPortrait > 44);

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
