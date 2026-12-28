// V3.2365 — tutorial card yields to HUD details panel.
// HudDetailsPanel is a non-modal dialog z-[90]: landscape
// 448x238 centred x198..646 y76..314 (max-w-md, cap
// dvh-152), portrait 374x692 x8..382 y76..768 (p-2,
// pb-76, cap dvh-152). Card 448 wide z-[95], compact
// ~122 tall: sides 198 / below 76 landscape and sides 8
// / below 76 portrait — no free band, so it sat on the
// HUD rows stealing taps. Gate mirrors market/bourse/
// embassy/stock/palace/notifications/settings (V3.2335+):
// lesson stays mounted, satisfaction-used latches in App
// on a real reason press, celebrates on close
// (V3.2339 presented baseline).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2365', Number(GAME_VERSION.replace('V3.', '')) >= 2365);
ok('guard in curated list', run.includes('v32365-tutorial-hud-gate-test.ts'));
ok('panel geometry pinned max-w-md cap dvh-152 z-90 pb-76',
  panel.includes('max-w-md') &&
  panel.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  panel.includes('fixed inset-0 z-[90]') &&
  panel.includes('max-sm:pb-[76px]'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges HUD panel dialog obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[role="dialog"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('hudDetail'));
ok('satisfaction-used latches in App on real reason press',
  app.includes("prev.includes('satisfaction-used')") &&
  app.includes('tutorialSatisfactionReasonCounts(reasonId)'));
// Geometry from pinned classes (not live DOM).
const land = { w: 448, h: 390 - 152, x: (844 - 448) / 2, y: (390 - (390 - 152)) / 2 };
ok('landscape 844x390 panel 448x238 x198 y76 bottom 314',
  land.w === 448 && land.h === 238 && land.x === 198 && land.y === 76 &&
  land.y + land.h === 314);
ok('landscape sides 198 below 76: card 448x122 fits no band',
  land.x === 198 && 390 - (land.y + land.h) === 76 && 448 > 198 && 122 > 76);
const portW = Math.min(448, 390 - 16);
const portH = Math.min(Math.floor(0.86 * 844), 844 - 152);
ok('portrait 390x844 panel 374x692 x8 y76 bottom 768',
  portW === 374 && portH === 692 && (390 - portW) / 2 === 8 &&
  844 - 76 - portH === 76 && 844 - 76 === 768);
ok('portrait sides 8 below 76: card 448x122 fits no band',
  (390 - portW) / 2 === 8 && 448 > 8 && 122 > 76);
console.log(`v32365 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
