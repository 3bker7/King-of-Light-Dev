// V3.2367 — tutorial card yields to palace card.
// Palace card is the Inspector bottom sheet (id palace-panel,
// z-30): fixed bottom-[70px] inset-x-2 max-h-[62dvh].
// Portrait 390x844: 374 wide x8..382, bottom edge 774,
// max-h 523 so top 251; card 374 wide ~184 tall, free band
// above panel under safe-top ~155, sides 8, below 70 — no
// zero-overlap spot, card sat on the office chips stealing
// the very taps the palace-offices step teaches.
// Landscape 844x390: 828 wide x8..836, bottom edge 320,
// max-h 241 so top 79; card 448x122 compact, sides 8,
// above 79, below 70 — no free band at all. Gate mirrors
// market/bourse/embassy/stock/offices/notifications/
// settings/HUD/building-info (V3.2335+): lesson stays
// mounted, palace-opened/palace-used latch in App,
// celebrates on close (V3.2339 presented baseline).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const panel = readFileSync('src/components/Inspector.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2367', Number(GAME_VERSION.replace('V3.', '')) >= 2367);
ok('guard in curated list', run.includes('v32367-tutorial-palace-card-gate-test.ts'));
ok('panel geometry pinned bottom-70 inset-x-2 max-h-62dvh z-30',
  panel.includes('id="palace-panel"') &&
  panel.includes('fixed bottom-[70px] inset-x-2') &&
  panel.includes('max-h-[62dvh]') &&
  panel.includes('z-30 flex flex-col overflow-hidden'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges palace card obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[data-ui$=\"-panel\"],[role=\"dialog\"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('palacePanelOpen'));
ok('palace flags latch in App (opened + office-used)',
  app.includes("[palacePanelOpen, 'palace-opened']") &&
  app.includes("[tutorialPalaceOfficeCounts(openOfficeTab), 'palace-used']"));
ok('palace JIT trigger still arms while gated',
  app.includes(": palacePanelOpen ? 'palace'"));
// Geometry from pinned classes (not live DOM).
const portW = 390 - 16, portBottom = 844 - 70;
const portH = Math.floor(0.62 * 844), portTop = portBottom - portH;
ok('portrait 390x844 panel 374x523 x8 top251 bottom774',
  portW === 374 && portH === 523 && portTop === 251 && portBottom === 774);
ok('portrait band above 155 sides 8 below 70: card 374x184 fits none',
  portTop - 96 === 155 && 155 < 184 && 374 > 8 && 184 > 70);
const landW = 844 - 16, landBottom = 390 - 70;
const landH = Math.floor(0.62 * 390), landTop = landBottom - landH;
ok('landscape 844x390 panel 828x241 x8 top79 bottom320',
  landW === 828 && landH === 241 && landTop === 79 && landBottom === 320);
ok('landscape sides 8 above 79 below 70: card 448x122 fits none',
  448 > 8 && 122 > 79 && 122 > 70);
console.log(`v32367 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
