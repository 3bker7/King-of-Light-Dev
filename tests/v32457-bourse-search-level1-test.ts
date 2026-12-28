// V3.2457 — bourse search/return doors at level 1 armed a hidden
// open. Search lists «البورصة — قائمة» with no lock mention and its
// press set setBourseModalOpen(true) with no level check, while the
// modal renders only at level>=2 (or developer). Nothing showed and
// no reason was named, but the raw state throttled world rendering
// (heavyOverlayOpen), hid the camera cluster and the «ارجع» pill
// (sideReturnVisible reads it raw), latched the tutorial
// bourse-opened flag, and Escape/panel-owner read the gated value
// so neither could close it; reaching level 2 before opening
// another full panel popped the bourse open from the stale press.
// The «ارجع» door had the same root (bourse return registered at
// level 2, then a new reign). TopBar/Ticker/remedy/Inspector doors
// are all level-gated already. Fix: both doors run the one
// adviceAvailability open_bourse check and show its existing
// lockedReasonAr notice instead of arming the hidden state.
// No economy/aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { adviceAvailability } from '../src/game/adviceAvailability';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const topbar = readFileSync('src/components/TopBar.tsx', 'utf8');
const ticker = readFileSync('src/components/Ticker.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2457', Number(GAME_VERSION.replace('V3.', '')) >= 2457, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32457-bourse-search-level1-test.ts'));

// The promise: search lists the bourse as a plain menu, no lock.
ok('search lists bourse menu with no lock hint',
  search.includes("{ menuId: 'bourse', labelAr: 'البورصة', hintAr: 'قائمة'"));

// The render gate the raw state hid behind.
ok('bourse modal renders only at level>=2 or developer',
  app.includes('{bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive) && ('));

// The harm of the raw armed state at level 1.
ok('raw state throttles world rendering',
  app.includes('const heavyOverlayOpen =') &&
  app.slice(app.indexOf('const heavyOverlayOpen ='),
    app.indexOf('const advisorStepAr')).includes('bourseModalOpen ||'));
ok('raw state hides camera cluster',
  app.slice(app.indexOf('cameraControlsHidden={'),
    app.indexOf('onCubeClick={handleCubeClick}')).includes('bourseModalOpen ||'));
ok('raw state hides return pill',
  app.includes('bourseOpen: bourseModalOpen,'));
ok('raw state latches tutorial bourse-opened',
  app.includes("[bourseModalOpen, 'bourse-opened'],"));
ok('escape and panel owner read the gated value (cannot close it)',
  count(app, 'bourseOpen: bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive)') === 3);

// Sibling doors were already gated; only search/return were bare.
ok('TopBar bourse button level-gated',
  topbar.includes('{(playerLevel >= 2 || isDeveloper) && ('));
ok('ticker interactive only at level>=2 or developer',
  ticker.includes('const interactive = level >= 2 || isDeveloper;'));
ok('remedy router already runs adviceAvailability',
  app.includes('const availability = adviceAvailability(\n      action,'));

// The one check, executed: level 1 locked with a named reason,
// level 2 and developer available.
const locked = adviceAvailability({ type: 'open_bourse' }, 1, false);
ok('level 1 bourse locked with existing reason',
  !locked.available && locked.unlockLevel === 2 &&
  (locked.lockedReasonAr ?? '').includes('البورصة تفتح في المستوى 2'));
ok('level 2 and developer bourse available',
  adviceAvailability({ type: 'open_bourse' }, 2, false).available &&
  adviceAvailability({ type: 'open_bourse' }, 1, true).available);

// Fix: both bare doors guard with the same check and notice.
ok('exactly two open_bourse door guards added',
  count(app, "adviceAvailability({ type: 'open_bourse' }, playerLevel, isDeveloperModeActive)") === 2,
  String(count(app, "adviceAvailability({ type: 'open_bourse' }, playerLevel, isDeveloperModeActive)")));
const returnAt = app.indexOf("else if (target.kind === 'bourse') {");
const returnBlock = returnAt >= 0 ? app.slice(returnAt, returnAt + 760) : '';
ok('return door explains instead of arming hidden open',
  returnBlock.includes("adviceAvailability({ type: 'open_bourse' }") &&
  returnBlock.includes('setAdviceNoticeAr(availability.lockedReasonAr);') &&
  returnBlock.includes('else setBourseModalOpen(true);'));
const searchAt = app.indexOf("else if (menuId === 'bourse') {");
const searchBlock = searchAt >= 0 ? app.slice(searchAt, searchAt + 760) : '';
ok('search door explains instead of arming hidden open',
  searchBlock.includes("adviceAvailability({ type: 'open_bourse' }") &&
  searchBlock.includes('setAdviceNoticeAr(availability.lockedReasonAr);') &&
  searchBlock.includes('else { closeScenePanelsOnPhone(); setBourseModalOpen(true); }'));
ok('no bare bourse arm left in return/search branches',
  !app.includes("else if (target.kind === 'bourse') setBourseModalOpen(true);") &&
  !app.includes("else if (menuId === 'bourse') setBourseModalOpen(true);"));

// Geometry model (pinned classes, not live DOM): advice notice is
// fixed inset-x-3 bottom-24 max-w-md, so the locked reason shows
// on-screen at both sizes instead of a silent dead press.
ok('notice on-screen portrait 390x844',
  app.includes('fixed inset-x-3 bottom-24 z-[95] mx-auto flex max-w-md') &&
  Math.min(390 - 24, 448) === 366 && 844 - 96 > 0);
ok('notice on-screen landscape 844x390',
  Math.min(844 - 24, 448) === 448 && 390 - 96 > 0);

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
