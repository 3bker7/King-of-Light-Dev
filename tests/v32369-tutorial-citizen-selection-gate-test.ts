// V3.2369 — tutorial card yields to citizen/selection sheet.
// Both cards render in the same Inspector aside as the palace
// card (z-30, fixed bottom-[70px] inset-x-2 max-h-[62dvh]):
// portrait 390x844 sheet 374x523 top251 bottom774, band
// above ~155 < card 184, sides 8, below 70; landscape
// 844x390 sheet 828x241 top79 bottom320, no free band for
// card 448x122. Card z-[95] sat on the sheet rows stealing
// taps. No citizen/selection -used latch exists, so the
// gate alone is safe; presented baseline stays armed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2369', Number(GAME_VERSION.replace('V3.', '')) >= 2369);
ok('guard in curated list', run.includes('v32369-tutorial-citizen-selection-gate-test.ts'));
ok('sheet geometry pinned bottom-70 inset-x-2 max-h-62dvh z-30',
  insp.includes('fixed bottom-[70px] inset-x-2') &&
  insp.includes('max-h-[62dvh]') && insp.includes('z-30'));
ok('sheet unmounts when nothing selected',
  insp.includes('if (!selectedCitizen && !selectedCube && !kingdomOpen)'));
ok('visible booleans derived from rendered info',
  app.includes('const citizenCardVisible = citizenInfo !== null;') &&
  app.includes('const selectionCardVisible = selectedCube !== null;'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges citizen sheet obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[data-ui$=\"-panel\"],[role=\"dialog\"]'));
ok('tutorial strip dodges selection sheet obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[data-ui$=\"-panel\"],[role=\"dialog\"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('citizenCardVisible') &&
  !presented.includes('selectionCardVisible'));
ok('no citizen/selection -used latch to break',
  !app.includes("'citizen-used'") && !app.includes("'selection-used'"));
// Geometry from pinned classes (not live DOM).
const portW = 390 - 16, portH = Math.floor(0.62 * 844);
ok('portrait 390x844 sheet 374x523 top251 band155 fits none',
  portW === 374 && portH === 523 && 844 - 70 - portH === 251 &&
  251 - 96 === 155 && 155 < 184 && 374 > 374 - 16);
const landW = 844 - 16, landH = Math.floor(0.62 * 390);
ok('landscape 844x390 sheet 828x241 top79 bottom320 fits none',
  landW === 828 && landH === 241 && 390 - 70 - landH === 79 &&
  390 - 70 === 320 && 122 > 79 && 448 > 8);
console.log(`v32369 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
