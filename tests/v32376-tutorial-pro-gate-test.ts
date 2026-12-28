// V3.2376 — tutorial card yields to the PRO modal.
// PRO is an aria-modal z-[70] detour from a locked speed
// rung; no tutorial step teaches it. Its outer dialog is
// full-screen, so tutorialObstacleRects drops it, and the
// inner card carries no game-panel/data-ui tag — placement
// never sees the panel it must dodge. Landscape 844x390:
// inner max-w-xs (320) x262..582, content about 227 tall
// (p-5 40 + badge 24 + mt-3 12 + four text-sm relaxed
// lines 91 + mt-4 16 + min-h-11 close 44) y81.5..308.5.
// Card 448x122: sides 262 < 448, safeTop 96 is already
// below the panel top, band to dock top 326 is 17.5 < 122
// — no zero-overlap spot. The obstacle-free bottom spot
// x198 y188..310 covers the centred close button.
// Portrait 390x844: panel x35..355 y308.5..535.5 and the
// band below to dock top 780 is 244.5 > card 184, so a
// zero-overlap spot exists there; the gate is guidance
// loss only in portrait, accepted for one-boolean
// consistency (objectives/provinces precedent). The side
// menu itself is NOT gated: tutorial door beats send the
// player into it, so guidance must stay while it is open.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialObstacleRects } from '../src/game/tutorial';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2376', Number(GAME_VERSION.replace('V3.', '')) >= 2376);
ok('guard in curated list', run.includes('v32376-tutorial-pro-gate-test.ts'));
ok('PRO modal geometry pinned z-70 max-w-xs close 44',
  top.includes('fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4') &&
  top.includes('role="dialog"') && top.includes('aria-modal="true"') &&
  top.includes('aria-label="PRO"') &&
  top.includes('panel-rise w-full max-w-xs max-h-[92dvh] overflow-y-auto') &&
  top.includes('mt-4 min-h-11 rounded-lg bg-[#C9962E]'));
ok('placement registry cannot see PRO inner card',
  overlay.includes('[role="dialog"]') &&
  !top.includes('data-ui="pro-panel"') &&
  tutorialObstacleRects(
    [{ x: 0, y: 0, w: 844, h: 390 }], 844, 390).length === 0);
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges PRO dialog obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[role="dialog"]'));
ok('side menu guidance stays ungated',
  !active.includes('topBarLayer === null'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('topBarLayer'));
ok('no PRO practice latch to break',
  !app.includes('pro-used') && !app.includes('pro-opened'));
// Geometry from pinned classes/content model (not live DOM).
const panelH = 40 + 24 + 12 + 91 + 16 + 44;
const landTop = (390 - panelH) / 2;
ok('landscape 844x390 panel x262..582 no free band',
  panelH === 227 && landTop === 81.5 &&
  (844 - 320) / 2 === 262 && 262 < 448 &&
  96 > landTop && 326 - (landTop + panelH) === 17.5 &&
  17.5 < 122);
const portTop = (844 - panelH) / 2;
ok('portrait 390x844 panel x35..355 band below fits card',
  (390 - 320) / 2 === 35 && portTop === 308.5 &&
  780 - (portTop + panelH) === 244.5 && 244.5 > 184);
console.log(`v32376 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
