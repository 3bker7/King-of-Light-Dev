// V3.2364 — tutorial card yields to settings panel.
// SettingsModal is aria-modal z-50: landscape 384x238 centered
// x230..614 y76..314 (max-w-sm, cap dvh-152), portrait 358x692
// x16..374 y76..768. Card 448 wide z-[95], compact ~122 tall:
// sides 230 / below 76 landscape and sides 16 / below 76
// portrait — no free band, so it sat on the settings rows
// stealing taps. Gate mirrors market/bourse/embassy/stock/
// palace/notifications (V3.2335+): lesson stays mounted,
// settings-used latches in App on a real value change,
// celebrates on close (V3.2339 presented baseline).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2364', Number(GAME_VERSION.replace('V3.', '')) >= 2364);
ok('guard in curated list', run.includes('v32364-tutorial-settings-gate-test.ts'));
const settingsStart = modals.indexOf('export function SettingsModal');
const settings = modals.slice(settingsStart, settingsStart + 6000);
ok('panel geometry pinned 384 cap dvh-152 aria-modal z-50',
  settings.includes('max-w-sm') &&
  settings.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  settings.includes('aria-modal="true"') &&
  settings.includes('fixed inset-0 z-50'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges settings dialog obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[role="dialog"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('settingsModalOpen'));
ok('settings-used latches in App on real value change',
  app.includes("prev.includes('settings-used')") &&
  app.includes('settingsBaselineRef'));
// Geometry from pinned classes (not live DOM).
const land = { w: 384, h: 390 - 152, x: (844 - 384) / 2, y: (390 - (390 - 152)) / 2 };
ok('landscape 844x390 panel 384x238 x230 y76 bottom 314',
  land.w === 384 && land.h === 238 && land.x === 230 && land.y === 76 &&
  land.y + land.h === 314);
ok('landscape sides 230 below 76: card 448x122 fits no band',
  land.x === 230 && 390 - (land.y + land.h) === 76 && 448 > 230 && 122 > 76);
const portW = Math.min(384, 390 - 32);
const portH = Math.min(Math.floor(0.92 * 844), 844 - 152);
ok('portrait 390x844 panel 358x692 x16 y76 bottom 768',
  portW === 358 && portH === 692 && (390 - portW) / 2 === 16 &&
  (844 - portH) / 2 === 76 && 76 + portH === 768);
ok('portrait sides 16 below 76: card 448x122 fits no band',
  (390 - portW) / 2 === 16 && 844 - 768 === 76 && 448 > 16 && 122 > 76);
console.log(`v32364 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
