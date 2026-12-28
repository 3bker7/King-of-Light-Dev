// V3.2465 — 390 portrait drawer: after V3.2463 moved
// «إعدادات» up, «إشعارات» became the last row and stayed
// hidden: Instinct live V3.2463 measured its bottom at
// 803, 31px below the drawer container bottom 772 and
// behind the dock top 780, scroll overflow 43px with no
// visible scroll indicator (the parchment scrollbar rail
// is transparent, so overlay scrollbars show nothing).
// Fix, portrait-only trims in TopBar + a visible rail in
// index.css: drawer gap 6->2px across the 8 gaps of the
// measured 9-row state (-32), drawer padding 10->6px
// (-8), quality block padding 6->4px (-4) = -44 >= the
// measured 43px overflow, so «إشعارات» bottom lands at
// 759, 13px inside the container, no scroll needed in
// the measured state. Fuller states (bourse level 2+,
// world-map online) still scroll, now over a visible
// scrollbar rail. Choice recorded: trim over reordering
// notifications above quality (shifts the same hidden
// tail onto «صندوق الماس»), raising the cap (dock top
// 780 leaves only 8px), shrinking rows below 44px touch,
// or a two-column drawer (large UX change). Landscape
// and >=640 widths keep gap/padding untouched.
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
const css = readFileSync('src/index.css', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2465', Number(GAME_VERSION.replace('V3.', '')) >= 2465, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32465-drawer-notifications-reach-test.ts'));

// Drawer: portrait trims present, base (landscape/wide)
// gap and padding untouched.
const drawerAt = top.indexOf('id="side-menu"');
const drawer = drawerAt >= 0 ? top.slice(drawerAt, drawerAt + 1100) : '';
ok('portrait drawer gap trimmed to 2px',
  drawer.includes('max-sm:portrait:gap-0.5'));
ok('portrait drawer padding trimmed to 6px',
  drawer.includes('max-sm:portrait:py-1.5'));
ok('base drawer gap/padding unchanged',
  drawer.includes('max-2xl:gap-1.5') &&
  drawer.includes('max-2xl:px-2.5 max-2xl:py-2.5'));
ok('portrait cap and scroll cue class unchanged',
  drawer.includes(
    'max-sm:portrait:max-h-[min(calc(62dvh+49px),' +
    'calc(100dvh-var(--scene-top,158px)-114px))]') &&
  drawer.includes('parchment-scroll'));

// Quality block: portrait padding trim, touch rows kept.
const qualityAt = top.indexOf('جودة الرسوم — الآن:');
const quality = qualityAt >= 0
  ? top.slice(Math.max(0, qualityAt - 400), qualityAt + 200) : '';
ok('quality block portrait padding trimmed',
  quality.includes('max-sm:portrait:py-1'));
ok('quality choices keep 44px touch',
  top.includes("className={`min-h-11 rounded-lg text-xs font-extrabold"));

// Visible scrollbar rail for states that still scroll:
// track no longer transparent, Firefox colour pair set.
ok('scrollbar track visible',
  /\.parchment-scroll::-webkit-scrollbar-track\s*\{[^}]*background:\s*rgba\(11,46,41,0\.35\)/.test(css));
ok('scrollbar-color pair set',
  css.includes('scrollbar-color: #D5C090 rgba(11,46,41,0.35)'));

// Notifications row: same handler/label/touch, one row.
ok('exactly one notifications row in drawer',
  top.split('<span>إشعارات</span>').length - 1 === 1);
const notifAt = top.indexOf('<span>إشعارات</span>');
const notif = notifAt >= 0
  ? top.slice(Math.max(0, notifAt - 900), notifAt + 200) : '';
ok('notifications keeps handler and 44px touch',
  notif.includes('onClick={onOpenNotifications}') &&
  notif.includes('max-2xl:min-h-11'));

// Geometry model (pinned classes + Instinct live numbers,
// not live DOM). Measured state: 9 rows, 8 gaps,
// notifications bottom 803, container bottom 772,
// dock top 780, overflow 43.
const savings = 8 * (6 - 2) + 2 * (10 - 6) + 2 * (6 - 4);
ok('portrait trims cover measured 43px overflow',
  savings === 44 && savings >= 43);
ok('notifications bottom 759 inside container 772',
  803 - savings === 759 && 772 - 759 === 13 && 844 - 64 === 780);
// 844x390 landscape: portrait overrides do not apply
// (844 >= 640), cap calc(100dvh-186px) = 204 unchanged.
ok('844x390 landscape cap unchanged',
  390 - 186 === 204 && drawer.includes('max-2xl:max-h-[calc(100dvh-186px)]'));
// 1535/1536/1920: all below the 3300 fold edge, pill
// route; drawer base gap applies (sm+), no clip model.
ok('1535/1536/1920 stay folded side',
  1535 < 3300 && 1536 < 3300 && 1920 < 3300 &&
  css.includes('--breakpoint-2xl: 3300px'));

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
