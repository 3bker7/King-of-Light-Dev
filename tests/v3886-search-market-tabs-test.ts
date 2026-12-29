// V3.886 — the player-market overlay tabs «عروضي» and
// «مستحقاتي» are on the player's face, but dynamic search
// returned nothing for either exact name (only the whole
// «سوق اللاعبين» panel was indexed, V3.879/V3.884). A player
// looking for his listings or his claimable silver by the
// tab's own name found no way in.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const find = (q: string) => searchEverything(q)
  .find((r) => r.kind === 'menu');

const listings = find('عروضي');
check(listings?.kind === 'menu' && listings.menuId === 'market-listings'
  && listings.labelAr === 'عروضي',
  'search «عروضي» finds the listings tab', JSON.stringify(listings));
check(!!listings && searchResultKey(listings) === 'menu-market-listings',
  'listings result key is stable');

const claims = find('مستحقاتي');
check(claims?.kind === 'menu' && claims.menuId === 'market-claims'
  && claims.labelAr === 'مستحقاتي',
  'search «مستحقاتي» finds the claims tab', JSON.stringify(claims));
check(!!claims && searchResultKey(claims) === 'menu-market-claims',
  'claims result key is stable');

// Controls: the whole market panel still answers its names.
check(find('سوق اللاعبين')?.kind === 'menu',
  'control: «سوق اللاعبين» still found');
check(find('السوق العالمي')?.kind === 'menu',
  'control: «السوق العالمي» still found');

// Press path: App opens the overlay on the asked tab, and the
// overlay honours the request (nonce so a repeat press lands).
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check(app.includes("menuId === 'market-listings'") && app.includes("openMarketTab('my_listings')"),
  'App press opens market on listings tab');
check(app.includes("menuId === 'market-claims'") && app.includes("openMarketTab('claims')"),
  'App press opens market on claims tab');
check(app.includes('openTabRequest={marketTabRequest}'),
  'App passes the tab request to the overlay');

const overlay = readFileSync(
  new URL('../src/components/MarketOverlay.tsx', import.meta.url), 'utf8');
check(overlay.includes('openTabRequest') && overlay.includes('setTab(openTabRequest.tab)'),
  'overlay switches to the requested tab');

check(Number(GAME_VERSION.replace('V3.','')) >= 886, 'version at least V3.886', GAME_VERSION);

console.log(`\n==== V3.886 SEARCH MARKET TABS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
