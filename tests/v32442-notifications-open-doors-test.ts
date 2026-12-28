// V3.2442 — notifications search/return doors fetch like the bell.
// handleOpenNotifications is the only fetcher (dev news + online
// action state, watermark advance, guest clear, phone scene-panel
// close), but search «إشعارات» and the «ارجع» pill opened the panel
// with raw setNotificationsOpen(true): first search-open online
// showed a false empty list with no loading state, return reopened
// a stale list/error and never advanced the read watermark. Fix:
// both doors call handleOpenNotifications(), leaving exactly one
// setNotificationsOpen(true) in App (inside the handler). Choice:
// route both doors through the one handler over a notificationsOpen
// effect (double fetch / false-empty flash) or fetching inside the
// pure panel. No economy/aria-label/-used/face-text change.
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
const panel = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2442', Number(GAME_VERSION.replace('V3.', '')) >= 2442, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32442-notifications-open-doors-test.ts'));
ok('return pill opens through handler',
  app.includes("else if (target.kind === 'notifications') handleOpenNotifications();"));
ok('search result opens through handler',
  app.includes("else if (menuId === 'notifications') handleOpenNotifications();"));
ok('exactly one raw open setter remains (inside handler)',
  (app.match(/setNotificationsOpen\(true\)/g) ?? []).length === 1,
  String((app.match(/setNotificationsOpen\(true\)/g) ?? []).length));
ok('bell door already uses handler',
  app.includes('onOpenNotifications={() => handleOpenNotifications()}'));
ok('handler advances read watermark',
  app.includes('setDevNewsLastRead(watermark);'));
ok('handler clears lists for guest/local',
  app.includes('setDevNewsItems([]);') &&
  app.includes('setActionLoading(false);'));
ok('handler fetches dev news and online actions once',
  app.includes('void refreshDevNewsList(watermark);') &&
  app.includes('void refreshOnlineActionState();'));
ok('handler closes scene panels on phone',
  app.includes('const handleOpenNotifications = () => {\n    closeScenePanelsOnPhone();'));
ok('panel stays pure (no fetch effect)',
  !panel.includes('useEffect'));
ok('false-empty line exists behind loading/error/online gate',
  panel.includes('!loading && !error && isOnline && items.length === 0') &&
  panel.includes('لا توجد أخبار من المطوّر بعد'));
ok('loading line replaces empty while fetching',
  panel.includes('جارٍ جلب الأخبار…'));

// Geometry model (pinned classes, not live DOM): DevNewsPanel
// fixed inset-0, max-sm:pb-[64px], w-full sm:max-w-md,
// max-h-[82dvh] max-lg:landscape:max-h-[calc(100dvh-152px)].
// 390x844: full-width sheet, cap floor(844*0.82)=692, bottom at
// 844-64=780. 844x390: width 448, cap 390-152=238.
const portraitCap = Math.floor(844 * 0.82);
const landscapeCap = 390 - 152;
ok('portrait sheet 390 wide cap 692 bottom 780',
  portraitCap === 692 && 844 - 64 === 780 &&
  panel.includes('max-sm:pb-[64px]') &&
  panel.includes('max-h-[82dvh]'));
ok('landscape panel 448 wide cap 238',
  landscapeCap === 238 &&
  panel.includes('sm:max-w-md') &&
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
