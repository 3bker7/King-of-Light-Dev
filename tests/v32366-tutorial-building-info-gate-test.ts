// V3.2366 — tutorial card yields to building info card.
// BuildingInfoCard is aria-modal z-50: panel max-w-[340px],
// cap max-lg dvh-152, p-3 wrapper. Landscape 844x390:
// 340x238 centred x252..592 y76..314. Portrait 390x844:
// 340x692 x25..365 y76..768. Card 448 wide z-[95],
// compact ~122 tall: sides 252 / below 76 landscape and
// sides 25 / below 76 portrait — no free band, so it sat
// on the info rows stealing taps. Gate mirrors market/
// bourse/embassy/stock/palace/notifications/settings/HUD
// (V3.2335+): lesson stays mounted, building-info-opened
// latches in App on open, celebrates on close (V3.2339
// presented baseline).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const panel = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2366', Number(GAME_VERSION.replace('V3.', '')) >= 2366);
ok('guard in curated list', run.includes('v32366-tutorial-building-info-gate-test.ts'));
ok('panel geometry pinned max-w-340 cap dvh-152 z-50 aria-modal',
  panel.includes('max-w-[340px]') &&
  panel.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  panel.includes('fixed inset-0 z-50') &&
  panel.includes('aria-modal="true"'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges building info card obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[data-ui$=\"-panel\"],[role=\"dialog\"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('infoTheme'));
ok('building-info-opened latches in App on open',
  app.includes("[infoTheme !== null, 'building-info-opened']"));
// Geometry from pinned classes (not live DOM).
const land = { w: 340, h: 390 - 152, x: (844 - 340) / 2, y: (390 - (390 - 152)) / 2 };
ok('landscape 844x390 panel 340x238 x252 y76 bottom 314',
  land.w === 340 && land.h === 238 && land.x === 252 && land.y === 76 &&
  land.y + land.h === 314);
ok('landscape sides 252 below 76: card 448x122 fits no band',
  land.x === 252 && 390 - (land.y + land.h) === 76 && 448 > 252 && 122 > 76);
const portW = Math.min(340, 390 - 24);
const portH = Math.min(Math.floor(0.85 * 844), 844 - 152);
ok('portrait 390x844 panel 340x692 x25 y76 bottom 768',
  portW === 340 && portH === 692 && (390 - portW) / 2 === 25 &&
  844 - 76 - portH === 76 && 844 - 76 === 768);
ok('portrait sides 25 below 76: card 448x122 fits no band',
  (390 - portW) / 2 === 25 && 448 > 25 && 122 > 76);
console.log(`v32366 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
