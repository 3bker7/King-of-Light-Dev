// V3.2094 — owner tutorial defect follow-up: «صندوق
// الماس» use beat ordered «اضغط حزمة وشوفها», but the
// generic micro-use latch completed diamond-used on ANY
// button after diamond-opened — axis tabs, claim/apply/
// preview, or any HUD button even after closing — with
// no package ever pressed. Package cards were real
// select buttons but carried no «اضغط حزمة …» name for
// the glow. Choice recorded (Ahmed choices rule): real
// card press instead of rewording away — each package
// card is named «اضغط حزمة …» and still only selects,
// spending nothing; no press finishes diamond-used, App
// latches it only from the card press event selecting a
// real package while the store is open. Building-theme
// axis buttons are not packages.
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
  runTests.includes("'tests/v32094-tutorial-diamond-used-package-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('diamond-referral');
ok('step practice flag is diamond-used',
  step?.practiceFlag === 'diamond-used', step?.practiceFlag);
ok('use label orders pressing a package',
  step?.useLabelAr === 'اضغط حزمة وشوفها', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real package card',
  step?.useTargetAr === 'اضغط حزمة', step?.useTargetAr);
// No press completes diamond-used — a real card does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('package-card press alone never counts',
  counts('diamond-used', 'اضغط حزمة حزمة الفراعنة') === false);
ok('axis/claim/apply/preview/HUD never count',
  counts('diamond-used', 'حسب الحضارة') === false &&
  counts('diamond-used', 'حسب المبنى') === false &&
  counts('diamond-used', 'أخذ الحزمة — مجانًا') === false &&
  counts('diamond-used', 'تفعيل الحزمة كاملة') === false &&
  counts('diamond-used', 'معاينة الحزمة كاملة') === false &&
  counts('diamond-used', 'الأهداف أهداف اليوم') === false);
ok('close/back/cancel/skip never count',
  counts('diamond-used', 'إغلاق') === false &&
  counts('diamond-used', 'ارجع') === false);
// Only selecting a real package counts.
const chosen = (id: any, ids: any = ['base', 'pharaonic']) =>
  tut.tutorialDiamondPackageCounts?.(id, ids);
ok('real packages count',
  chosen('base') === true && chosen('pharaonic') === true);
ok('unknown/empty/stale never count',
  chosen('') === false && chosen(null) === false &&
  chosen(undefined) === false && chosen('roman') === false &&
  chosen('palace') === false && chosen('base', []) === false &&
  chosen('base', null) === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('provinces-used', 'اضغط ولاية ولاية القصر') === false &&
  counts('embassy-used', 'اضغط سفارة حليف') === false &&
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false);
// Store cards are named select buttons reporting the
// press; App latches diamond-used only from that event.
const store = readFileSync(
  'src/components/DesignsStoreOverlay.tsx', 'utf8');
ok('store card is a named select button',
  store.includes('اضغط حزمة') &&
  store.includes('onSelectPackage?.(pkgId)'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches diamond-used from real package',
  app.includes('tutorialDiamondPackageCounts') &&
  app.includes("'diamond-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats unchanged: open then press package, done on used.
const opened = tut.tutorialBeats(step, [], ['diamond-opened'], 2);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['diamond-opened', 'diamond-used'], 2);
ok('diamond-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: store panel centered p-3, x=12 w=366,
// max-h 86dvh=726, y~59. Header ~92 + body pad 14 +
// balance ~64 + axis 44 + gaps; first package card
// approx x=26 y=297 w=338 h=78. While waiting the
// tutorial card is compact ~96px. Card inside screen,
// zero overlap with ringed package card.
const panelBox = { x: 12, y: 59, w: 366, h: 726 };
const card = { x: 26, y: 297, w: 338, h: 78 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [panelBox],
  target: card });
ok('390x844 zero overlap card package', overlap(spot, card) === 0,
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
