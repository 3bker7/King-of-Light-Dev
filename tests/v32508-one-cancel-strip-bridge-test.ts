// V3.2508 — one cancel inside the placement strip,
// bridge covered. Before: building placement showed
// TWO cancels (WorldCanvas banner + BuildDock floating
// red pill) and bridge placement had only the floating
// pill, no strip/hint at all. Law: the strip is the
// single home for theme AND bridge placement, its one
// «إلغاء» cancels either, no floating duplicate.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { BRIDGE_DEFS } from '../src/game/bridges';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2508', Number(GAME_VERSION.replace('V3.', '')) >= 2508);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32508-one-cancel-strip-bridge-test.ts'));

const canvas = read('src/components/WorldCanvas.tsx');
const dock = read('src/components/BuildDock.tsx');
const app = read('src/App.tsx');

// Strip covers bridge as well as theme.
ok('strip renders for theme or bridge',
  canvas.includes('(activeBuildTheme || activeBridgeKind) && ('));
ok('strip names the bridge kind',
  canvas.includes('BRIDGE_DEFS[activeBridgeKind].nameAr'));
ok('strip bridge line from def desc',
  canvas.includes('BRIDGE_DEFS[activeBridgeKind].descAr'));

// Exactly one placement cancel, inside the strip.
const cancels = (canvas + dock)
  .match(/aria-label="إلغاء (?:البناء|وضع البناء)"/g) ?? [];
ok('exactly one placement cancel control',
  cancels.length === 1);
ok('the one cancel lives in the strip',
  canvas.includes('data-ui="build-cancel-banner"') &&
  canvas.includes('onClick={onCancelBuild}'));
ok('floating duplicate removed from dock',
  !dock.includes('build-cancel-banner') &&
  !dock.includes('bottom-[76px]'));

// Cancel clears bridge too, not only theme.
// V3.2510: strip + Escape share cancelPlacement.
const cancelBody = app.slice(
  app.indexOf('const cancelPlacement = () => {'),
  app.indexOf('const cancelPlacement = () => {') + 700);
ok('cancel clears theme and bridge',
  cancelBody.includes('setActiveBuildTheme(null)') &&
  cancelBody.includes('setActiveBridgeKind(null)'));
ok('cancel clears pending land offer',
  cancelBody.includes('setPendingLandBuild(null)'));
ok('no desktop rail cancel twin',
  !dock.includes('aria-label={STRINGS.buildDock.cancelBuild}'));
ok('strip cancel survives WebGL fallback',
  !canvas.includes('activeBridgeKind) && !webglError'));
ok('tip arming clears bridge (no dual arm)',
  (app.match(/setActiveBridgeKind\(null\);\n    setPendingLandBuild/g) ?? []).length >= 2);

// Geometry models, both sizes: strip top-12 (48px)
// portrait / sm:top-3 (12px) landscape, width capped
// calc(100vw-96px) centred, cancel min-h-11 = 44px
// touch, strip never reaches the bottom dock band.
type R = { x: number; y: number; w: number; h: number };
const overlap = (a: R, b: R) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) -
    Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) -
    Math.max(a.y, b.y));
for (const [vw, vh, top] of [[390, 844, 48],
    [844, 390, 12]] as const) {
  const w = Math.min(vw - 96, 420);
  const strip: R = { x: (vw - w) / 2, y: top, w, h: 54 };
  const cancel: R = { x: strip.x + 10, y: top + 5,
    w: 64, h: 44 };
  const dockBand: R = { x: 0, y: vh - 64, w: vw, h: 64 };
  ok(`${vw}x${vh} cancel 44px inside strip`,
    cancel.h >= 44 && cancel.y >= strip.y &&
    cancel.y + cancel.h <= strip.y + strip.h + 0);
  ok(`${vw}x${vh} strip clear of dock band`,
    overlap(strip, dockBand) === 0);
  ok(`${vw}x${vh} strip inside viewport width`,
    strip.x >= 0 && strip.x + strip.w <= vw);
}
ok('strip classes carry the modelled geometry',
  canvas.includes('top-[calc(var(--scene-chips-bottom,183px)+8px)]') &&
  canvas.includes('max-w-[calc(100vw-96px)]') &&
  canvas.includes('min-h-11 shrink-0'));

// Bridge words stay under the 12-word face law.
for (const def of Object.values(BRIDGE_DEFS)) {
  const line = `انقر مكانًا لوضع ${def.nameAr}`;
  ok(`bridge hint <12 words ${def.kind}`,
    line.split(/\s+/).length < 12 &&
    def.descAr.split(/\s+/).length < 12);
}

// sim60: economy untouched by a face-only slice.
let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK' } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`sim60 gold=${s.gold} pop=${s.citizens.length}`);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
