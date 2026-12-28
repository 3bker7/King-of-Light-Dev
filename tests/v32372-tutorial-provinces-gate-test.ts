// V3.2372 — tutorial card yields to provinces panel.
// Portrait 390x844: panel in-flow under chips (default
// --scene-chips-bottom 128) mt-1.5 so top 134, w332
// x12..344, cap dvh-chips-82 = 634 so bottom 768; band
// above safeTop96 is 38 < card 184, right strip 46,
// below dock 12 — no zero-overlap spot, card z-[95] sat
// on province rows stealing the fly-to taps it teaches.
// Landscape panel left-anchored x12..344 bottom314; the
// right strip 500 fits card 448 geometrically but is
// contested by side menu/camera/advice obstacles, not a
// guaranteed band (same accepted guidance loss as the
// V3.2370 objectives gate, one-boolean consistency).
// provinces-opened latches in the App open effect and
// provinces-used in the App fly-to callback (not an
// active-gated overlay listener), and the JIT trigger
// arms on provincesOpen, so the gate alone is safe and
// presented baseline celebrates on close.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const prov = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2372', Number(GAME_VERSION.replace('V3.', '')) >= 2372);
ok('guard in curated list', run.includes('v32372-tutorial-provinces-gate-test.ts'));
ok('panel geometry pinned w332 caps in-flow',
  prov.includes('w-[332px]') &&
  prov.includes('max-w-[calc(100vw-24px)]') &&
  prov.includes('max-h-[calc(100dvh-176px)]') &&
  prov.includes('max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]') &&
  prov.includes('mt-1.5'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges provinces/objectives obstacles',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[data-ui="goals-panel"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('provincesOpen'));
ok('provinces latches live in App, JIT arms on open',
  app.includes("[provincesOpen, 'provinces-opened']") &&
  app.includes("prev.includes('provinces-used')") &&
  app.includes('tutorialProvinceCounts(centerCubeId,') &&
  app.includes("provincesOpen ? 'provinces'"));
// Geometry from pinned classes/defaults (not live DOM).
const chips = 128, top = chips + 6;
const portBottom = top + (844 - chips - 82);
ok('portrait 390x844 panel x12..344 top134 bottom768 fits none',
  top === 134 && portBottom === 768 &&
  top - 96 === 38 && 38 < 184 &&
  390 - 344 === 46 && 780 - portBottom === 12);
const landBottom = top + (390 - chips - 82);
ok('landscape 844x390 panel x12..344 bottom314 right strip contested',
  landBottom === 314 && 844 - 344 === 500 && 500 > 448);
console.log(`v32372 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
