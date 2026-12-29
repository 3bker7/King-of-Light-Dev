// V3.2514 — Instinct live V3.2512: chips overlap 0 but
// the cancel button sat under the advisor/menu strip
// with only ~15px pressable, and the «ارجع» pill
// returned the sheet without cancelling, orphaning the
// armed banner under it.
// Roots: banner anchored chipsBottom+8 (V3.2511) while
// the advisor/menu row starts at scene-top =
// max(158, chipsBottom+6) with 41px touch height at
// z-40 over banner z-20 — 39px of banner buried.
// sideReturnVisible never knew the armed state.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { sideReturnVisible } from '../src/game/lastPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const app = read('src/App.tsx');
const canvas = read('src/components/WorldCanvas.tsx');

ok('version at least V3.2514',
  Number(GAME_VERSION.replace('V3.', '')) >= 2514, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes(
    'v32514-cancel-banner-anchor-return-armed-test.ts'));

// Geometry 390x844 portrait: chipsBottom 183 (fallback
// in class), scene-top = max(158, 189) = 189, strip
// touch ends 189+41 = 230. Banner top must clear it.
const chipsBottom = 183;
const sceneTop = Math.max(158, chipsBottom + 6);
const stripTouchBottom = sceneTop + 41;
ok('old anchor buried 39px under strip',
  stripTouchBottom - (chipsBottom + 8) === 39);
ok('portrait anchor clears strip touch zone',
  sceneTop + 52 >= stripTouchBottom + 8);
ok('banner portrait anchor below strip row',
  canvas.includes(
    'max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]'));
ok('banner keeps chips anchor other sizes',
  canvas.includes(
    'top-[calc(var(--scene-chips-bottom,183px)+8px)]'));
ok('cancel button keeps 44px touch',
  canvas.includes('data-ui="build-cancel-banner"') &&
  canvas.includes('min-h-11 shrink-0'));

// Return pill yields while a tool is armed; cancel
// itself returns the sheet (V3.2510), so no orphan.
const closed = {
  objectivesOpen: false, provincesOpen: false,
  openBuildCategory: null,
};
const panel = { kind: 'build' as const, category: 'food' as const };
ok('pill visible unarmed',
  sideReturnVisible(panel as never, closed));
ok('pill hidden while armed',
  !sideReturnVisible(panel as never,
    { ...closed, armedOpen: true }));
ok('app passes armed state to pill',
  app.includes(
    'armedOpen: Boolean(activeBuildTheme || activeBridgeKind)'));

// sim60 sanity: economy untouched.
let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
