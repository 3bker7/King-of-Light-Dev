// V3.2093 — owner tutorial defect follow-up: «الأرض
// والتوسع» use beat ordered «اضغط ولاية وشوفها», but the
// generic micro-use latch completed provinces-used on ANY
// button after provinces-opened — camp fly, province-event
// buttons, or any HUD button even after closing — with no
// province ever pressed. Province cards were real fly
// buttons but carried no «اضغط ولاية …» name for the glow.
// Choice recorded (Ahmed choices rule): real card press
// instead of rewording away — each province card is named
// «اضغط ولاية …» and still flies/highlights spending
// nothing; no press finishes provinces-used, App latches
// it only from flying to a real province center while the
// provinces panel is open.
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
  runTests.includes("'tests/v32093-tutorial-provinces-used-card-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('land-expansion');
ok('step practice flag is provinces-used',
  step?.practiceFlag === 'provinces-used', step?.practiceFlag);
ok('use label orders pressing a province',
  step?.useLabelAr === 'اضغط ولاية وشوفها', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real province card',
  step?.useTargetAr === 'اضغط ولاية', step?.useTargetAr);
// No press completes provinces-used — a real card does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('province-card press alone never counts',
  counts('provinces-used', 'اضغط ولاية ولاية القصر') === false);
ok('camp/event/HUD presses never count',
  counts('provinces-used', 'انتقال إلى المخيم') === false &&
  counts('provinces-used', 'انضمت قرية جديدة') === false &&
  counts('provinces-used', 'الأهداف أهداف اليوم') === false &&
  counts('provinces-used', 'الولايات 1') === false);
ok('close/back/cancel/skip never count',
  counts('provinces-used', 'إغلاق') === false &&
  counts('provinces-used', 'ارجع') === false);
// Only flying to a real province center counts.
const chosen = (id: any, ids: any) =>
  tut.tutorialProvinceCounts?.(id, ids);
ok('real province center counts',
  chosen(70, [70, 71]) === true && chosen(71, [70, 71]) === true);
ok('unknown/empty/stale never count',
  chosen(-1, [70]) === false &&
  chosen(null, [70]) === false &&
  chosen(undefined, [70]) === false &&
  chosen(99, [70]) === false &&
  chosen(70, []) === false &&
  chosen(70, null) === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('embassy-used', 'اضغط سفارة حليف') === false &&
  counts('bank-used', 'اضغط قسم القرض') === false &&
  counts('stock-used', 'اضغط مورد قمح 5') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false);
// Panel cards are named fly buttons; App latches
// provinces-used only from a real province fly.
const panel = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('panel card is a named fly button',
  panel.includes('اضغط ولاية') &&
  panel.includes('onFlyToProvince(prov.centerCubeId)'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches provinces-used from real fly',
  app.includes('tutorialProvinceCounts') &&
  app.includes("'provinces-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats unchanged: open then press province, done on used.
const opened = tut.tutorialBeats(step, [], ['provinces-opened'], 2);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['provinces-opened', 'provinces-used'], 2);
ok('provinces-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: panel left-3 top-3 below 44px chip row,
// x=12 w=332 (max-w 366), max-h calc(100dvh-176)=668,
// y~62. Hero ~68 + scroll padding; first province card
// approx x=24 y=150 w=308 h=110. While waiting the
// tutorial card is compact ~96px. Card inside screen,
// zero overlap with ringed province card.
const panelBox = { x: 12, y: 62, w: 332, h: 668 };
const card = { x: 24, y: 150, w: 308, h: 110 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [panelBox],
  target: card });
ok('390x844 zero overlap card province', overlap(spot, card) === 0,
  JSON.stringify(spot));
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
