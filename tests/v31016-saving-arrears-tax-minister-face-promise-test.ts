// V3.1016 — saving/arrears + tax/minister face promises
// re-verified by execution. Saving is a protected reserve
// inside the citizen's own wealth (no separate bank account,
// no return) and crown arrears are one aggregate pool, never
// a per-worker debt record. Wage tax withholds from the wage
// only and only collected tax reaches the treasury; minister
// is plan only. But several arrears numbers stood with no
// aggregate declaration beside them (advisor lines, absence
// report, payroll warning, defection reason), the palace
// tax chip/buttons named a bare «ضريبة», and the shop ledger
// named a bare «ضريبة» although its tax is collected-only
// project tax. No economy numbers changed, no Firebase.
import { readFileSync } from 'node:fs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { applyWageTaxTransform, taxCollectionView } from '../src/game/taxPolicy';
import { ministerStatusView } from '../src/game/minister';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Saving execution: reserve protected inside own wealth.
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
const saverView = citizenWageAmbitionView(saver, viewState);
check('saver protects a reserve inside own wealth',
  saverView.saving && saverView.reserveGold > 0 &&
  saverView.reserveGold < saver.wealth);
check('face declares no separate account or return',
  saverView.linesAr.includes('الادخار جزء محمي من ماله نفسه.') &&
  saverView.linesAr.includes('مش حساب بنكي مستقل ولا عائد.'));

// Arrears faces: every crown arrears number declares aggregate.
const advisor = src('src/game/advisor.ts');
check('advisor arrears lines declare aggregate',
  advisor.includes('متأخرات رواتب مجمعة ${input.arrears} ذهب تخفض الرضا شهريًا.') &&
  advisor.includes('متأخرات رواتب مجمعة ${input.arrears} ذهب — تتسوى مع الرواتب.') &&
  advisor.includes('متأخرات أجور مجمعة ${input.arrears} ذهب تمنع الاستصناع.') &&
  !advisor.includes('متأخرات رواتب ${input.arrears} ذهب تخفض') &&
  !advisor.includes('متأخرات رواتب ${input.arrears} ذهب — تتسوى') &&
  !advisor.includes('متأخرات أجور ${input.arrears} ذهب تمنع'));
const absence = src('src/game/absenceView.ts');
check('absence arrears lines declare aggregate',
  absence.includes('صافي متأخرات الرواتب المجمعة زاد') &&
  absence.includes('صافي متأخرات الرواتب المجمعة نقص') &&
  absence.includes('صافي متأخرات الرواتب المجمعة ما اتغيرش') &&
  absence.includes('متأخرات رواتب مجمعة زادت') &&
  !absence.includes('صافي متأخرات الرواتب زاد') &&
  !absence.includes('متأخرات رواتب زادت'));
const away = src('src/components/AwayReport.tsx');
check('away banner arrears declares aggregate',
  away.includes('صافي متأخرات الرواتب المجمعة زاد أثناء غيابك') &&
  away.includes('متأخرات رواتب مجمعة أثناء غيابك') &&
  !away.includes('صافي متأخرات الرواتب زاد أثناء غيابك'));
const gameState = src('src/game/gameState.ts');
check('payroll warning declares aggregate arrears',
  gameState.includes('متأخرات مجمعة ${nextArrears} ذهب') &&
  !gameState.includes('الرواتب — متأخرات ${nextArrears}'));
const defection = src('src/game/defection.ts');
check('defection reason declares aggregate arrears',
  defection.includes('متأخرات رواتب الملك المجمعة') &&
  !defection.includes('متأخرات رواتب الملك (${'));

// Tax execution: wage-only withholding, collected short of due.
const taxed = applyWageTaxTransform(100, { mode: 'take', percent: 10 });
check('wage tax withholds from wage exactly',
  taxed.credit === 90 && taxed.withheld === 10 && taxed.bonus === 0);
check('zero wage withholds zero at any percent',
  applyWageTaxTransform(0, { mode: 'take', percent: 50 }).withheld === 0);
const view = taxCollectionView([
  { cubeId: 'a', themeId: 'x', employees: 1, dueGold: 10, compliantDueGold: 8, collectedGold: 5, reserveGold: 0 },
] as never);
check('project tax collected falls short of due',
  view.complianceShortfallGold === 2 && view.reserveShortfallGold === 3);

// Tax faces: palace chip/buttons name salary tax; shop ledger
// names collected project tax.
const inspector = src('src/components/Inspector.tsx');
check('palace tax chip names salary tax and grant',
  inspector.includes('`ضريبة مرتبات ${state.taxPolicy.percent}%`') &&
  inspector.includes('`منحة مرتبات ${state.taxPolicy.percent}%`') &&
  !inspector.includes('`ضريبة ${state.taxPolicy.percent}%`'));
check('palace tax buttons name salary tax and grant',
  inspector.includes("label: 'ضريبة مرتبات'") &&
  inspector.includes("label: 'منحة مرتبات'") &&
  !inspector.includes("label: 'ضريبة' }"));
check('face declares only collected reaches treasury',
  inspector.includes('اللي يوصل الخزنة هو المحصّل فعلًا.'));
const housePanels = src('src/components/HousePanels.tsx');
check('shop ledger names collected project tax',
  housePanels.includes('ضريبة مشروع محصّلة {formatGoldAmountAr(l.tax)}') &&
  !housePanels.includes('· ضريبة {formatGoldAmountAr(l.tax)}'));
const houses = src('src/game/houses.ts');
check('shop ledger source names collected project tax',
  houses.includes('وصيانة وضريبة مشروع محصّلة.') &&
  !houses.includes('وصيانة وضريبة.'));

// Minister execution: forged save appoints nobody.
const minister = ministerStatusView({ minister: { name: 'x', budget: 999 } });
check('forged minister appoints nobody, no budget, no decisions',
  minister.implemented === false && minister.appointed === false &&
  minister.budgetGold === null && minister.decisionsMade === 0);
check('minister face declares absence under 12 words',
  minister.linesAr.includes('مفيش وزير معيّن، ومفيش زر تعيين أو عزل.') &&
  minister.linesAr.includes('مفيش ميزانية وزير ولا أجر ولا رسم.') &&
  minister.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1016', !!ver && Number(ver[1]) >= 1016, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
