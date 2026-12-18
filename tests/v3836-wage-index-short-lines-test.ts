// V3.836 — wage-index reason in the advisor wage block was one long
// visual line (up to ~24 words, plus a 4-word UI prefix), and the two
// neighbouring wage paragraphs were long single lines too (احمد law
// 2026-12-17: every detail line under 12 words). Reason facts must be
// short separate lines, old saved long reasons rebuilt from stored
// facts, and the panel must preserve the breaks.
import { readFileSync } from 'node:fs';
import { BASE_BUY_PRICES } from '../src/game/constants';
import {
  createWageIndexState,
  evolveWageIndex,
  sanitizeWageIndexState,
} from '../src/game/wageIndex';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const shortLines = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

const hot = Object.fromEntries(
  Object.entries(BASE_BUY_PRICES).map(([k, v]) => [k, v * 2])
) as typeof BASE_BUY_PRICES;

// Pre-quarter branch (target above floor, no raise yet).
let idx = createWageIndexState();
let r = evolveWageIndex(idx, 12, hot, 1);
check('pre-quarter reason lines are short', shortLines(r.state.reasonAr), r.state.reasonAr);
check('pre-quarter reason keeps basket and target facts',
  r.state.reasonAr.includes('سلة المعيشة') && r.state.reasonAr.includes('الهدف'),
  r.state.reasonAr);

// Quarterly raise branch.
r = evolveWageIndex(r.state, r.minimumWageGold, hot, 2);
r = evolveWageIndex(r.state, r.minimumWageGold, hot, 3);
check('quarterly raise still happens', r.minimumWageGold === 12.25, String(r.minimumWageGold));
check('raise reason lines are short', shortLines(r.state.reasonAr), r.state.reasonAr);
check('raise reason keeps new floor fact', r.state.reasonAr.includes('12.25'), r.state.reasonAr);

// Calm branch (basket at genesis).
const calm = evolveWageIndex(createWageIndexState(), 12, { ...BASE_BUY_PRICES }, 1);
check('calm reason lines are short', shortLines(calm.state.reasonAr), calm.state.reasonAr);

// Old save with the long joined reason: rebuilt short from stored facts.
const old = sanitizeWageIndexState({
  basketHistory: [200, 200, 200],
  lastBasket: 200,
  targetFloorGold: 24,
  lastAdjustmentMonth: 3,
  reasonAr:
    'سلة المعيشة 200 (متوسط 3 شهور 200) — الحد الأدنى يرتفع بهدوء من 12 إلى 12.25 ذهب هذا الربع حتى لا تفقد الأجور قوتها الشرائية،\nوالهدف الكامل 24 ذهب.',
});
check('old long reason rebuilt into short lines', shortLines(old.reasonAr), old.reasonAr);
check('rebuilt reason keeps stored basket and target',
  old.reasonAr.includes('200') && old.reasonAr.includes('24'), old.reasonAr);

// Panel preserves breaks and carries no long wage paragraph.
const panel = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8'
);
check('panel preserves wage reason breaks',
  /whitespace-pre-line[^>]*>\s*ربط تلقائي بسلة المعيشة/.test(panel) ||
  panel.includes('whitespace-pre-line') && panel.includes('state.wageIndex.reasonAr') &&
  !panel.includes('ربط تلقائي بسلة المعيشة: {state.wageIndex.reasonAr}'));
check('long raise-cap paragraph gone',
  !panel.includes('حتى لا يفلس أول راتبٍ المملكة'));

console.log(`\nv3836: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
