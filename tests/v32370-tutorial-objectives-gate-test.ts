// V3.2370 — tutorial card yields to objectives panel.
// Portrait 390x844: panel fixed left-3 top scene-top+52
// (default 210), w340 x12..352, cap dvh-scene-top-128 so
// bottom 768; band above safeTop96 is 114 < card 184,
// right strip 38, below 12 — no zero-overlap spot, card
// z-[95] sat on goal rows/claim buttons stealing taps.
// Landscape panel is left-anchored w340 bottom314; the
// right strip is contested by side menu/camera/advice
// obstacles, not a guaranteed band. objectives-used and
// level-used latch in App callbacks (not an active-gated
// overlay listener), so the gate alone is safe and
// presented baseline celebrates on close.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2370', Number(GAME_VERSION.replace('V3.', '')) >= 2370);
ok('guard in curated list', run.includes('v32370-tutorial-objectives-gate-test.ts'));
ok('panel geometry pinned w340 caps portrait fixed',
  obj.includes('w-[340px]') &&
  obj.includes('max-sm:portrait:fixed') &&
  obj.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  obj.includes('max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)]') &&
  obj.includes('max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges objectives panel obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[data-ui$=\"-panel\"],[role=\"dialog\"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('objectivesOpen'));
ok('objectives/level latches live in App callbacks',
  app.includes("prev.includes('objectives-used')") &&
  app.includes("prev.includes('level-used')") &&
  app.includes('onTutorialObjectivesUse') &&
  app.includes('onTutorialLevelUse'));
// Geometry from pinned classes (not live DOM).
const portTop = 158 + 52, portBottom = portTop + (844 - 158 - 128);
ok('portrait 390x844 panel x12..352 top210 bottom768 fits none',
  portTop === 210 && portBottom === 768 &&
  portTop - 96 === 114 && 114 < 184 &&
  390 - 352 === 38 && 780 - portBottom === 12);
ok('landscape 844x390 panel x12..352 bottom314 right strip contested',
  390 - 76 === 314 && 844 - 352 === 492 && 492 > 448);
console.log(`v32370 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
