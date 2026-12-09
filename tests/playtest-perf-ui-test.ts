/**
 * Playtest perf + UI law (2026-12-09): FPS collapsed under open
 * windows and after building, placement mode stayed armed after a
 * successful build, and basic panels could clip on short screens.
 *
 * Pinned here so none of it can silently return:
 *  1. No backdrop blur (or CSS blur filter) anywhere over the live
 *     WebGL scene — solid/translucent backdrops only.
 *  2. Heavy full-screen windows throttle world drawing to a
 *     heartbeat (renderThrottle) via App -> WorldCanvas -> engine.
 *  3. Placement mode exits only on an ACTUAL successful build,
 *     read from the reducer's real cube (placementOutcome) — a
 *     refused tap keeps the king armed.
 *  4. Every fixed full-screen overlay bounds its panel height (or
 *     scrolls), and the known banner/modal surfaces cannot clip.
 *
 * Run: bun tests/playtest-perf-ui-test.ts
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  shouldRenderFrame,
  SUSPENDED_RENDER_INTERVAL_MS,
} from '../src/world3d/renderThrottle';
import {
  placementSucceeded,
  snapshotPlacement,
} from '../src/game/placementOutcome';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { isPurchasableNeutralCube } from '../src/game/production';
import type { Cube } from '../src/game/types';

const ROOT = join(fileURLToPath(new URL('..', import.meta.url)));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    passed++;
    console.log(`PASS  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function walk(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((entry) => {
    const rel = join(dir, entry);
    return statSync(join(ROOT, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

// ── 1. No blur over WebGL ──────────────────────────────────────────
{
  const offenders: string[] = [];
  for (const file of walk('src')) {
    if (!/\.(tsx?|css)$/.test(file)) continue;
    const src = read(file);
    if (/backdrop-blur|backdropFilter|backdrop-filter\s*:/.test(src)) {
      offenders.push(`${file}: backdrop blur`);
    }
    if (/filter:\s*blur\(/.test(src)) offenders.push(`${file}: filter blur`);
  }
  check('no backdrop/CSS blur anywhere in src', offenders.length === 0, offenders.join('; '));
}

// ── 2. Heavy-window render throttle ────────────────────────────────
{
  check('unsuspended world renders every frame', shouldRenderFrame(false, 16, 0));
  check(
    'covered world skips frames inside the heartbeat',
    !shouldRenderFrame(true, SUSPENDED_RENDER_INTERVAL_MS - 1, 0)
  );
  check(
    'covered world still draws on the heartbeat (frame stays fresh)',
    shouldRenderFrame(true, SUSPENDED_RENDER_INTERVAL_MS, 0)
  );
  check(
    'heartbeat is a real throttle, not a token delay',
    SUSPENDED_RENDER_INTERVAL_MS >= 200 && SUSPENDED_RENDER_INTERVAL_MS <= 500
  );

  const app = read('src/App.tsx');
  const canvas = read('src/components/WorldCanvas.tsx');
  const engine = read('src/world3d/WorldEngine.ts');
  for (const flag of [
    'bankOverlayOpen',
    'advisorOverlayOpen',
    'marketOverlayOpen',
    'worldMapOpen',
    'settingsModalOpen',
    'stockOpen',
    'adminConsoleOpen',
    '!entered',
  ]) {
    check(`heavyOverlayOpen includes ${flag}`, app.includes(flag) &&
      app.slice(app.indexOf('const heavyOverlayOpen')).includes(flag));
  }
  check('App passes renderSuspended to WorldCanvas', app.includes('renderSuspended={heavyOverlayOpen}'));
  check('WorldCanvas forwards cover state to the engine', canvas.includes('setRenderSuspended(renderSuspended)'));
  check('engine gates tick on shouldRenderFrame', engine.includes('shouldRenderFrame(this.renderSuspended'));
  check('engine resume resets the frame clock', engine.includes('if (!suspended) this.lastFrameTime = performance.now()'));
}

// ── 3. Placement exits only on actual success ──────────────────────
{
  const s = createFreshGameState(42);
  const neutral = s.cubes.find((c) => isPurchasableNeutralCube(s.cubes, c))!;
  const snap = snapshotPlacement(neutral, 'farm');

  const refused = gameReducer(s, {
    type: 'PLACE_THEME',
    cubeId: neutral.id,
    themeId: 'farm',
  });
  check(
    'refused placement (unowned plot) is NOT a success — king stays armed',
    !placementSucceeded(snap, refused.cubes[neutral.id])
  );

  const built = gameReducer(s, {
    type: 'PLACE_THEME_WITH_LAND',
    cubeId: neutral.id,
    themeId: 'farm',
  });
  check(
    'land+build success IS detected from the real cube — placement exits',
    placementSucceeded(snap, built.cubes[neutral.id])
  );

  // A pre-existing building of the same theme must not fake success.
  const existing: Cube = { ...neutral, themeId: 'farm', builtAt: 123 };
  const snapExisting = snapshotPlacement(existing, 'farm');
  check(
    'unchanged pre-existing building does not fake success',
    !placementSucceeded(snapExisting, existing)
  );
  check(
    'second-slot build is detected',
    placementSucceeded(snap, { ...neutral, secondThemeId: 'farm', secondBuiltAt: 999 })
  );
  check('missing cube is never success', !placementSucceeded(snap, null));

  const app = read('src/App.tsx');
  const landHandler = app.slice(
    app.indexOf('const handleConfirmLandBuild'),
    app.indexOf('const handleCancelLandBuild')
  );
  check(
    'land+build handler snapshots before dispatch and never exits unconditionally',
    landHandler.indexOf('snapshotPlacement') >= 0 &&
      landHandler.indexOf('snapshotPlacement') < landHandler.indexOf('dispatch(') &&
      !landHandler.includes('setActiveBuildTheme(null)')
  );
  const cubeHandler = app.slice(
    app.indexOf('const handleCubeClick'),
    app.indexOf('const handleCitizenClick')
  );
  const placeIdx = cubeHandler.indexOf("type: 'PLACE_THEME'");
  check(
    'plain placement snapshots before dispatch',
    cubeHandler.indexOf('snapshotPlacement') >= 0 &&
      cubeHandler.indexOf('snapshotPlacement') < placeIdx
  );
  check(
    'success effect is the exit path (placementSucceeded -> disarm)',
    app.includes('placementSucceeded(snapshot, state.cubes[snapshot.cubeId])') &&
      app.includes('pendingPlacementRef.current = null;\n      setActiveBuildTheme(null);')
  );
}

// ── 4. Basic UI clipping ───────────────────────────────────────────
{
  // Every fixed full-screen overlay bounds its panel (max-h) or
  // scrolls its root; EntryScreen is the one intentional full-scene
  // surface. A new overlay that forgets both fails here.
  const unbounded: string[] = [];
  for (const file of walk('src/components')) {
    if (!file.endsWith('.tsx') || file.endsWith('EntryScreen.tsx')) continue;
    const src = read(file);
    if (!src.includes('fixed inset-0')) continue;
    if (!src.includes('max-h-') && !src.includes('overflow-y-auto')) {
      unbounded.push(file);
    }
  }
  check('every fixed overlay bounds or scrolls its panel', unbounded.length === 0, unbounded.join('; '));

  const modals = read('src/components/Modals.tsx');
  check(
    'level celebration modals cap height and scroll on short screens',
    (modals.match(/max-h-\[92dvh\] overflow-y-auto/g) ?? []).length >= 2
  );
  check(
    'PRO panel caps height and scrolls',
    read('src/components/TopBar.tsx').includes('max-w-xs max-h-[92dvh] overflow-y-auto')
  );
  const app = read('src/App.tsx');
  check(
    'fixed admin banners cannot overflow the viewport width',
    app.includes('max-w-[calc(100vw-1rem)] text-center') &&
      app.includes("maxWidth: 'calc(100vw - 1rem)'")
  );
  check(
    'active-build banner cannot overflow the canvas width',
    read('src/components/WorldCanvas.tsx').includes('pointer-events-auto max-w-full')
  );
}

console.log(`\nplaytest-perf-ui: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
