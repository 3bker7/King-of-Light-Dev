// V3.2456 — notifications fetch race across sign-out. Opening the
// notifications panel starts refreshOnlineActionState guarded by
// actionFetchToken, but the auth-state sign-out clearing (dues +
// agreements zeroed) never bumped the token — a slow fetch reply
// landing after sign-out passed the token check and rewrote the
// previous account's market/embassy dues over the clearing, so a
// guest saw the badge and both claim rows (the two claim items in
// actionNotifications are amount-gated only, never myUid-gated, and
// opening notifications as guest does not re-zero them). Fix: bump
// the token and drop the loading flag beside the sign-out clearing.
// No economy/aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const notif = readFileSync('src/game/actionNotifications.ts', 'utf8');
const panel = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2456', Number(GAME_VERSION.replace('V3.', '')) >= 2456, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32456-notifications-logout-race-test.ts'));
ok('actionFetchToken declared once',
  count(app, 'const actionFetchToken = useRef(0);') === 1);
const refreshAt = app.indexOf('const refreshOnlineActionState = async () => {');
ok('fetch captures a fresh token at start',
  refreshAt >= 0 &&
  app.indexOf('const token = ++actionFetchToken.current;', refreshAt) > refreshAt &&
  app.indexOf('const token = ++actionFetchToken.current;', refreshAt) <
    app.indexOf('await fetchOnlineActionState', refreshAt));
ok('stale reply returns before any dues write',
  app.indexOf('if (token !== actionFetchToken.current) return;', refreshAt) > refreshAt &&
  app.indexOf('if (token !== actionFetchToken.current) return;', refreshAt) <
    app.indexOf('setPendingMarketClaimSilver(round.marketClaimSilver);', refreshAt));
ok('loading flag only cleared by the current token',
  app.includes('if (token === actionFetchToken.current) setActionLoading(false);'));

// Sign-out clearing block inside the auth-state subscription.
const subAt = app.indexOf('void subscribeAuthState((u) => {');
const guestAt = app.indexOf('if (!u) {', subAt);
const guestEnd = app.indexOf('worldBourseDayRef.current = null;', guestAt);
const guestBlock = guestAt >= 0 && guestEnd > guestAt
  ? app.slice(guestAt, guestEnd) : '';
ok('sign-out clearing zeroes dues and agreements',
  guestBlock.includes('setPendingMarketClaimSilver(0);') &&
  guestBlock.includes('setEmbassyAgreements([]);') &&
  guestBlock.includes('setPendingEmbassyPaymentGold(0);'));
ok('sign-out bumps the fetch token exactly once in the block',
  count(guestBlock, 'actionFetchToken.current++;') === 1,
  String(count(guestBlock, 'actionFetchToken.current++;')));
ok('exactly one token bump site in App (sign-out only)',
  count(app, 'actionFetchToken.current++;') === 1,
  String(count(app, 'actionFetchToken.current++;')));
ok('sign-out drops the loading flag beside the bump',
  guestBlock.includes('actionFetchToken.current++;\n        setActionLoading(false);'));

// The harm: both claim rows are amount-gated only, so revived dues
// show to a guest with no myUid gate to hide them.
ok('market claim row amount-gated only',
  notif.includes('if (claimSilver > 0) {') &&
  notif.includes("titleAr: 'مستحقات فضة في السوق',"));
ok('embassy claim row amount-gated only',
  notif.includes('input.pendingEmbassyPaymentGold > 0') &&
  notif.includes("titleAr: 'مستحقات سفارات بانتظار التحصيل',"));
const claimAt = notif.indexOf('// 3. Collectable gold.');
ok('no myUid gate over the claim rows',
  claimAt >= 0 && !notif.slice(claimAt).includes('myUid'));
ok('guest open does not re-zero dues (revival would persist)',
  app.includes("if (!isOnlineSession) {") &&
  !app.slice(app.indexOf('const handleOpenNotifications'),
    app.indexOf('void refreshDevNewsList')).includes('setPendingMarketClaimSilver(0)'));

// Geometry model (pinned classes, not live DOM): panel w-full
// sm:max-w-md (448), max-h-[82dvh], landscape cap 100dvh-152.
ok('portrait panel 390 cap 692',
  Math.floor(844 * 0.82) === 692 &&
  panel.includes('w-full sm:max-w-md') &&
  panel.includes('max-h-[82dvh]'));
ok('landscape panel 448 cap 238',
  390 - 152 === 238 &&
  panel.includes('max-lg:landscape:max-h-[calc(100dvh-152px)]'));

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
