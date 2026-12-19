// V3.1051 — saving/arrears + tax/minister face promises
// re-verified by execution. Saving is a protected reserve
// inside the citizen's own wealth (no separate bank account,
// no return) and arrears are aggregate pools, never a
// per-worker debt record. Wage tax withholds from the wage
// only, only collected project tax is the shown business-tax
// total, and the minister is plan only. Face defects fixed:
// the absence private-arrears delta and the arrears-settlement
// ledger label stood with no aggregate declaration; the
// inspector and away-report business-tax totals (collected
// only by execution) were bare «ضرائب الأعمال» with no
// collected limit beside them; the memo withheld-tax lines
// were bare «ضرائب محتجزة» readable as a comprehensive tax.
// No economy numbers changed, no Firebase publishing.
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

// Arrears defects: private delta and settlement label aggregate.
const absence = src('src/game/absenceView.ts');
check('absence private arrears delta declares aggregate',
  absence.includes('متأخرات أصحاب المشاريع الخاصة المجمعة زادت') &&
  absence.includes('متأخرات أصحاب المشاريع الخاصة المجمعة نقصت') &&
  !absence.includes('متأخرات أصحاب المشاريع الخاصة زادت') &&
  !absence.includes('متأخرات أصحاب المشاريع الخاصة نقصت'));
const settlement = src('src/game/wageSettlement.ts');
check('arrears settlement ledger label declares aggregate',
  settlement.includes("'تسوية متأخرات رواتب مجمعة'") &&
  !settlement.includes("'تسوية متأخرات رواتب')"));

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

// Business-tax totals are collected only; face must say so.
const inspector = src('src/components/Inspector.tsx');
check('inspector business tax row names collected project tax',
  inspector.includes('ضريبة مشاريع محصّلة الشهر الماضي') &&
  !inspector.includes('ضرائب الأعمال الخاصة الشهر الماضي'));
const away = src('src/components/AwayReport.tsx');
check('away business tax total names collected project tax',
  away.includes('وضريبة المشاريع المحصّلة') &&
  !away.includes('وضرائب الأعمال'));
const advisor = src('src/components/AdvisorOverlay.tsx');
check('memo withheld tax lines name salary tax',
  advisor.includes('ضريبة مرتبات محتجزة') &&
  inspector.includes('ضريبة مرتبات محتجزة') &&
  !advisor.includes('ضرائب محتجزة') &&
  !inspector.includes('ضرائب محتجزة'));

// Minister execution: forged save appoints nobody.
const minister = ministerStatusView({ minister: { name: 'x', budget: 999 } });
check('forged minister appoints nobody, no budget, no decisions',
  minister.implemented === false && minister.appointed === false &&
  minister.budgetGold === null && minister.decisionsMade === 0);
check('minister face declares absence under 12 words',
  minister.linesAr.includes('مفيش وزير معيّن، ومفيش زر تعيين أو عزل.') &&
  minister.linesAr.includes('مفيش ميزانية وزير ولا أجر ولا رسم.') &&
  minister.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)));

const fixedLines = [
  'ضريبة مشاريع محصّلة الشهر الماضي',
  'تسوية متأخرات رواتب مجمعة',
  'ضريبة مرتبات محتجزة',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1051', !!ver && Number(ver[1]) >= 1051, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
