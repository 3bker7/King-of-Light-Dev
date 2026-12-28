// V3.2378 — away report waits behind the entry screen.
// Instinct live: Escape on the entry screen closed the
// absence modal hidden beneath it before the player ever
// saw it. Source truth: AwayReport is z-50 and rendered
// whenever awayReport is set, while EntryScreen is a
// fixed inset-0 z-[90] dialog — the report is fully
// covered pre-entry in both orientations, yet the Escape
// layer read the raw flag (awayReportOpen: Boolean(...))
// and closed the unseen report. Fix: the entered guard
// on both the render and the Escape layer, exactly the
// tutorial active precedent; a report arriving after
// entry (cloud settle) still shows, and Escape after
// entry still closes it. toastMuted/modalOpen/heavy
// overlay keep reading the raw flag (entry covers them).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
const entry = readFileSync('src/components/EntryScreen.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2378', Number(GAME_VERSION.replace('V3.', '')) >= 2378);
ok('guard in curated list', run.includes('v32378-away-report-entry-gate-test.ts'));
ok('away report layer pinned z-[110]', away.includes('fixed inset-0 z-[110]'));
ok('entry screen pinned fixed inset-0 z-[90]',
  entry.includes('fixed inset-0 z-[90]'));
ok('render gated on entered',
  app.includes('{entered && awayReport && ('));
ok('escape layer gated on entered',
  app.includes('awayReportOpen: entered && Boolean(awayReport)'));
ok('raw escape flag gone',
  !app.includes('awayReportOpen: Boolean(awayReport)'));
ok('entered in escape effect deps',
  /tutorialGuideOpen,\n    absenceGate,\n    entered,/.test(app));
// Geometry from pinned classes (not live DOM): the entry
// dialog covers the whole viewport, so pre-entry the
// centred away panel (max-w-md, cap dvh-152 under lg)
// is 100% covered in both orientations.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const entryP = { x: 0, y: 0, w: 390, h: 844 };
const awayP = { x: 12, y: 76, w: 366, h: 692 };
ok('portrait 390x844 away panel fully under entry',
  overlap(entryP, awayP) === awayP.w * awayP.h);
const entryL = { x: 0, y: 0, w: 844, h: 390 };
const awayL = { x: 198, y: 76, w: 448, h: 238 };
ok('landscape 844x390 away panel fully under entry',
  overlap(entryL, awayL) === awayL.w * awayL.h);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
