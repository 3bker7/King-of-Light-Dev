// V3.2092 — owner tutorial defect follow-up: «السفارة
// والحليف» use beat ordered «اضغط سفارة أو طلبًا», but
// EmbassyOverlay cards were plain divs with no press at
// all and the generic micro-use latch completed
// embassy-used on ANY button after embassy-opened —
// refresh, collect, approve/reject/dissolve/propose, or
// any HUD button even after closing. Empty state (no
// embassy, no request) had no safe act at all.
// Choice recorded (Ahmed choices rule): real card press
// instead of rewording away — every embassy/request card
// gets an «اضغط سفارة/طلب …» chip that selects and
// highlights the card spending nothing, and the empty
// state gets «اضغط سفارة جديدة» scrolling to the propose
// form (or the sign-in notice offline); no press finishes
// embassy-used, App latches it only from selecting a real
// card (or the empty-state new-embassy act) while the
// embassy panel is open.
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
  runTests.includes("'tests/v32092-tutorial-embassy-used-card-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('embassy-ally');
ok('step practice flag is embassy-used',
  step?.practiceFlag === 'embassy-used', step?.practiceFlag);
ok('use label orders pressing embassy or request',
  step?.useLabelAr === 'اضغط سفارة أو طلبًا', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real card chip',
  step?.useTargetAr === 'اضغط سفارة', step?.useTargetAr);
// No press completes embassy-used — a real card does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('card-chip press alone never counts',
  counts('embassy-used', 'اضغط سفارة مملكة الحليف') === false);
ok('refresh/collect/approve/dissolve/HUD never count',
  counts('embassy-used', 'تحديث السفارات') === false &&
  counts('embassy-used', 'تحصيل') === false &&
  counts('embassy-used', 'قبول') === false &&
  counts('embassy-used', 'حلّ السفارة (عند الشهر التالي)') === false &&
  counts('embassy-used', 'إرسال اقتراح السفارة') === false &&
  counts('embassy-used', 'الأهداف أهداف اليوم') === false);
ok('close/back/cancel/skip never count',
  counts('embassy-used', 'إغلاق') === false &&
  counts('embassy-used', 'ارجع') === false);
// Only selecting a real card (or empty-state new) counts.
const chosen = (id: any, ids: any) =>
  tut.tutorialEmbassyCardCounts?.(id, ids);
ok('real embassy/request card counts',
  chosen('ag-1', ['ag-1', 'ag-2']) === true &&
  chosen('ag-2', ['ag-1', 'ag-2']) === true);
ok('empty-state new-embassy act counts',
  chosen(tut.TUTORIAL_EMBASSY_NEW, []) === true &&
  typeof tut.TUTORIAL_EMBASSY_NEW === 'string' &&
  tut.TUTORIAL_EMBASSY_NEW.length > 0);
ok('unknown/empty/stale never count',
  chosen('', ['ag-1']) === false &&
  chosen(null, ['ag-1']) === false &&
  chosen('zzz', ['ag-1']) === false &&
  chosen('ag-1', []) === false &&
  chosen('ag-1', null) === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('bank-used', 'اضغط قسم القرض') === false &&
  counts('stock-used', 'اضغط مورد قمح 5') === false &&
  counts('market-used', 'اضغط عرض قمح') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false);
// Panel cards are real select buttons; empty state has a
// safe act; App latches embassy-used only from selection.
const panel = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok('panel card chip is a select button',
  panel.includes('اضغط سفارة') && panel.includes('اضغط طلب') &&
  panel.includes('onSelectCard') && panel.includes('aria-pressed') &&
  panel.includes('selectedCard'));
ok('panel empty state safe act scrolls to propose/sign-in',
  panel.includes('اضغط سفارة جديدة') &&
  panel.includes('embassy-propose') &&
  panel.includes('embassy-offline') &&
  panel.includes('scrollIntoView'));
ok('panel selection spends nothing (no approve/dissolve call)',
  !/selectCard[\s\S]{0,200}on(Approve|Reject|Dissolve|Propose|Collect)/.test(panel));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches embassy-used from selection',
  app.includes('tutorialEmbassyCardCounts') &&
  app.includes("'embassy-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats unchanged: open then press card, done on used.
const opened = tut.tutorialBeats(step, [], ['embassy-opened'], 2);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['embassy-opened', 'embassy-used'], 2);
ok('embassy-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: embassy panel centered p-3, panel x=12 w=366,
// max-h-85dvh=717 (top>=63); hero ~110px (5 fact lines)
// + m-2; body p-3.5, first card chip min-h-11 (44px)
// below rules notices — worst case ringed chip inside
// scroll area, approx x=28 (RTL end), y=420, w=88.
// While waiting the tutorial card is compact ~96px.
// Card inside screen, zero overlap with ringed chip.
const modal = { x: 12, y: 63, w: 366, h: 717 };
const chip = { x: 28, y: 420, w: 88, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [modal],
  target: chip });
ok('390x844 zero overlap card chip',
  overlap(spot, chip) === 0, JSON.stringify(spot));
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
