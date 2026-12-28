// V3.2381 — tutorial card dodges toasts + build banners.
// Remaining untagged surfaces from the V3.2379 audit family:
// the toast stack (fixed top-14, portrait scene-top+52,
// z-[95] like the card, rendered BEFORE it so the card
// paints over dismiss/navigate buttons; verdict toasts
// never auto-dismiss), the BuildDock cancel banner
// (fixed top center z-[80] min-h-16, shown exactly while
// placing — gating it would hide guidance during its own
// practice), the WorldCanvas active-build banner (inner
// pointer-events-auto box, «إلغاء» min-h-11, top-12
// portrait / sm:top-3 landscape inside the canvas), and
// the fullscreen retry chip (bottom-right z-20, two 44px
// buttons, stands until dismissed — the card's low rest
// sat on it portrait). Team audit GO tagging alone, no
// gate for any: a toast gate hides guidance indefinitely
// behind a verdict (worst at repeated placement refusals
// and the tutorial gift toast itself). Container tagging
// is safe: pointer-events-none shell, auto per toast,
// empty returns null, muted portrait hidden rect is
// zero and filtered by tutorialObstacleRects. Residual
// recorded: 3 toasts landscape (56..264) has no zero
// spot for the 448x122 card; least overlap 15368px2 on
// the third toast (visit-bar V3.2379 precedent) — only a
// harmful gate could remove it.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialCardPlacement, tutorialObstacleRects }
  from '../src/game/tutorial';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
const fs = readFileSync('src/components/FullscreenControls.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2381', Number(GAME_VERSION.replace('V3.', '')) >= 2381);
ok('guard in curated list', run.includes('v32381-tutorial-toast-build-tags-test.ts'));
ok('toast geometry pinned top-14 portrait scene-top+52 z-[95]',
  toasts.includes('fixed top-14 max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  toasts.includes('z-[95] flex flex-col gap-2 max-w-sm'));
ok('toast stack tagged for obstacle registry',
  toasts.includes('data-ui="toasts"'));
ok('build cancel button geometry pinned min-h-11 in canvas banner',
  canvas.includes('data-ui="build-cancel-banner"') &&
  canvas.includes('flex min-h-11 shrink-0'));
ok('build cancel banner tagged', canvas.includes('data-ui="build-cancel-banner"'));
ok('world canvas banner geometry pinned below chips z-20',
  canvas.includes('pointer-events-none fixed top-[calc(var(--scene-chips-bottom,183px)+8px)]') &&
  canvas.includes('pointer-events-auto max-w-[calc(100vw-96px)]'));
ok('world canvas banner inner tagged',
  canvas.includes('data-ui="active-build-banner"'));
ok('fullscreen chip geometry pinned bottom-64 z-20',
  fs.includes('bottom-[calc(64px+env(safe-area-inset-bottom))] z-20'));
ok('fullscreen chip tagged', fs.includes('data-ui="fullscreen-chip"'));
ok('registry selector reads all four surfaces',
  overlay.includes('[data-ui="toasts"]') &&
  overlay.includes('[data-ui="build-cancel-banner"]') &&
  overlay.includes('[data-ui="active-build-banner"]') &&
  overlay.includes('[data-ui="fullscreen-chip"]'));
ok('muted hidden toast rect filtered, no ghost obstacle',
  tutorialObstacleRects([{ x: 0, y: 0, w: 0, h: 0 }], 390, 844).length === 0);
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// Geometry from pinned classes/content model (not live DOM).
const headerP = { x: 0, y: 0, w: 390, h: 88 };
const dockP = { x: 0, y: 780, w: 390, h: 64 };
const toast3P = { x: 12, y: 210, w: 366, h: 208 };
const wcP = { x: 48, y: 206, w: 294, h: 68 };
const fsP = { x: 128, y: 716, w: 254, h: 64 };
const blindP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP],
  target: null, safeTop: 96 });
ok('portrait blind rest sits on fullscreen chip (defect)',
  overlap(blindP, fsP) === 14224);
const seenFsP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP, fsP],
  target: null, safeTop: 96 });
ok('portrait registered chip: zero overlap, on screen',
  overlap(seenFsP, fsP) === 0 && seenFsP.y >= 96 &&
  seenFsP.y + seenFsP.h <= 844 && seenFsP.x >= 8 &&
  seenFsP.x + seenFsP.w <= 382);
const seenToastP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 },
  obstacles: [headerP, dockP, wcP, toast3P],
  target: null, safeTop: 96 });
ok('portrait 3 toasts + build banner: zero overlap',
  overlap(seenToastP, toast3P) === 0 &&
  overlap(seenToastP, wcP) === 0);
const headerL = { x: 0, y: 0, w: 844, h: 44 };
const tickerL = { x: 0, y: 44, w: 844, h: 28 };
const dockL = { x: 0, y: 326, w: 844, h: 64 };
const toast2L = { x: 230, y: 56, w: 384, h: 136 };
const toast3L = { x: 230, y: 56, w: 384, h: 208 };
const wcL = { x: 275, y: 90, w: 294, h: 68 };
const bannerL = { x: 343, y: 12, w: 158, h: 64 };
const seenL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 },
  obstacles: [headerL, tickerL, dockL, wcL, toast2L, bannerL],
  target: null, safeTop: 80 });
ok('landscape 2 toasts + banners: zero overlap',
  overlap(seenL, toast2L) === 0 && overlap(seenL, wcL) === 0 &&
  overlap(seenL, bannerL) === 0 && overlap(seenL, dockL) === 0);
const blind3L = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 },
  obstacles: [headerL, tickerL, dockL],
  target: null, safeTop: 80 });
const seen3L = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 },
  obstacles: [headerL, tickerL, dockL, toast3L],
  target: null, safeTop: 80 });
ok('landscape 3 toasts residual is least-overlap 15368',
  overlap(blind3L, toast3L) === 15368 &&
  overlap(seen3L, toast3L) === 15368 &&
  overlap(seen3L, dockL) === 0);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
