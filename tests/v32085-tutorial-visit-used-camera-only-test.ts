// V3.2085 — owner tutorial defect follow-up: «زيارة مملكة»
// use beat orders «حرّك الكاميرا داخل الزيارة», but the
// micro-use latch completed visit-used on ANY click/input
// after visit-opened — even «عودة لمملكتي» (leaving), a
// non-button press on the banner, or typing elsewhere —
// with no camera moved at all (its special case skipped
// even the control/close checks other -used steps get).
// Choice recorded: latch visit-used from the real camera
// signal (engine user-input paths: drag pan past the 6px
// threshold, pinch, wheel/zoom buttons, WASD/arrows) only
// while visiting, over an overlay press/drag gate —
// programmatic focusNeighbour/focusHome/recenter/frame
// never count, so entering or leaving a visit cannot
// finish the step. No press finishes visit-used; other
// -used steps keep their generic in-place micro-use.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.','')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32085-tutorial-visit-used-camera-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
// Premise literally: the step orders moving the camera.
const visit = tut.tutorialStepById('visit-kingdoms');
ok('step practice flag is visit-used',
  visit?.practiceFlag === 'visit-used', visit?.practiceFlag);
ok('use label orders camera move',
  visit?.useLabelAr === 'حرّك الكاميرا داخل الزيارة', visit?.useLabelAr);
ok('use label under 12 words', words(visit.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(visit.practiceHintAr) < 12, visit.practiceHintAr);
// No press completes visit-used — real camera motion does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('leaving press never counts',
  counts('visit-used', ' عودة لمملكتي') === false);
ok('zoom-in press alone never counts via overlay',
  counts('visit-used', 'تقريب تقريب') === false);
ok('zoom-out press alone never counts via overlay',
  counts('visit-used', 'تبعيد تبعيد') === false);
ok('recenter press never counts',
  counts('visit-used', 'إعادة تمركز الخريطة') === false);
ok('any other button never counts',
  counts('visit-used', 'الأهداف أهداف اليوم') === false);
ok('close/back/cancel/skip never count',
  counts('visit-used', 'إغلاق') === false &&
  counts('visit-used', 'ارجع') === false &&
  counts('visit-used', 'إلغاء') === false &&
  counts('visit-used', 'تخطي') === false);
// Other -used steps keep generic in-place micro-use.
ok('other used steps keep generic press',
  counts('bourse-used', 'قمح قمح') === false &&
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('build-used still press-proof',
  counts('build-used', 'بطاقة بناء بئر ماء') === false);
// Overlay has no any-click visit special case left.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay any-click visit case gone',
  !overlay.includes("flag === 'visit-used'"));
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Engine reports only real user camera motion.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const seg = (from: string, to: string) => {
  const a = engine.indexOf(from);
  const b = a < 0 ? -1 : engine.indexOf(to, a + from.length);
  return a < 0 || b < 0 ? '' : engine.slice(a, b);
};
ok('engine user-camera callback exists',
  engine.includes('onUserCameraMove'));
ok('drag pan reports camera move',
  seg('if (dragPans(totalDist))', 'this.lastPointerX = e.clientX;')
    .includes('this.onUserCameraMove?.()'));
ok('pinch reports camera move',
  seg('Two-finger pinch zoom', 'if (this.isDragging)')
    .includes('this.onUserCameraMove?.()'));
ok('zoomBy reports camera move',
  seg('public zoomBy', 'public syncState')
    .includes('this.onUserCameraMove?.()'));
ok('keyboard pan reports camera move',
  seg('Keyboard WASD / Arrow camera pan', 'Placement-camera freedom')
    .includes('this.onUserCameraMove?.()'));
ok('programmatic focus never reports',
  !seg('public focusNeighbourKingdom', 'public focusOnCube')
    .includes('onUserCameraMove') &&
  !seg('public focusOnCube', 'public getCitizenInfo')
    .includes('onUserCameraMove') &&
  !seg('public frameOwnedTerritory', 'public focusNeighbourKingdom')
    .includes('onUserCameraMove'));
// Canvas forwards it; App latches only while visiting.
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
ok('canvas forwards camera-move prop',
  canvas.includes('onUserCameraMove'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches visit-used only while visiting',
  app.includes('onUserCameraMove') &&
  /onUserCameraMove=\{\(\) => \{[^}]*visitingKingdom[^}]*'visit-used'/
    .test(app));
ok('visit banner premise (leaving button)',
  app.includes('عودة لمملكتي'));
// Beats unchanged: open then move, done only on visit-used.
const opened = tut.tutorialBeats(visit, [], ['visit-opened'], 1);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(visit, [],
  ['visit-opened', 'visit-used'], 1);
ok('visit-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: visit banner + camera controls are obstacles;
// tutorial card keeps zero overlap and stays on screen.
const banner = { x: 12, y: 568, w: 366, h: 180 };
const controls = { x: 238, y: 788, w: 140, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [banner, controls],
  target: banner });
ok('390x844 zero overlap visit banner',
  overlap(spot, banner) === 0, JSON.stringify(spot));
ok('390x844 zero overlap camera controls',
  overlap(spot, controls) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
