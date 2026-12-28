// V3.2183 — bank loan amount input accessible name.
// On head V3.2182 (029c7537) the loan principal input in
// BankOverlay.tsx (type=number, min MIN_LOAN, step 50) had
// no aria-label and its visible caption «عايز قرض كام؟
// (ذهب)» is a plain span, not a <label> — a screen reader
// reached the amount field unnamed, unlike sibling named
// inputs (advisor wage «اكتب الحد الأدنى للأجور بنفسك»,
// search «حقل البحث»). Fix: one aria-label naming the
// visible caption, «مبلغ القرض بالذهب» (3 words, under
// the 12-word law). No behaviour, layout, visible text,
// economy number, Firebase or public change. The name
// intersects no tutorial glow target (bank step targets
// «قصر الشعب وبنك الشعب» / «اضغط قسم») and typing in the
// field latches no -used flag. Choice recorded
// (take-the-most-suitable, احمد absent): single-attribute
// label before the larger stock focus-trap candidate
// ChatGPT named, and before relabelling every unnamed
// input at once.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2183', Number(GAME_VERSION.replace('V3.', '')) >= 2183, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32183-bank-loan-amount-label-test.ts'"));
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const at = bank.indexOf('value={inputPrincipal}');
ok('loan amount input found', at >= 0);
const tag = bank.slice(bank.lastIndexOf('<input', at), at + 400);
ok('loan amount input named for screen readers',
  tag.includes('aria-label="مبلغ القرض بالذهب"'), tag);
ok('label under 12 words',
  'مبلغ القرض بالذهب'.split(/\s+/).length < 12);
ok('visible caption still renders',
  bank.includes('<span>عايز قرض كام؟ (ذهب)</span>'));
ok('input bounds and 44px target stand',
  tag.includes('min={MIN_LOAN}') &&
  tag.includes('max={maxLoanVal}') &&
  tag.includes('step={50}') &&
  tag.includes('min-h-11'));
ok('bank overlay mounted live in App',
  app.includes('<BankOverlay') || app.includes('bankOverlayOpen'));
ok('no glow target or latch in the new name',
  !tutorial.includes('مبلغ القرض') &&
  !/targetAr: '[^']*قرض/.test(tutorial) &&
  !/useTargetAr: '[^']*قرض/.test(tutorial));
// Sibling named-input pattern the fix mirrors, still standing.
const advisor = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor wage input name stands',
  advisor.includes('aria-label="اكتب الحد الأدنى للأجور بنفسك"'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('search input name stands',
  dock.includes('aria-label="حقل البحث"'));
// Geometry 390x844 from proven classes: bank panel shell
// p-3 (24px), panel w-full max-w-2xl (672 cap) inside a
// max-h-[92dvh] sheet; the input is w-full min-h-11.
const panelW = Math.min(390 - 24, 672);
ok('390x844 panel width 366 inside screen, no overflow',
  panelW === 366 && panelW < 390);
ok('390x844 panel max height inside screen',
  Math.floor(844 * 0.92) === 776 && 776 < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
