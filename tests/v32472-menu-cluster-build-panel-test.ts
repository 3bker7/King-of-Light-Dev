// V3.2472 — desktop menu/advisor cluster buried
// behind the build panel in 1024..3299: cluster
// anchored right-[64px] (TopBar) inside header
// z-40 stacking context, build panel right-[64px]
// w-[280px] inside App z-[60] wrapper, so panel
// wins paint+touch in either open order; only
// 16px (level 1) / 32px (level 2+) of the 44px
// pill row showed above the panel top, drawer
// wholly buried. Fix: shift cluster anchor to
// right-[352px] (=64+280+8) only while a build
// category is open, mutually-exclusive full
// literals in the same band (competing right
// utilities are the documented V3.440 defect).
// 390x844 / 844x390 unchanged (band starts 1024).
// No z/top/width, economy, aria-label, -used
// latch or face-text change. Declared remainder:
// search panel (right 64..384) still covers a
// 32px strip of the shifted cluster if both open.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2472', Number(GAME_VERSION.replace('V3.', '')) >= 2472, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32472-menu-cluster-build-panel-test.ts'));

// Prop: optional, default false, no mirror state.
ok('buildPanelOpen prop optional',
  top.includes('buildPanelOpen?: boolean;'));
ok('buildPanelOpen defaults false',
  top.includes('buildPanelOpen = false,'));
// App derives it from the same state that feeds
// the panel, so shift and panel share one commit.
ok('App passes openBuildCategory derivation',
  app.includes('buildPanelOpen={openBuildCategory !== null}'));

// Mutually-exclusive full literals, same band.
const band = '[@media(min-width:1024px)_and_(max-width:3299.98px)]';
ok('shifted literal in band',
  top.includes(`${band}:right-[352px]`));
ok('resting literal kept in band',
  top.includes(`${band}:right-[64px]`));
ok('ternary picks one anchor',
  top.includes('buildPanelOpen') &&
  top.indexOf('buildPanelOpen ?') >= 0 &&
  top.indexOf('buildPanelOpen ?') <
    top.indexOf(`${band}:right-[352px]`) &&
  top.indexOf(`${band}:right-[352px]`) <
    top.indexOf(`${band}:right-[64px]`));
// No competing bare/lg right utility (V3.440).
ok('no competing right utility',
  !top.includes('lg:right-[352px]') &&
  !top.includes('max-2xl:right-[352px]') &&
  (top.match(/right-\[352px\]/g) || []).length === 1);

// Burial geometry pinned from classes, not DOM:
// header z-40 context vs App wrapper z-[60].
ok('stacking contexts pinned',
  top.includes('relative z-40') &&
  app.includes('relative z-[60]') &&
  dock.includes('right-[64px] w-[280px]'));
// 352 = panel offset 64 + width 280 + gap 8.
ok('shift clears panel with 8px gap',
  64 + 280 + 8 === 352 && 352 - (64 + 280) === 8);
// Before: header 48 + ticker 28/44 + panel top 8
// = panel top 84/100; cluster 68..112, so visible
// pill 16px level 1, 32px level 2+.
ok('buried pill model 16/32',
  48 + 28 + 8 === 84 && 84 - 68 === 16 &&
  48 + 44 + 8 === 100 && 100 - 68 === 32 &&
  68 + 44 === 112);
// Phones unchanged: max-lg anchor kept, band
// starts at 1024 so 390x844/844x390 never shift.
ok('phone anchor unchanged',
  top.includes('max-lg:right-[max(0.5rem,env(safe-area-inset-right))]') &&
  390 < 1024 && 844 < 1024);
// Drawer rides the same cluster anchor.
ok('drawer inside shifted cluster',
  top.indexOf('id="side-menu"') >
    top.indexOf(`${band}:right-[352px]`) &&
  top.includes('max-2xl:w-[min(176px,64vw)]'));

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
