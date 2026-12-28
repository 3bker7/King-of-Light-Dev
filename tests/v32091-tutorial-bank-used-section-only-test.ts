// V3.2092 — owner tutorial defect follow-up: «بنك الشعب»
// use beat ordered «افتح تبويبًا داخل البنك», but
// BankOverlay has no tabs at all (stacked scroll sections)
// and the generic micro-use latch completed bank-used on
// ANY button after bank-opened — even a loan/repay press
// or any HUD button after closing.
// Choice recorded (Ahmed choices rule): real section
// navigation instead of hiding content behind tabs —
// «اضغط قسم …» chips scroll to and highlight the real
// section (palace/loan/istisna/bank), spending nothing;
// no press finishes bank-used, App latches it only from
// selecting a real section while the bank is open. Step
// text also stops claiming wages/taxes show here.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2174', Number(GAME_VERSION.replace('V3.','')) >= 2174, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32091-tutorial-bank-used-section-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('bank-wages');
ok('step practice flag is bank-used',
  step?.practiceFlag === 'bank-used', step?.practiceFlag);
ok('use label orders pressing a section, no fake tab',
  step?.useLabelAr === 'اضغط قسمًا داخل البنك', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words, no fake tab',
  words(step.practiceHintAr) < 12 &&
  !step.practiceHintAr.includes('تبويب'), step.practiceHintAr);
ok('step text names what bank really shows',
  !step.textAr.includes('رواتب') && words(step.textAr) < 12,
  step.textAr);
ok('use beat rings the real section button',
  step?.useTargetAr === 'اضغط قسم', step?.useTargetAr);
// No press completes bank-used — a real section does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('section-name press alone never counts',
  counts('bank-used', 'اضغط قسم القرض') === false);
ok('loan/repay/HUD presses never count',
  counts('bank-used', 'اطلب القرض') === false &&
  counts('bank-used', 'ادفع الكل دلوقتي') === false &&
  counts('bank-used', 'الأهداف أهداف اليوم') === false);
ok('close/back/cancel/skip never count',
  counts('bank-used', 'إغلاق') === false &&
  counts('bank-used', 'ارجع') === false);
// Only selecting a real bank section counts.
const chosen = (s: any) => tut.tutorialBankSectionCounts?.(s);
ok('real sections count',
  chosen('palace') === true && chosen('loan') === true &&
  chosen('istisna') === true && chosen('bank') === true);
ok('unknown/empty never count',
  chosen('') === false && chosen(null) === false &&
  chosen('wages') === false && chosen('zzz') === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('build-used', 'بطاقة بناء بئر ماء') === false &&
  counts('stock-used', 'اضغط مورد قمح 5') === false &&
  counts('market-used', 'اضغط عرض قمح') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false);
// Panel chips are real section buttons; V3.2174: a chip
// shows its section alone (no scroll, no stacking) and
// App still latches bank-used only from selection.
const panel = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('panel section chip is a select button',
  panel.includes('اضغط قسم') && panel.includes('onSelectSection') &&
  panel.includes('aria-pressed') && panel.includes('selectedSection'));
ok('panel shows selected section alone (V3.2174)',
  panel.includes('bank-section-palace') &&
  panel.includes('bank-section-loan') &&
  panel.includes('bank-section-istisna') &&
  panel.includes('bank-section-bank') &&
  panel.includes("selectedSection === 'palace' && (") &&
  panel.includes("selectedSection === 'loan' && (") &&
  panel.includes("selectedSection === 'istisna' && (") &&
  panel.includes("selectedSection === 'bank' && (") &&
  !panel.includes('scrollIntoView'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches bank-used from selection',
  app.includes('tutorialBankSectionCounts') &&
  app.includes("'bank-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats unchanged: open then press section, done on bank-used.
const opened = tut.tutorialBeats(step, [], ['bank-opened'], 2);
ok('opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['bank-opened', 'bank-used'], 2);
ok('bank-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: bank panel is centered, p-3 page padding, so
// panel x=12 w=366, max-h-92dvh=776 (top>=34); hero ~68px
// + m-2, section chips row min-h-11 (44px) under hero in
// scroll area p-4: first chip approx x=276 (RTL first),
// y=34+8+68+16=126, w=80. While waiting for practice the
// tutorial card is the compact hint bar ~96px tall. Card
// inside screen, zero overlap with ringed first chip.
const modal = { x: 12, y: 34, w: 366, h: 776 };
const chip = { x: 276, y: 126, w: 80, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [modal],
  target: chip });
ok('390x844 zero overlap section chip',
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
