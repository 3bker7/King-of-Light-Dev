// V3.2377 — tutorial card dodges the action strips.
// Audit of the remaining ungated surfaces: the land+build
// offer strip («شراء وبناء», absolute bottom-4 z-30) and
// the multi-buy strip (absolute top-2 z-30) carry no
// data-ui/game-panel/dialog tag, so the TutorialOverlay
// obstacle registry never sees them and the z-[95] card
// rests low right on the confirm/cancel buttons, stealing
// the very taps the build lesson teaches. Unlike the
// centred panels there IS a zero-overlap band in both
// orientations, so the fix is registry visibility (tag +
// selector), not a gate that hides guidance.
// Canvas bottom sits above the dock (780/326), so the
// strip rests there, not at the screen bottom (team
// audit corrected the first model). Portrait 390x844:
// strip 366x~116 y648..764; band safeTop96..648 fits
// card 374x184 above it, blind card covers 58.6% of it.
// Landscape 844x390: strip one row y246..310 (two rows
// y220..310); band 96..220 fits card 448x122. Multi-buy
// landscape leaves an 8px dock-edge residual (30px with
// the warning row) — on the dock, never on confirm.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialCardPlacement } from '../src/game/tutorial';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2377', Number(GAME_VERSION.replace('V3.', '')) >= 2377);
ok('guard in curated list', run.includes('v32377-tutorial-action-strips-test.ts'));
ok('land offer strip geometry pinned bottom-4 z-30',
  app.includes('absolute bottom-4 left-1/2 -translate-x-1/2 z-30') &&
  app.includes('max-w-[calc(100%-24px)]'));
ok('land offer strip tagged for obstacle registry',
  app.includes('data-ui="land-offer"'));
ok('multi-buy strip geometry pinned top-2 z-30',
  app.includes('absolute top-2 left-2 right-2 z-30'));
ok('multi-buy strip tagged for obstacle registry',
  app.includes('data-ui="bulk-buy"'));
ok('registry selector reads both strips',
  overlay.includes('[data-ui="land-offer"]') &&
  overlay.includes('[data-ui="bulk-buy"]'));
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// Geometry from pinned classes/content model (not live DOM).
const headerP = { x: 0, y: 0, w: 390, h: 88 };
const dockP = { x: 0, y: 780, w: 390, h: 64 };
const stripP = { x: 12, y: 648, w: 366, h: 116 };
const blindP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP],
  target: null, safeTop: 96 });
ok('portrait blind placement sits on land strip (defect)',
  overlap(blindP, stripP) > 0);
const seenP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP, stripP],
  target: null, safeTop: 96 });
ok('portrait registered strip: zero overlap, on screen',
  overlap(seenP, stripP) === 0 && seenP.y >= 96 &&
  seenP.y + seenP.h <= 844 && seenP.x >= 8 &&
  seenP.x + seenP.w <= 382);
const headerL = { x: 0, y: 0, w: 844, h: 88 };
const dockL = { x: 0, y: 326, w: 844, h: 64 };
const stripL = { x: 12, y: 220, w: 820, h: 90 };
const blindL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, dockL],
  target: null, safeTop: 96 });
ok('landscape blind placement sits on land strip (defect)',
  overlap(blindL, stripL) > 0);
const seenL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, dockL, stripL],
  target: null, safeTop: 96 });
ok('landscape registered strip: zero overlap, on screen',
  overlap(seenL, stripL) === 0 && seenL.y >= 96 &&
  seenL.y + seenL.h <= 390 && seenL.x >= 8 &&
  seenL.x + seenL.w <= 836);
const bulkP = { x: 8, y: 96, w: 374, h: 108 };
const seenBulkP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP, bulkP],
  target: null, safeTop: 96 });
ok('portrait multi-buy strip: zero overlap',
  overlap(seenBulkP, bulkP) === 0);
const bulkL = { x: 8, y: 96, w: 828, h: 108 };
const seenBulkL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, dockL, bulkL],
  target: null, safeTop: 96 });
ok('landscape multi-buy: zero on strip, dock residual <=8px',
  overlap(seenBulkL, bulkL) === 0 &&
  seenBulkL.y + seenBulkL.h - 326 <= 8);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
