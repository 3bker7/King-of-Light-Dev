// V3.2090 — owner tutorial defect follow-up: «المخزون»
// use beat orders «اضغط موردًا في المخزون», but the generic
// micro-use latch completed stock-used on ANY button after
// stock-opened, and StockOverlay resource rows were plain
// divs with no press handler — its only button was close,
// so the ordered press did not exist at all.
// Choice recorded: no press finishes stock-used (like
// build/visit/search/settings/bourse/market-used); each
// resource row becomes a real «اضغط مورد …» button that
// selects it and shows its real quantity, and App latches
// stock-used only from selecting a real traded resource
// while the stock panel is open.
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
  runTests.includes("'tests/v32090-tutorial-stock-used-resource-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('stock-warehouse');
ok('step practice flag is stock-used',
  step?.practiceFlag === 'stock-used', step?.practiceFlag);
ok('use label orders pressing a resource',
  step?.useLabelAr === 'اضغط موردًا في المخزون', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('use beat rings the real resource button',
  step?.useTargetAr === 'اضغط مورد', step?.useTargetAr);
// No press completes stock-used — a real selection does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('resource-name press alone never counts',
  counts('stock-used', 'اضغط مورد قمح 5') === false);
ok('any HUD button never counts',
  counts('stock-used', 'الأهداف أهداف اليوم') === false &&
  counts('stock-used', 'المخزون') === false);
ok('close/back/cancel/skip never count',
  counts('stock-used', 'إغلاق') === false &&
  counts('stock-used', 'ارجع') === false);
// Only selecting a real traded resource counts.
const chosen = (r: any) => tut.tutorialStockResourceCounts?.(r);
ok('real traded resource counts',
  chosen('wheat') === true && chosen('bread') === true);
ok('unknown/empty never count',
  chosen('') === false && chosen(null) === false &&
  chosen('gold') === false && chosen('zzz') === false);
// Other -used steps keep generic in-place micro-use.
ok('other used steps keep generic press',
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('earlier steps still press-proof',
  counts('build-used', 'بطاقة بناء بئر ماء') === false &&
  counts('visit-used', 'عودة لمملكتي') === false &&
  counts('search-used', 'حقل البحث') === false &&
  counts('settings-used', 'نسخ الرابط') === false &&
  counts('bourse-used', 'اختر مورد قمح') === false &&
  counts('market-used', 'اضغط عرض قمح') === false);
// Panel rows are real selectable resource buttons with
// details; App latches stock-used only from that selection.
const panel = readFileSync('src/components/StockOverlay.tsx', 'utf8');
ok('panel resource row is a select button',
  panel.includes('اضغط مورد') && panel.includes('onSelectResource') &&
  panel.includes('aria-pressed') && panel.includes('selectedResource'));
ok('panel shows real resource details when selected',
  panel.includes('تفاصيل المورد'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches stock-used from selection',
  app.includes('tutorialStockResourceCounts') &&
  app.includes("'stock-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats unchanged: open then press resource, done on stock-used.
const opened = tut.tutorialBeats(step, [], ['stock-opened'], 2);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['stock-opened', 'stock-used'], 2);
ok('stock-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: stock panel is a bottom sheet (w-full,
// max-h-82dvh=692px, so top>=152); header hero ~68px +
// m-2, grid p-3, first resource row min-h-11 (44px) in a
// 2-col grid. While waiting for practice the tutorial
// card is the compact hint bar (tutorial-compact, p-2,
// advisor h-14) ~96px tall. Card inside screen, zero
// overlap with the ringed first resource button.
const modal = { x: 0, y: 152, w: 390, h: 692 };
const resBtn = { x: 200, y: 240, w: 178, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [modal],
  target: resBtn });
ok('390x844 zero overlap resource button',
  overlap(spot, resBtn) === 0, JSON.stringify(spot));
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
