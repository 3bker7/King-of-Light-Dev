// V3.2458 — developer-news fetch race across sign-out. Opening
// notifications online starts refreshDevNewsList guarded by
// devNewsFetchToken, but the auth-state sign-out clearing never
// bumped that token (V3.2456 bumped only its action sibling) — a
// slow reply landing after sign-out, even after reopening as guest,
// passed the token check and rewrote the news list + unread badge
// over the guest face («سجّل الدخول…» above the full list, because
// items.map is not isOnline-gated). Fix: bump the token and drop
// its loading flag beside the sign-out clearing. No economy,
// aria-label, -used latch or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const panel = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
const actions = readFileSync('src/game/actionNotifications.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2458', Number(GAME_VERSION.replace('V3.', '')) >= 2458, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32458-dev-news-logout-race-test.ts'));
ok('devNewsFetchToken declared once',
  count(app, 'const devNewsFetchToken = useRef(0);') === 1);

const refreshAt = app.indexOf('const refreshDevNewsList = async');
ok('fetch captures a fresh token at start',
  refreshAt >= 0 &&
  app.indexOf('const token = ++devNewsFetchToken.current;', refreshAt) > refreshAt &&
  app.indexOf('const token = ++devNewsFetchToken.current;', refreshAt) <
    app.indexOf('await fetchDevNewsItems(store);', refreshAt));
ok('stale reply returns before list and unread writes',
  app.indexOf('if (token !== devNewsFetchToken.current) return;', refreshAt) > refreshAt &&
  app.indexOf('if (token !== devNewsFetchToken.current) return;', refreshAt) <
    app.indexOf('setDevNewsItems(items);', refreshAt) &&
  app.indexOf('setDevNewsItems(items);', refreshAt) <
    app.indexOf('setDevNewsUnread(unread);', refreshAt));
ok('stale failure returns before error write',
  count(app.slice(refreshAt, refreshAt + 900),
    'if (token !== devNewsFetchToken.current) return;') === 2);
ok('loading flag only cleared by the current token',
  app.includes(
    'if (token === devNewsFetchToken.current) setDevNewsLoading(false);'));

// Sign-out clearing block inside the auth-state subscription.
const subAt = app.indexOf('void subscribeAuthState((u) => {');
const guestAt = app.indexOf('if (!u) {', subAt);
const guestEnd = app.indexOf('worldBourseDayRef.current = null;', guestAt);
const guestBlock = guestAt >= 0 && guestEnd > guestAt
  ? app.slice(guestAt, guestEnd) : '';
ok('sign-out still bumps the action token beside its clearing',
  count(guestBlock, 'actionFetchToken.current++;') === 1 &&
  guestBlock.includes('setPendingMarketClaimSilver(0);'));
ok('sign-out bumps the dev-news token exactly once in the block',
  count(guestBlock, 'devNewsFetchToken.current++;') === 1,
  String(count(guestBlock, 'devNewsFetchToken.current++;')));
ok('exactly one dev-news bump site in App (sign-out only)',
  count(app, 'devNewsFetchToken.current++;') === 1,
  String(count(app, 'devNewsFetchToken.current++;')));
ok('sign-out drops dev-news loading beside the bump',
  guestBlock.includes(
    'devNewsFetchToken.current++;\n        setDevNewsLoading(false);'));

// The harm: guest reopen clears the list, but a late reply rewrites
// it and the badge; the panel renders items without an online gate.
const openAt = app.indexOf('const handleOpenNotifications = () => {');
const openBlock = openAt >= 0 ? app.slice(openAt, openAt + 1100) : '';
ok('guest open clears list/loading/error without a fetch',
  openBlock.includes('if (!isOnlineSession) {') &&
  openBlock.includes('setDevNewsItems([]);') &&
  openBlock.includes('setDevNewsLoading(false);') &&
  openBlock.includes('setDevNewsError(false);'));
ok('guest face names sign-in for developer news',
  panel.includes('سجّل الدخول بحسابك لقراءة أخبار المطوّر.'));
ok('news list renders without an isOnline gate',
  panel.includes('!loading &&\n            !error &&\n            items.map((news) => {'));
ok('badge adds dev-news unread to actionable items',
  actions.includes('return Math.max(0, Math.floor(devNewsUnread)) + actionItems.length;') &&
  app.includes('notificationsUnread={totalNotificationCount(devNewsUnread, actionItems)}'));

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
