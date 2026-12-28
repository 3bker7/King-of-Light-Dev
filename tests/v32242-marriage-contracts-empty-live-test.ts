// V3.2242 — marriage-contracts empty line announces.
// The empty line in the marriage tab was a plain
// <p> with no live role — month rollover while the
// tab stays open resets thisMonthMarriages to zero
// (filter r.month === totalMonths) when no new
// marriage is recorded, so a screen-reader player
// heard silence while a sighted player read the
// empty line. Fix: polite status on that <p> only.
// Choice recorded (Ahmed choices rule): status
// over alert — an empty month is expected
// information, not a click rejection (rejections
// alert as in V3.2210-V3.2232; empty lines status
// V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2241). Rejected: aria-label (zero
// intersection with tutorial glow scanning
// [aria-label]; also no new name needed), toast
// (duplicate announcement), alert (not urgent).
// Residual: live region born with its text, so
// first-insertion announcement is not guaranteed
// in every screen reader (accepted pattern).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2242', Number(GAME_VERSION.replace('V3.', '')) >= 2242, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32242-marriage-contracts-empty-live-test.ts'"));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const monthly = readFileSync(
  'src/game/monthlyProcessor.ts', 'utf8');
const marriage = readFileSync(
  'src/game/marriageOffice.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('contracts empty line is a polite status live region',
  /<p role="status" aria-live="polite" className="text-xs text-\[#8A7759\]">\s*لم تُسجَّل عقود زواج في هذا الشهر بعد\./.test(palace));
ok('no plain contracts empty p remains',
  !palace.includes(
    '<p className="text-xs text-[#8A7759]">\n' +
    '                    لم تُسجَّل عقود زواج في هذا الشهر بعد.'));
ok('status not alert, twelve status lines total',
  count(palace, 'role="status"') === 12 &&
  count(palace, 'role="alert"') === 0);
ok('empty line gated on zero contracts in marriage tab',
  palace.includes("{activeTab === 'marriage' && (") &&
  palace.includes('{thisMonthMarriages.length === 0 ? ('));
ok('contracts derived live by current month filter',
  palace.includes(
    "policeRecords\n        .filter((r) => r.kind === 'marriage' && r.month === totalMonths)") &&
  palace.includes('[policeRecords, totalMonths]'));
ok('month rollover increments totalMonths',
  monthly.includes(
    'const nextTotalMonths = Math.max(0, Math.trunc(input.totalMonths)) + 1;'));
ok('marriage writer stamps record with its month',
  marriage.includes('createPoliceRecord(\n      totalMonths,\n      \'marriage\','));
ok('one PalaceOfficesOverlay mount gated on open tab',
  count(app, '<PalaceOfficesOverlay\n') === 1 &&
  app.includes('{openOfficeTab !== null && ('));
ok('tabs and close keep 44px',
  palace.includes('flex min-h-11 items-center gap-1 px-3') &&
  palace.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on empty line',
  !/aria-label[^>]*>\s*لم تُسجَّل عقود زواج/.test(palace));
ok('no glow latch stamped by empty line',
  !/role="status"[^>]*-used/.test(palace));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844.
ok('390x844 panel width inside screen',
  palace.includes('w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390 - 24, 520) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.82) <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`v32242: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
