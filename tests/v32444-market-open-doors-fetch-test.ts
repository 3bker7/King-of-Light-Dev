// V3.2444 — market search/return/my-offers doors fetch like the rest.
// refreshMarketState is the only fetcher after entry hydration
// (active listings, my listings, claim silver, and applying pending
// buy/withdraw/collect/deposit receipts exactly once); there is no
// periodic refresh. Notice/TopBar/world-map-seller doors fetched,
// but the «ارجع» pill, search «سوق اللاعبين» and openMarketTab
// (search «عروضي/مستحقاتي») opened raw — the empty face
// «لا عروض شغالة مناسبة دلوقتي» could lie unchecked and busy
// stayed false. Fix: void refreshMarketState() at the three doors
// (guest-safe early return; failure shows an explicit error).
// Choice: fetch at the three doors over a marketOverlayOpen effect
// (double fetch on the three doors that already fetch) or fetching
// inside the pure overlay. No economy/aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2444', Number(GAME_VERSION.replace('V3.', '')) >= 2444, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32444-market-open-doors-fetch-test.ts'));
ok('return pill fetches after opening',
  app.includes("else if (target.kind === 'market') { setMarketOverlayOpen(true); void refreshMarketState(); }"));
ok('search market door fetches after opening',
  app.includes("else if (menuId === 'market') { setMarketOverlayOpen(true); void refreshMarketState(); }"));
ok('openMarketTab fetches after opening',
  app.includes("setMarketTabRequest((prev) => ({ tab, nonce: (prev?.nonce ?? 0) + 1 }));\n    setMarketOverlayOpen(true);\n    void refreshMarketState();"));
ok('exactly six market open doors',
  (app.match(/setMarketOverlayOpen\(true\)/g) ?? []).length === 6,
  String((app.match(/setMarketOverlayOpen\(true\)/g) ?? []).length));
ok('every door plus refresh button fetches (7 void calls)',
  (app.match(/void refreshMarketState\(\)/g) ?? []).length === 7,
  String((app.match(/void refreshMarketState\(\)/g) ?? []).length));
ok('guest-safe early return',
  app.includes('if (!onlineConfigEnabled || !worldUser) return;'));
ok('fetch sets busy and clears stale error',
  app.includes('setWorldPanelBusy(true);\n    setWorldPanelError(null);'));
ok('fetcher loads listings, mine and claim silver',
  app.includes('fetchActiveMarketListings(epochDay)') &&
  app.includes('fetchMyMarketListings(worldUser.uid)') &&
  app.includes('fetchMyMarketClaimSilver(worldUser.uid)'));
ok('fetcher applies pending receipts',
  app.includes('fetchMyMarketReceipts(worldUser.uid)'));
ok('no periodic market refresh exists',
  !/setInterval\([^)]*refreshMarketState/.test(app));
ok('false-empty face is the unchecked state',
  overlay.includes('لا عروض شغالة مناسبة دلوقتي في السوق العالمي.'));
ok('busy drives the refresh spinner',
  overlay.includes("busy ? 'animate-spin' : ''"));

// Geometry model (pinned classes, not live DOM): fixed inset-0 p-3,
// panel w-full max-w-[600px], max-lg cap calc(100dvh-152px).
// 390x844: width 390-24=366, cap 844-152=692.
// 844x390: width 600, cap 390-152=238.
const portraitW = Math.min(600, 390 - 24);
const portraitCap = 844 - 152;
const landscapeW = Math.min(600, 844 - 24);
const landscapeCap = 390 - 152;
ok('portrait panel 366 wide cap 692',
  portraitW === 366 && portraitCap === 692 &&
  overlay.includes('max-w-[600px]') &&
  overlay.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape panel 600 wide cap 238',
  landscapeW === 600 && landscapeCap === 238 &&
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
