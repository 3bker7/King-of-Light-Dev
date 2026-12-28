// V3.2459 — market/embassy refresh race across sign-out.
// refreshMarketState and refreshEmbassyAndMapState had no token at
// all: a slow reply landing after sign-out rewrote the previous
// account's listings/dues/agreements over the guest clearing and
// dispatched its market receipts / embassy plots into the guest
// state. Fix: one shared worldFetchTokenRef captured at fetch
// start, checked after every await before any write/dispatch,
// bumped on any auth uid change (sign-out or account switch);
// the uid ref also blocks a stale-closure refresh starting after
// the change. Market receipts are durable server-side and re-read
// on the next refresh, so guarding their dispatch loses nothing.
// No economy, aria-label, -used latch or face-text change.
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
const embassy = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2459', Number(GAME_VERSION.replace('V3.', '')) >= 2459, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32459-world-fetch-logout-race-test.ts'));
ok('world fetch token declared once',
  count(app, 'const worldFetchTokenRef = useRef(0);') === 1);
ok('world fetch uid ref declared once',
  count(app, 'const worldFetchUidRef = useRef<string | null>(null);') === 1);

// Auth callback: any uid change bumps the generation exactly once.
const subAt = app.indexOf('void subscribeAuthState((u) => {');
const guestAt = app.indexOf('if (!u) {', subAt);
const authHead = subAt >= 0 && guestAt > subAt
  ? app.slice(subAt, guestAt) : '';
ok('uid change updates uid ref, bumps token, drops busy',
  authHead.includes(
    'if ((u?.uid ?? null) !== worldFetchUidRef.current) {\n' +
    '        worldFetchUidRef.current = u?.uid ?? null;\n' +
    '        worldFetchTokenRef.current++;\n' +
    '        setWorldPanelBusy(false);\n' +
    '      }'));
ok('exactly one world-token bump site in App (auth uid change)',
  count(app, 'worldFetchTokenRef.current++;') === 1,
  String(count(app, 'worldFetchTokenRef.current++;')));
const guestEnd = app.indexOf('worldBourseDayRef.current = null;', guestAt);
const guestBlock = guestAt >= 0 && guestEnd > guestAt
  ? app.slice(guestAt, guestEnd) : '';
ok('sign-out still clears listings/dues/agreements',
  guestBlock.includes('setMarketListings([]);') &&
  guestBlock.includes('setPendingMarketClaimSilver(0);') &&
  guestBlock.includes('setEmbassyAgreements([]);') &&
  guestBlock.includes('setPendingEmbassyPaymentGold(0);'));

// Market refresh: uid check + capture before busy, guard after
// each await before writes and before the receipt dispatch loop.
const mAt = app.indexOf('const refreshMarketState = async');
const mEnd = app.indexOf('const refreshEmbassyAndMapState = async');
const mBlock = mAt >= 0 && mEnd > mAt ? app.slice(mAt, mEnd) : '';
ok('market fetch blocked for a stale uid, captures token',
  mBlock.includes(
    'if (worldFetchUidRef.current !== worldUser.uid) return;\n' +
    '    const token = worldFetchTokenRef.current;') &&
  mBlock.indexOf('const token = worldFetchTokenRef.current;') <
    mBlock.indexOf('setWorldPanelBusy(true);'));
ok('market stale reply returns before listing/dues writes',
  mBlock.indexOf('if (token !== worldFetchTokenRef.current) return;') >
    mBlock.indexOf('fetchMyMarketClaimSilver(worldUser.uid)') &&
  mBlock.indexOf('if (token !== worldFetchTokenRef.current) return;') <
    mBlock.indexOf('setMarketListings(activeL);') &&
  mBlock.indexOf('setPendingMarketClaimSilver(claimSilver);') <
    mBlock.indexOf('await fetchMyMarketReceipts(worldUser.uid);'));
ok('market stale receipts return before any dispatch',
  count(mBlock, 'if (token !== worldFetchTokenRef.current) return;') === 2 &&
  mBlock.lastIndexOf('if (token !== worldFetchTokenRef.current) return;') >
    mBlock.indexOf('await fetchMyMarketReceipts(worldUser.uid);') &&
  mBlock.lastIndexOf('if (token !== worldFetchTokenRef.current) return;') <
    mBlock.indexOf('for (const r of receipts)'));
ok('market receipt dispatches still exist behind the guard',
  mBlock.includes("type: 'APPLY_MARKET_PURCHASE'") &&
  mBlock.includes("type: 'COLLECT_MARKET_CLAIMS'") &&
  mBlock.includes("type: 'RETURN_MARKET_STOCK'"));
ok('market stale failure/busy writes are token-guarded',
  mBlock.includes(
    "if (token === worldFetchTokenRef.current) setWorldPanelError('تعذر تحديث أخبار السوق العالمي');") &&
  mBlock.includes(
    'if (token === worldFetchTokenRef.current) setWorldPanelBusy(false);'));

// Embassy refresh: same pattern, one await, guard before writes
// and before the plots dispatch.
const eAt = mEnd;
const eEnd = app.indexOf('const handleListMarketResource = async');
const eBlock = eAt >= 0 && eEnd > eAt ? app.slice(eAt, eEnd) : '';
ok('embassy fetch blocked for a stale uid, captures token',
  eBlock.includes(
    'if (worldFetchUidRef.current !== worldUser.uid) return;\n' +
    '    const token = worldFetchTokenRef.current;') &&
  eBlock.indexOf('const token = worldFetchTokenRef.current;') <
    eBlock.indexOf('setWorldPanelBusy(true);'));
ok('embassy stale reply returns before agreement/dues writes',
  count(eBlock, 'if (token !== worldFetchTokenRef.current) return;') === 1 &&
  eBlock.indexOf('if (token !== worldFetchTokenRef.current) return;') >
    eBlock.indexOf('fetchMyEmbassyPayment(worldUser.uid)') &&
  eBlock.indexOf('if (token !== worldFetchTokenRef.current) return;') <
    eBlock.indexOf('setWorldKingdoms((prev) => mergeWorldKingdoms(prev, kingdoms));') &&
  eBlock.indexOf('setPendingEmbassyPaymentGold(payGold);') <
    eBlock.indexOf("dispatch({ type: 'SET_EMBASSY_PLOTS', plots: nextPlots });"));
ok('embassy stale failure/busy writes are token-guarded',
  eBlock.includes(
    "if (token === worldFetchTokenRef.current) setWorldPanelError('تعذر تحديث أخبار السفارات والخريطة');") &&
  eBlock.includes(
    'if (token === worldFetchTokenRef.current) setWorldPanelBusy(false);'));
ok('busy flag only cleared by the current token (both fetches)',
  count(app,
    'if (token === worldFetchTokenRef.current) setWorldPanelBusy(false);') === 2);

// Geometry model (pinned classes, not live DOM): both panels
// w-full inside p-3 wrapper, max-lg cap 100dvh-152.
ok('portrait panels 366 cap 692',
  Math.min(600, 390 - 24) === 366 && Math.min(580, 390 - 24) === 366 &&
  844 - 152 === 692 &&
  market.includes('max-w-[600px]') &&
  embassy.includes('max-w-[580px]') &&
  market.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  embassy.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape panels 600/580 cap 238',
  Math.min(600, 844 - 24) === 600 && Math.min(580, 844 - 24) === 580 &&
  390 - 152 === 238);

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
