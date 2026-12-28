// V3.2379 — tutorial card dodges visit bar + advice notice.
// Audit of the remaining untagged surfaces (GO portrait):
// the visit bar («عودة لمملكتي», absolute bottom-24
// sm:bottom-20 z-30, inner max-w-xl max-h-[48vh]) and the
// advice notice (fixed inset-x-3 bottom-24 z-[95],
// max-w-md, «فهمت» button) carry no data-ui tag, so the
// TutorialOverlay obstacle registry never sees them and
// the z-[95] card rests low on their buttons, stealing
// taps. The advice pill is already tagged; this notice
// is the locked-reason toast at the same z as the card,
// rendered before it, so the card paints over «فهمت».
// Team audit corrected the first model: visit content
// (title + building lines + ~19 fact lines + button)
// always exceeds the cap, so real height IS max-h
// 48vh (405 portrait / 187 landscape), and the advice
// pill raises safeTop in the notice's main trigger
// path. Fix: tag both for the registry, gate ONLY the
// notice (!adviceNoticeAr in active, presented armed,
// card returns after «فهمت»/Escape — transient, no
// step practices through it; landscape+pill had no
// zero spot and the card covered most of «فهمت»).
// Never gate the visit: its JIT lesson arms during
// the visit, gating hides «حرّك الكاميرا» before its
// own practice (visit-used latches in App on real
// camera motion). Canvas bottom sits above the dock
// (780/326), visit bottom edge 684/246. Portrait
// visit at cap: 1px row overlap without pill; with
// pill (safeTop~212) least-overlap residual recorded.
// Landscape visit: no zero spot (576 x134..710,
// bottom246, sides134, below80 < card 448x122),
// least-overlap 16100px2 residual recorded. Advice
// portrait bottom748: registered zero. Advice
// landscape without pill: zero; with pill gated.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialCardPlacement } from '../src/game/tutorial';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2379', Number(GAME_VERSION.replace('V3.', '')) >= 2379);
ok('guard in curated list', run.includes('v32379-tutorial-visit-advice-tags-test.ts'));
ok('visit bar geometry pinned bottom-24 sm:bottom-20 z-30',
  app.includes('absolute bottom-24 sm:bottom-20 inset-x-0 z-30') &&
  app.includes('max-h-[48vh] w-full max-w-xl'));
ok('visit bar tagged for obstacle registry',
  app.includes('data-ui="visit-bar"'));
ok('advice notice geometry pinned bottom-24 z-[95] max-w-md',
  app.includes('fixed inset-x-3 bottom-24 z-[95] mx-auto flex max-w-md'));
ok('advice notice tagged for obstacle registry',
  app.includes('data-ui="advice-notice"'));
ok('advice notice gated in active, presented ungated',
  app.includes('!adviceNoticeAr &&') &&
  app.includes('presented={entered &&'));
ok('visit never gated (JIT lesson arms during visit)',
  !app.includes('!visitingKingdom &&\n          (tutorialOpen'));
ok('registry selector reads both surfaces',
  overlay.includes('[data-ui="visit-bar"]') &&
  overlay.includes('[data-ui="advice-notice"]'));
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// Geometry from pinned classes/content model (not live DOM).
const headerP = { x: 0, y: 0, w: 390, h: 88 };
const dockP = { x: 0, y: 780, w: 390, h: 64 };
const visitP = { x: 12, y: 279, w: 366, h: 405 };
const blindP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP],
  target: null, safeTop: 96 });
ok('portrait blind placement sits on visit bar (defect)',
  overlap(blindP, visitP) > 0);
const seenP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP, visitP],
  target: null, safeTop: 96 });
ok('portrait registered visit bar at cap: 1px row, on screen',
  overlap(seenP, visitP) <= 366 && seenP.y >= 96 &&
  seenP.y + seenP.h <= 844 && seenP.x >= 8 &&
  seenP.x + seenP.w <= 382);
const seenPPill = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP, visitP],
  target: null, safeTop: 212 });
ok('portrait visit+pill residual is least-overlap 11712',
  overlap(seenPPill, visitP) === 11712);
const headerL = { x: 0, y: 0, w: 844, h: 88 };
const dockL = { x: 0, y: 326, w: 844, h: 64 };
const visitL = { x: 134, y: 59, w: 576, h: 187 };
const blindL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, dockL],
  target: null, safeTop: 96 });
const seenL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, dockL, visitL],
  target: null, safeTop: 96 });
ok('landscape visit residual is least-overlap, never worse',
  overlap(seenL, visitL) <= overlap(blindL, visitL) &&
  overlap(seenL, visitL) <= 16100);
const adviceP = { x: 12, y: 676, w: 366, h: 72 };
const seenAdviceP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [headerP, dockP, adviceP],
  target: null, safeTop: 96 });
ok('portrait advice notice: blind covers, registered zero',
  overlap(blindP, adviceP) > 0 &&
  overlap(seenAdviceP, adviceP) === 0);
const adviceL = { x: 198, y: 222, w: 448, h: 72 };
const seenAdviceL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, dockL, adviceL],
  target: null, safeTop: 96 });
ok('landscape advice notice no pill: zero overlap',
  overlap(blindL, adviceL) > 0 &&
  overlap(seenAdviceL, adviceL) === 0);
const seenAdviceLPill = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, dockL, adviceL],
  target: null, safeTop: 150 });
ok('landscape advice+pill has no zero spot (hence gate)',
  overlap(seenAdviceLPill, adviceL) === 12900);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
