// V3.928 — wages/saving + tax-evasion face declarations.
// Claims checked by execution: (1) saving is a protected reserve
// inside the citizen's own wealth, not an independent bank account,
// and crown wage arrears are one aggregate pool, not a recorded
// debt per worker; (2) private wage-tax evasion happens only when
// the optional politics substrate is on, and the monthly report
// does not show it in full. Face defects fixed: none of these
// limits was declared, and the tax face promised withheld tax
// simply "goes to the treasury". No economy numbers changed.
import { readFileSync } from 'node:fs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { runPrivatePayroll } from '../src/game/privateJobs';
import { recordRoyalAct } from '../src/game/royalMemory';
import { satisfactionReasons } from '../src/game/hudDetails';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, PrivateAd } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((s) => wordCount(s) < 12));

ok(Number(GAME_VERSION.replace('V3.', '')) >= 928, `version at least V3.928 (${GAME_VERSION})`);

// Execution 1a: saving view — reserve inside own wealth.
const saver = {
  id: 1, name: 'مدخر', householdId: 1, birthMonth: -360,
  jobThemeId: null, jobCubeId: null, employerId: null, spouseId: null,
  wealth: 1000, memories: [],
  traits: { ambition: 'ambitious' },
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
} as Citizen;
type ViewState = Pick<GameState, 'citizens' | 'cubes' | 'privateAds' | 'salarySystem' | 'minimumWageGold' | 'wagePressure' | 'totalMonths'>;
const viewState: ViewState = {
  citizens: [saver], cubes: [], privateAds: [],
  salarySystem: { mode: 'daily' } as GameState['salarySystem'],
  minimumWageGold: 12,
  wagePressure: { factors: {}, ratioRing: {} },
  totalMonths: 10,
};
const view = citizenWageAmbitionView(saver, viewState);
ok(view.saving && view.reserveGold > 0, 'saver protects a reserve', view);
ok(view.linesAr.includes('الادخار جزء محمي من ماله نفسه.'),
  'card declares saving is part of his own wealth', view.linesAr);
ok(view.linesAr.includes('مش حساب بنكي مستقل ولا عائد.'),
  'card declares no independent bank account or return', view.linesAr);
ok(segmentsUnder12(view.linesAr), 'all wage/saving card segments under 12 words',
  view.linesAr.filter((l) => !segmentsUnder12([l])));
ok(readFileSync('src/components/CitizenCard.tsx', 'utf8')
  .includes('className="leading-snug whitespace-pre-line">{line}'),
  'CitizenCard preserves wage line breaks');

// Execution 1b: crown arrears are one aggregate pool on the face.
const fresh = createFreshGameState(1_700_000_000_000);
const arrearsState = { ...fresh, arrears: 50 } as GameState;
const arrears = satisfactionReasons(arrearsState).find((r) => r.id === 'arrears');
ok(Boolean(arrears), 'arrears reason present', satisfactionReasons(arrearsState).map((r) => r.id));
ok(arrears?.reasonAr.includes('دي متأخرات المملكة كلها مجمعة.') ?? false,
  'face declares crown arrears are one aggregate pool', arrears?.reasonAr);
ok(arrears?.reasonAr.includes('مش دين مسجل لكل عامل لوحده.') ?? false,
  'face declares no recorded debt per worker', arrears?.reasonAr);
ok(segmentsUnder12((arrears?.reasonAr ?? '').split('\n')),
  'arrears face segments under 12 words', arrears?.reasonAr);

// Execution 2: evasion only with the optional politics substrate.
const owner = {
  ...saver, id: 10, wealth: 1000,
  royalMemory: recordRoyalAct(undefined, 10, 'take_suffered', 500),
} as Citizen;
const worker = {
  ...saver, id: 11, wealth: 0, jobCubeId: 7, employerId: 10,
  jobThemeId: 'shop', jobSlot: 0,
} as Citizen;
const ad = {
  id: 'a1', ownerId: 10, cubeId: 7, themeId: 'shop', wage: 100,
  filledBy: 11, unpaidWage: 0,
} as PrivateAd;
const base = {
  citizens: [owner, worker], privateAds: [ad], totalMonths: 10,
  taxPolicy: { mode: 'take', percent: 50 } as GameState['taxPolicy'],
  cadence: 'monthlyAdvance' as const,
};
const off = runPrivatePayroll({ ...base, politicsEnabled: false });
ok(off.taxEvadedSilver === 0 && off.taxWithheldSilver === 5000,
  'politics off: no evasion, all withheld remitted', off);
const on = runPrivatePayroll({ ...base, politicsEnabled: true });
ok(on.taxEvadedSilver > 0 && on.taxWithheldSilver < 5000,
  'politics on: owner pockets part of withheld tax', on);
ok(on.taxEvadedSilver + on.taxWithheldSilver === 5000,
  'evaded + remitted equals withheld', on);

// Face: tax policy card declares the conditional evasion limit.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
for (const line of [
  'اللي يوصل الخزنة هو المحصّل فعلًا.',
  'تهرب صاحب المشروع مش دايمًا مفعّل.',
  'بيظهر بس مع نظام سياسي اختياري.',
  'وتقرير الشهر مش بيبينه كاملًا.',
]) ok(inspector.includes(line), `tax face declares: ${line}`);
ok(!inspector.includes('وبعدها بتروح للخزنة.'),
  'tax face no longer promises all withheld reaches treasury');
for (const line of [
  'اللي يوصل الخزنة هو المحصّل فعلًا.',
  'تهرب صاحب المشروع مش دايمًا مفعّل.',
  'بيظهر بس مع نظام سياسي اختياري.',
  'وتقرير الشهر مش بيبينه كاملًا.',
]) ok(wordCount(line) < 12, `tax line under 12 words: ${line}`);

if (failures) { console.error(`v3928: ${failures} failure(s)`); process.exit(1); }
console.log('v3928: all ok');
