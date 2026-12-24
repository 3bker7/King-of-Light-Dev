// V3.2585 — camera buttons covered (Instinct live measure
// «أزرار كاميرا مغطاة»). V3.1259 hid the camera cluster
// under long panels, but its list omitted two covering
// layers: the mobile build sheet (fixed bottom-[64px]
// inset-x-0 z-30, max-h-[45dvh]) / desktop build panel
// (right-[64px] w-[280px] z-30) and the Inspector card
// (fixed bottom-[70px] inset-x-2 z-30, max-h-[62dvh]).
// The cluster sits absolute bottom-3 right-3 z-20 inside
// main (above the 64px bottom nav), so both layers paint
// over it: portrait 390x844 camera y724..768 vs sheet
// bottom edge 780 / inspector bottom edge 774; landscape
// 844x390 camera y270..314 vs sheet bottom 326 /
// inspector bottom 320. Fix: those open states join
// cameraControlsHidden, same law as V3.1259.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2585', num(GAME_VERSION) >= 2585,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32585-camera-controls-build-inspector-cover-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const hidden = /cameraControlsHidden=\{([\s\S]*?)\n\s*\}/.exec(app)?.[1] ?? '';
ok('hidden expr found', hidden.length > 0);
ok('build category hides camera',
  hidden.includes('openBuildCategory'));
ok('inspector cube hides camera',
  hidden.includes('selectedCubeId'));
ok('inspector citizen hides camera',
  hidden.includes('citizenInfo'));
ok('inspector kingdom hides camera',
  hidden.includes('kingdomCardOpen'));
ok('V3.1259 panels still hide camera',
  hidden.includes('objectivesOpen') &&
  hidden.includes('advisorOverlayOpen') &&
  hidden.includes('settingsModalOpen'));

const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('mobile build sheet fixed z-30 above nav',
  dock.includes('fixed inset-x-0 bottom-[64px] z-30'));
ok('desktop build panel z-30 right side',
  dock.includes('right-[64px] w-[280px] z-30'));
const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector fixed z-30 bottom card',
  insp.includes('fixed bottom-[70px] inset-x-2') &&
  insp.includes('z-30'));
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
ok('camera cluster z-20 bottom-right 44px targets',
  canvas.includes('data-ui="camera-controls"') &&
  canvas.includes('absolute bottom-3 right-3 z-20') &&
  canvas.includes('w-11 h-11'));

// Geometry model, both orientations: cluster height 44,
// bottom-3 inside main whose bottom sits above 64px nav.
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const mainBottom = h - 64;
  const camTop = mainBottom - 12 - 44;
  const camBottom = mainBottom - 12;
  const sheetBottom = h - 64;
  const sheetTop = sheetBottom - Math.floor(h * 0.45);
  ok(`${w}x${h} build sheet covers camera band`,
    sheetTop < camBottom && sheetBottom >= camBottom,
    `sheet ${sheetTop}..${sheetBottom} cam ${camTop}..${camBottom}`);
  const inspBottom = h - 70;
  ok(`${w}x${h} inspector covers camera band`,
    inspBottom > camTop && inspBottom >= camBottom - 6,
    `inspBottom ${inspBottom} cam ${camTop}..${camBottom}`);
}

let sim: any = createFreshGameState(2585);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
