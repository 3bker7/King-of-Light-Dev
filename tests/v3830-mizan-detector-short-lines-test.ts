// V3.830 — Mizan detector details in the bourse panel joined every
// fact into one visual line: unreachable-access named every stuck
// seat plus arrears plus remedy in a single sentence (and fell back
// to the raw entity id), and treasury-stress joined its lines with
// spaces while the panel swallowed breaks (no whitespace-pre-line).
// Against احمد's 2026-12-17 law (details in full must not reach 12
// words) and the Arabic-face rule. Each fact is its own short line
// now, unknown seats are declared, and the panel preserves breaks.
import { readFileSync } from 'node:fs';
import { runMizanDetectors } from '../src/game/mizanDetectors';
import type { MizanMonthSnapshot } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

function snap(over: Partial<MizanMonthSnapshot> = {}): MizanMonthSnapshot {
  return {
    totalMonths: 7,
    basketIndex: 100,
    foodBasketIndex: 100,
    assetIndex: 100,
    silverRatioPct: null,
    valueDwellMonths: null,
    arrearsSilver: 0,
    entities: [],
    waitingByTheme: {},
    vacantThemes: [],
    ...over,
  };
}

// 1) Unreachable access: three stuck seats two months + arrears.
const stuck = [
  { id: 'treasury', recorded: 1000, available: 500 },
  { id: 'palace', recorded: 800, available: 400 },
  { id: 'bank', recorded: 600, available: 300 },
  { id: 'mystery_seat', recorded: 400, available: 100 },
] as MizanMonthSnapshot['entities'];
const access = runMizanDetectors([
  snap({ entities: stuck, arrearsSilver: 250 }),
  snap({ entities: stuck, arrearsSilver: 250 }),
]).find((d) => d.id === 'unreachable_access')!;
check('access detector active', access.active, access.detailAr);
check('access detail lines under 12 words', allShort(access.detailAr),
  access.detailAr.replace(/\n/g, ' | '));
check('access detail has line breaks', access.detailAr.includes('\n'),
  access.detailAr);
check('access names seats in Arabic, never the raw id',
  access.detailAr.includes('الخزينة')
  && access.detailAr.includes('القصر')
  && access.detailAr.includes('البنك')
  && !access.detailAr.includes('mystery_seat')
  && !access.detailAr.includes('treasury'),
  access.detailAr);
check('access still states arrears and remedy',
  access.detailAr.includes('2 ذهب و50 فضة') && access.detailAr.includes('الاحتياطيات'),
  access.detailAr);

// 2) Treasury stress: cover + direction + top outflow + shortfall.
const stress = runMizanDetectors([
  snap({ treasuryCoverMonths: 2.4 }),
  snap({
    treasuryCoverMonths: 1.2,
    treasuryOutflow: { payrollGold: 300, upkeepGold: 50, livingAllowanceGold: 20 },
    treasuryIncomeGold: 200,
  }),
]).find((d) => d.id === 'treasury_stress')!;
check('stress detector active', stress.active, stress.detailAr);
check('stress detail lines under 12 words', allShort(stress.detailAr),
  stress.detailAr.replace(/\n/g, ' | '));
check('stress detail has line breaks', stress.detailAr.includes('\n'),
  stress.detailAr);
check('stress still states cover, direction, cause, shortfall',
  stress.detailAr.includes('1.2') && stress.detailAr.includes('تهبط')
  && stress.detailAr.includes('الأجور') && stress.detailAr.includes('300')
  && stress.detailAr.includes('لم يغطِّ'),
  stress.detailAr);

// 3) The bourse panel preserves detector line breaks.
const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
check('panel preserves detector breaks',
  /whitespace-pre-line[^>]*>\s*\{translateQuotedThemeIds\(d\.detailAr\)\}/.test(panel));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
