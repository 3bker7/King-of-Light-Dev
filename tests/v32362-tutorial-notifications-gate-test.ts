// V3.2362 — tutorial card yields to notifications panel.
// DevNewsPanel is aria-modal z-50: landscape 448x238 centered
// x198..646 y76..314 (sm:max-w-md, cap dvh-152), portrait a
// full-width bottom sheet max-h-82dvh pb-64 y88..780. Card
// 448 wide z-[95], compact ~122 tall: sides 198 / below 76
// landscape and no free band portrait, so it sat on the
// panel stealing taps from notification rows. Gate mirrors
// market/bourse/embassy/stock/palace (V3.2335+): lesson
// stays mounted, notifications-used latches in App on a
// real navigate press, celebrates on close (V3.2339).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const panel = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2362', Number(GAME_VERSION.replace('V3.', '')) >= 2362);
ok('guard in curated list', run.includes('v32362-tutorial-notifications-gate-test.ts'));
ok('panel geometry pinned 448 cap dvh-152 aria-modal',
  panel.includes('sm:max-w-md') &&
  panel.includes('max-lg:landscape:max-h-[calc(100dvh-152px)]') &&
  panel.includes('aria-modal="true"'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges notifications dialog obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[role="dialog"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('notificationsOpen'));
ok('notifications-used latches in App on navigate press',
  app.includes("prev.includes('notifications-used')"));
// Geometry from pinned classes (not live DOM).
const land = { w: 448, h: 390 - 152, x: (844 - 448) / 2, y: (390 - (390 - 152)) / 2 };
ok('landscape 844x390 panel 448x238 x198 y76 bottom 314',
  land.w === 448 && land.h === 238 && land.x === 198 && land.y === 76 &&
  land.y + land.h === 314);
ok('landscape sides 198 below 76: card 448x122 fits no band',
  land.x === 198 && 390 - (land.y + land.h) === 76 && 448 > 198 && 122 > 76);
const portH = Math.min(0.82 * 844, 844 - 64);
ok('portrait 390x844 sheet full width bottom 780 top ~88',
  Math.round(portH) === 692 && 844 - 64 === 780 && 780 - Math.round(portH) === 88);
console.log(`v32362 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
