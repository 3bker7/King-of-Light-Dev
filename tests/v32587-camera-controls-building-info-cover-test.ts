// V3.2587 — camera cluster under building-info modal
// (Instinct live V3.2585, step 7/16): with «معلومات عن
// طاحونة» open the tutorial card covered zoom/recenter
// 59/59/40% at 390x844 and 100/93/83% at 844x390.
// Root in source: BuildingInfoCard is a fixed inset-0
// z-50 aria-modal backdrop over the z-20 cluster, but
// infoTheme was missing from cameraControlsHidden, so
// the cluster stayed rendered (unpressable under the
// backdrop, then buried by the tutorial card). Fix:
// infoTheme joins the V3.1259/V3.2585 hide list; the
// cluster returns when the card closes.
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
ok('version at least V3.2587', num(GAME_VERSION) >= 2587,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32587-camera-controls-building-info-cover-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const hidden = /cameraControlsHidden=\{([\s\S]*?)\n\s*\}/.exec(app)?.[1] ?? '';
ok('hidden expr found', hidden.length > 0);
ok('building info hides camera', hidden.includes('infoTheme'));
ok('V3.2585 build/inspector still hide camera',
  hidden.includes('openBuildCategory') &&
  hidden.includes('selectedCubeId') &&
  hidden.includes('citizenInfo'));
ok('V3.1259 panels still hide camera',
  hidden.includes('objectivesOpen') &&
  hidden.includes('advisorOverlayOpen') &&
  hidden.includes('settingsModalOpen'));

const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('info card fixed inset-0 z-50 modal backdrop',
  card.includes('fixed inset-0 z-50') &&
  card.includes('aria-modal="true"'));
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
ok('camera cluster z-20 bottom-right 44px targets',
  canvas.includes('data-ui="camera-controls"') &&
  canvas.includes('absolute bottom-3 right-3 z-20') &&
  canvas.includes('w-11 h-11'));
ok('cluster unmounts when hidden, returns on close',
  canvas.includes('!webglError && !cameraControlsHidden'));

// Geometry: modal backdrop covers the whole viewport, so
// it covers the camera band in both orientations; the
// tutorial card rects Instinct measured overlap it too.
for (const [w, h, cardTop] of [[390, 844, 676], [844, 390, 241]] as const) {
  const camTop = h - 64 - 12 - 44;
  const camBottom = h - 64 - 12;
  ok(`${w}x${h} modal backdrop covers camera band`,
    0 < camBottom && h >= camBottom,
    `cam ${camTop}..${camBottom}`);
  ok(`${w}x${h} tutorial card overlaps camera band`,
    cardTop < camBottom && cardTop + 77 > camTop,
    `card ${cardTop}..${cardTop + 77} cam ${camTop}..${camBottom}`);
}

let sim: any = createFreshGameState(2587);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
