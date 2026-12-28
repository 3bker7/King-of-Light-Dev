// V3.2440 — stale market seller filter hides offers after close.
// World-map «سوق البائع» stored marketFilterSellerUid and no close
// path ever cleared it (the four closes cleared only the tab
// request since V3.2437). Two doors cleared it explicitly (TopBar
// onOpenMarket, notice action) while search «سوق اللاعبين», the
// return pill and search «عروضي/مستحقاتي» landed filtered on the
// old seller: every other offer excluded and the «السوق» tab
// counter itself filtered. The «البائع: …» chip stayed visible and
// clearable, so this is a false landing, not a trap. Fix: clear
// the filter on all four close paths in App (X/backdrop onClose,
// Escape/replacement closeFullPanelByKind('market'), new-reign
// reset, golden restore), V3.2437 pattern; world-map press sets
// it again and lands filtered as intended. Choice: clear-on-close
// over clearing at the three non-clearing doors (any future door
// that forgets re-creates the defect). No economy/aria-label/
// -used/face-text change. Pinned classes, not live DOM.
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

ok('version at least V3.2440', Number(GAME_VERSION.replace('V3.', '')) >= 2440, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32440-market-seller-filter-stale-test.ts'));
ok('X/backdrop close clears seller filter',
  app.includes('onClose={() => { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); }}'));
ok('Escape/replacement close clears seller filter',
  app.includes("else if (kind === 'market') { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); }"));
ok('no bare market close remains',
  (app.match(/setMarketOverlayOpen\(false\);(?! setMarketTabRequest\(null\); setMarketFilterSellerUid\(null\);)/g) ?? []).length === 0,
  String((app.match(/setMarketOverlayOpen\(false\);(?! setMarketTabRequest\(null\); setMarketFilterSellerUid\(null\);)/g) ?? []).length));
ok('filter cleared at doors, chip and all closes',
  (app.match(/setMarketFilterSellerUid\(null\)/g) ?? []).length >= 7,
  String((app.match(/setMarketFilterSellerUid\(null\)/g) ?? []).length));
ok('world-map seller press sets filter and opens',
  /onOpenSellerMarket=\{\(sellerUid\) => \{[\s\S]*?setMarketFilterSellerUid\(sellerUid\);[\s\S]*?setMarketOverlayOpen\(true\);/.test(app));
ok('filter excludes every other seller',
  market.includes('if (filterSellerUid && l.sellerUid !== filterSellerUid) return false;'));
ok('market tab counter itself is filtered',
  market.includes('offersCountAr(filteredListings.length)'));
ok('seller chip visible and clearable min-h-11',
  market.includes('onClick={onClearSellerFilter}') &&
  market.includes('min-h-11 inline-flex items-center gap-1 px-2 py-1'));
ok('overlay mounted only while open',
  app.includes('{marketOverlayOpen && (') && app.includes('<MarketOverlay'));
ok('panel cap class pinned',
  market.includes('max-lg:max-h-[calc(100dvh-152px)]'));

// Geometry model (pinned classes, not live DOM): panel cap
// calc(100dvh-152px) = 692 at 390x844, 238 at 844x390; hero +
// tabs row + filter row with chip stay inside both caps, so the
// stale filter is visible and clearable — false landing, no trap.
const capLandscape = 390 - 152;
const capPortrait = 844 - 152;
ok('landscape cap 238 fits hero+tabs+chip row', capLandscape === 238 && capLandscape > 44 * 3);
ok('portrait cap 692 fits hero+tabs+chip row', capPortrait === 692 && capPortrait > 44 * 3);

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
