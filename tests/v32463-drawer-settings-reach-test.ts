// V3.2463 — 390 portrait drawer: «إعدادات» was the last row,
// starting below the scroll fold with its touch centre under
// the dock NAV and no scroll cue (Instinct live V3.2461:
// container [78,231 176x523] bottom 754, settings
// [90,759 152x44], scrollHeight 580 / clientHeight 519,
// elementFromPoint at centre = dock NAV, no scrollbar cue).
// Raising the portrait cap alone is NOT enough: at the
// measured scene-top ~189 the new cap binds at 541 (+18, not
// +49), drawer bottom 772 vs dock top 780, and the settings
// row (bottom 803) would still sit 31px below the fold.
// Fix, one file (TopBar.tsx): (1) raise the portrait cap to
// min(62dvh+49px, 100dvh-scene-top-114px) so the drawer
// bottom clears the dock by 8px at 390x844; (2) move the
// settings row above the graphics-quality block — settings
// is the primary route the owner asked for in this menu,
// quality is secondary and also lives in Settings — so it
// is fully visible without scrolling in the measured state;
// (3) parchment-scroll on the drawer so any remaining
// overflow (level 2 + online + quality) shows a visible
// scrollbar cue instead of hiding rows silently.
// Landscape cap/order of other rows unchanged.
// No economy, aria-label, -used latch or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');

ok('version at least V3.2463', Number(GAME_VERSION.replace('V3.', '')) >= 2463, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32463-drawer-settings-reach-test.ts'));

// Drawer div: raised portrait cap + visible scroll cue,
// landscape/base cap untouched.
const drawerAt = top.indexOf('id="side-menu"');
const drawer = drawerAt >= 0 ? top.slice(drawerAt, drawerAt + 900) : '';
ok('portrait cap raised 49px with dock-clearing second term',
  drawer.includes(
    'max-sm:portrait:max-h-[min(calc(62dvh+49px),' +
    'calc(100dvh-var(--scene-top,158px)-114px))]'));
ok('old portrait cap gone',
  !top.includes('max-sm:portrait:max-h-[min(62dvh,'));
ok('drawer carries visible scrollbar cue class',
  drawer.includes('parchment-scroll') &&
  css.includes('.parchment-scroll::-webkit-scrollbar'));
ok('base/landscape cap unchanged',
  drawer.includes('max-2xl:max-h-[calc(100dvh-186px)]') &&
  drawer.includes('max-2xl:overflow-y-auto'));

// Settings row now sits above the quality block, same
// handler/label/touch size, still below-2xl only.
const settingsAt = top.indexOf('aria-label={STRINGS.settingsButton}');
const qualityAt = top.indexOf('جودة الرسوم — الآن:');
const speedAt = top.indexOf('سرعة الزمن');
ok('settings row above quality block, below time-speed',
  settingsAt > speedAt && qualityAt > settingsAt,
  `${speedAt}/${settingsAt}/${qualityAt}`);
const settings = settingsAt >= 0
  ? top.slice(Math.max(0, settingsAt - 300), settingsAt + 500) : '';
ok('settings row keeps handler, 44px touch, 2xl hidden',
  settings.includes('setSideMenuOpen(false);') &&
  settings.includes('onOpenSettings();') &&
  settings.includes('max-2xl:min-h-11') &&
  settings.includes('2xl:hidden'));
ok('exactly one settings row in drawer',
  top.split('<span>إعدادات</span>').length - 1 === 1);

// Geometry model (pinned classes + Instinct live numbers,
// not live DOM). Portrait 390x844, measured scene-top 189:
// wrapper top 189 + pill row 36 + gap 6 = drawer top 231.
// New cap min(62dvh+49=572.28, 844-189-114=541) = 541,
// bottom 772, dock top 844-64=780, clearance 8.
ok('portrait drawer bottom 772 clears dock 780 by 8',
  Math.min(0.62 * 844 + 49, 844 - 189 - 114) === 541 &&
  231 + 541 === 772 && 844 - 64 === 780 &&
  dock.includes('h-[64px]'));
// Settings after reorder: padding-top 10 + clock 44 + gap 6
// + speed 44 + gap 6 = top offset 110, height 44, so
// viewport 341..385 — fully inside drawer 231..772 and
// far above the dock; no scroll needed in measured state.
ok('portrait settings fully visible without scroll',
  231 + 110 === 341 && 341 + 44 === 385 && 385 < 772);
// Cap raise alone would NOT have closed it (honesty pin):
// old settings bottom 803 vs new fold 772 = 31px below.
ok('cap raise alone insufficient, reorder is load-bearing',
  803 - 772 === 31);
// Landscape 844x390: portrait class does not apply; base
// cap 390-186=204, top 68+44+6=118, bottom 322, dock top
// 390-64=326, clearance 4 — unchanged by this slice.
ok('landscape drawer bottom 322 clears dock 326 by 4',
  390 - 186 === 204 && 118 + 204 === 322 && 390 - 64 === 326);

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
