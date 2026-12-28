// V3.2088 — owner tutorial defect follow-up: «البورصة» use
// beat orders «اختر موردًا وشوف سعره», but the generic
// micro-use latch completed bourse-used on ANY button after
// bourse-opened — buy/sell batches, max, mizan help, any HUD
// button — with no resource chosen; the panel had no
// selection state at all, cards were plain divs.
// Choice recorded: no press finishes bourse-used (like
// build/visit/search/settings-used); each resource card head
// becomes a real «اختر مورد …» button that selects and
// highlights that card (price already beside it, no trade
// spent), and App latches bourse-used only from that real
// selection of a traded resource while the bourse is open.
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
  runTests.includes("'tests/v32088-tutorial-bourse-used-resource-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('bourse-trade');
ok('step practice flag is bourse-used',
  step?.practiceFlag === 'bourse-used', step?.practiceFlag);
ok('use label orders choosing a resource',
  step?.useLabelAr === 'اختر موردًا وشوف سعره', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('use beat rings the real resource button',
  step?.useTargetAr === 'اختر مورد', step?.useTargetAr);
// No press completes bourse-used — a real selection does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('buy batch never counts',
  counts('bourse-used', '+1') === false &&
  counts('bourse-used', '+10') === false);
ok('sell/max never count',
  counts('bourse-used', '-1') === false &&
  counts('bourse-used', 'الأقصى') === false);
ok('resource-name press alone never counts',
  counts('bourse-used', 'قمح قمح') === false &&
  counts('bourse-used', 'اختر مورد قمح') === false);
ok('any HUD button never counts',
  counts('bourse-used', 'الأهداف أهداف اليوم') === false);
ok('close/back/cancel/skip never count',
  counts('bourse-used', 'إغلاق') === false &&
  counts('bourse-used', 'ارجع') === false);
// Only selecting a real traded resource counts.
const chosen = (r: any) => tut.tutorialBourseResourceCounts?.(r);
ok('traded resource counts',
  chosen('wheat') === true && chosen('wood') === true);
ok('unknown/empty never count',
  chosen('') === false && chosen(null) === false &&
  chosen('gold') === false && chosen('قمح') === false);
// Other -used steps keep generic in-place micro-use.
ok('other used steps keep generic press',
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('build/visit/search/settings still press-proof',
  counts('build-used', 'بطاقة بناء بئر ماء') === false &&
  counts('visit-used', 'عودة لمملكتي') === false &&
  counts('search-used', 'حقل البحث') === false &&
  counts('settings-used', 'نسخ الرابط') === false);
// Panel offers a real selectable resource head; App latches
// bourse-used only from that selection while bourse open.
const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('panel resource head is a select button',
  panel.includes('اختر مورد') && panel.includes('onSelectResource') &&
  panel.includes('aria-pressed'));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('modal forwards resource selection',
  modals.includes('onSelectResource'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches bourse-used from selection',
  app.includes('tutorialBourseResourceCounts') &&
  app.includes("'bourse-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats unchanged: open then choose, done only on bourse-used.
const opened = tut.tutorialBeats(step, [], ['bourse-opened'], 2);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['bourse-opened', 'bourse-used'], 2);
ok('bourse-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: bourse modal near-full (p-4, max-w-xl,
// max-h-86vh); card inside screen, zero overlap with the
// ringed resource-select button row.
const modal = { x: 16, y: 59, w: 358, h: 726 };
const resourceBtn = { x: 36, y: 320, w: 180, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [modal],
  target: resourceBtn });
ok('390x844 zero overlap resource button',
  overlap(spot, resourceBtn) === 0, JSON.stringify(spot));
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
