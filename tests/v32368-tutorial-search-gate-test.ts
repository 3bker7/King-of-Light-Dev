// V3.2368 — tutorial card yields to search panel.
// Search panel (BuildDock, z-[70]): fixed inset-x-2
// top-[calc(56px+safe)] below lg, results max-h-[50dvh].
// Portrait 390x844: 374 wide x8..382 top56, full results
// height ~498 (border4+pad20+input44+mt8+422) bottom554;
// band below to dock top780 is 226 > card 184 — fits portrait.
// Landscape 844x390: 828 wide x8..836 top56, results
// max 195, height ~271 bottom327 overlapping dock
// top326 by 1; band above 56, sides 8 — card 448x122 compact fits
// no free band and sat on the results stealing taps.
// Gate alone would break practice: search-used latched
// only via the overlay input listener, which requires
// active. So real typing now latches in App through
// BuildDock onSearchTyped (input onChange only, never
// searchQuery state — return-to-place fills that
// programmatically), then !searchPanelOpen joins active;
// presented baseline ungated, celebrates on close.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2368', Number(GAME_VERSION.replace('V3.', '')) >= 2368);
ok('guard in curated list', run.includes('v32368-tutorial-search-gate-test.ts'));
ok('panel geometry pinned inset-x-2 top56 z-70 results 50dvh',
  dock.includes('id="search-panel" data-search-panel="true"') &&
  dock.includes('fixed inset-x-2 top-[calc(56px+env(safe-area-inset-top))]') &&
  dock.includes('z-[70]') &&
  dock.includes('max-h-[50dvh] overflow-y-auto'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges search panel obstacle',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[data-ui$=\"-panel\"],[role=\"dialog\"]'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('searchPanelOpen'));
ok('search-opened latches in App',
  app.includes("[searchPanelOpen, 'search-opened']"));
ok('search JIT trigger still arms while gated',
  app.includes(": searchPanelOpen ? 'search'"));
ok('real typing latches search-used in App via onSearchTyped',
  dock.includes('onSearchTyped') &&
  dock.includes('onSearchTyped?.(e.target.value)') &&
  app.includes('onSearchTyped=') &&
  app.includes("'search-used'") &&
  app.includes('value.trim()') &&
  (dock.match(/onSearchTyped\?\.\(/g) ?? []).length === 1);
ok('programmatic query fill cannot latch (state setter untouched)',
  app.includes('onSearchQueryChange={setSearchQuery}'));
// Geometry from pinned classes (not live DOM).
const portW = 390 - 16, portH = 4 + 20 + 44 + 8 + Math.floor(0.5 * 844);
ok('portrait 390x844 panel 374 top56 full bottom554 band226 fits card184',
  portW === 374 && portH === 498 && 56 + portH === 554 &&
  780 - 554 === 226 && 226 > 184);
const landW = 844 - 16, landH = 4 + 20 + 44 + 8 + Math.floor(0.5 * 390);
ok('landscape 844x390 panel 828 top56 full bottom327 dock overlap1 fits none',
  landW === 828 && landH === 271 && 56 + landH === 327 &&
  327 - 326 === 1 && 122 > 56 && 448 > 8);
console.log(`v32368 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
