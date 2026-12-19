// V3.440 Instinct live: Escape did not close the pause/side menu
// (V3.405 session), and the open side menu blocked the search
// button until Escape (V3.437). Root cause: TopBar menu state and
// BuildDock search state are local, invisible to App's Escape stack.
import { readFileSync } from 'node:fs';
import { topBarEscapeLayer } from '../src/components/topBarEscape';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { searchEverything } from '../src/game/globalSearch';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => { c ? pass++ : (fail++, console.log('FAIL', n, d)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp shape', GAME_VERSION);

const none = {
  proStubOpen: false, devMenuOpen: false, speedMenuOpen: false,
  fpsMenuOpen: false, clockTipOpen: false, sideMenuOpen: false,
};
ok(topBarEscapeLayer(none) === null, 'no menu open: Escape falls through to App');
ok(topBarEscapeLayer({ ...none, sideMenuOpen: true }) === 'side',
  'side menu alone closes on Escape');
ok(topBarEscapeLayer({ ...none, sideMenuOpen: true, speedMenuOpen: true }) === 'speed',
  'speed dropdown closes before its side menu (one layer)');
ok(topBarEscapeLayer({ ...none, sideMenuOpen: true, fpsMenuOpen: true }) === 'fps',
  'fps menu closes before its side menu');
ok(topBarEscapeLayer({ ...none, sideMenuOpen: true, clockTipOpen: true }) === 'clock',
  'clock tooltip closes before its side menu');
ok(topBarEscapeLayer({ ...none, proStubOpen: true, sideMenuOpen: true }) === 'pro',
  'PRO modal is topmost');
ok(topBarEscapeLayer({ ...none, devMenuOpen: true, sideMenuOpen: true }) === 'dev',
  'dev menu closes before side menu');

const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok(!topBar.includes("addEventListener('keydown'"),
  'TopBar adds no second Escape listener (V3.371 single-owner law)');
ok(topBar.includes('onMenuOpenChange?.(topBarMenuOpen)'),
  'TopBar reports local menu open state to App');
ok(topBar.includes('if (menuCloseSignal <= 0) return;'),
  'TopBar closes only on App signal');
for (const setter of [
  'setProStubOpen(false)', 'setDevMenuOpen(false)', 'setSpeedMenuOpen(false)',
  'setFpsMenuOpen(false)', 'setClockTipOpen(false)', 'setSideMenuOpen(false)',
]) ok(topBar.includes(setter), `Escape can close via ${setter}`);

const app = readFileSync('src/App.tsx', 'utf8');
const escapeAt = app.indexOf('const handleEscape');
const stack = app.slice(escapeAt, escapeAt + 2500);
const fullPanelBranch = stack.indexOf('else if (visibleFullPanel() !== null) {');
const topBarBranch = stack.indexOf('else if (topBarMenuOpen) {');
const buildBranch = stack.indexOf('activeBuildTheme !== null ||');
// V3.446 Instinct V3.445: armed tool first (search/TopBar ate the
// press and the tool stayed armed). V3.1062: then the one
// visible full panel (search included, real render order), then
// the TopBar menu it covers.
ok(buildBranch > 0 && fullPanelBranch > buildBranch && topBarBranch > fullPanelBranch,
  'App Escape order: build tool, visible full panel, TopBar menu');
ok(app.includes('searchOpen={searchPanelOpen}') && !app.includes('searchCloseSignal'),
  'App owns search-open directly, no close signal');
ok(app.includes('onMenuOpenChange={setTopBarMenuOpen}') &&
   app.includes('menuCloseSignal={topBarMenuCloseSignal}'),
  'App wires TopBar menu report + close signal');

const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok(dock.includes('data-search-panel="true"'), 'search panel marked for Escape order');
// V3.443 law supersedes: close keeps the query so «ارجع: البحث»
// restores field + results (Instinct V3.441 found it emptied).
ok(!dock.includes('searchCloseSignal') && dock.includes('keep the query'),
  'controlled close keeps query for return');

// Instinct V3.438: search found no bridge at all.
const cubes = Array.from({ length: 144 }, (_, i) => ({
  id: i, row: Math.floor(i / 12), col: i % 12, owner: 'player', themeId: null,
}));
const bridges = [{ id: 1, kind: 'wooden' as const, row: 8, col: 6, dir: 'E' as const }];
for (const q of ['كوبري', 'جسر', 'كبري', 'bridge']) {
  const r = searchEverything(q, 12, { cubes, bridges });
  ok(r[0]?.kind === 'bridgeSegment', `search «${q}» existing bridge first`, JSON.stringify(r[0]));
  ok(r.some((x) => x.kind === 'bridge' && x.bridgeKind === 'wooden') &&
     r.some((x) => x.kind === 'bridge' && x.bridgeKind === 'stone'),
     `search «${q}» both build options`);
}
const seg = searchEverything('كوبري', 12, { cubes, bridges })[0];
ok(seg.kind === 'bridgeSegment' && seg.cubeId === 8 * 12 + 6,
  'segment press target is its land panel (demolish there)');
ok(searchEverything('كوبري', 12, { cubes }).some((x) => x.kind === 'bridge'),
  'no bridge built yet: build options still found');

// Instinct V3.439: crown/search still covered live — competing
// right utilities, cascade order installer-dependent.
ok(!topBar.includes('max-2xl:right-[max(0.5rem'),
  'no competing max-2xl right utility against lg-band offset');
ok(topBar.includes('max-lg:right-[max(0.5rem,env(safe-area-inset-right))]') &&
   topBar.includes('[@media(min-width:1024px)_and_(max-width:1535px)]:right-[64px]'),
  'disjoint bands: below-lg edge, lg..<2xl left of rail');
ok(app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'),
  'icon rail stacks above side-menu cluster (raised V3.442, crown still dead live)');

ok(app.includes('worldRef.current?.focusOnCube(cubeId);'),
  'search land/bridge press flies camera to the place');

const T = Date.UTC(2026, 11, 16, 23);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok(Number.isFinite(sim.gold) && sim.citizens.length > 0, 'one-minute simulation clean');

console.log(`v3440 escape/top-menus: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
