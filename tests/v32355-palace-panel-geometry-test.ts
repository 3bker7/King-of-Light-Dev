import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2355', Number(GAME_VERSION.replace('V3.', '')) >= 2355);
ok('guard in curated list', run.includes('v32355-palace-panel-geometry-test.ts'));
// Palace panel was the last centered aria-modal without the
// dvh-152 cap: 82dvh landscape = 319.8px centered y35..355,
// burying its bottom 29px under the dock (y326) and its top
// under the header stack. Cap matches every sibling panel.
ok('palace panel capped dvh-152 below lg',
  palace.includes('max-w-[520px] max-h-[82dvh] max-lg:max-h-[calc(100dvh-152px)]'));
// Tutorial card z-[95] was not gated by the offices: panel
// 520 wide leaves sides 162 / below 76 landscape, card 448
// fits no free band, so it sat on the offices stealing taps.
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('tutorial strip dodges palace panel obstacle',
  overlay.includes('palacePanelRects'));
// Presented stays ungated: palace-used latches on real office
// entry behind the gate and celebrates on close (V3.2339).
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('openOfficeTab'));
// Geometry from pinned classes (not live DOM): wrapper p-3,
// dock 64 tall at vh-64, panel centered.
const geom = (vw: number, vh: number) => {
  const w = Math.min(520, vw - 24);
  const h = Math.min(0.82 * vh, vh - 152);
  const y = (vh - h) / 2;
  return { w, h, x: (vw - w) / 2, y, bottom: y + h, dockY: vh - 64 };
};
const p = geom(390, 844);
ok('portrait 390x844 panel 366x692 bottom 768 gap 12',
  p.w === 366 && p.h === 692 && p.bottom === 768 && p.dockY - p.bottom === 12);
const l = geom(844, 390);
ok('landscape 844x390 panel 520x238 bottom 314 gap 12',
  l.w === 520 && l.h === 238 && l.bottom === 314 && l.dockY - l.bottom === 12);
ok('landscape sides 162 below 76: card 448 fits no band',
  l.x === 162 && 390 - l.bottom === 76 && 448 > 162 && 448 > 76);
console.log(`v32355 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
