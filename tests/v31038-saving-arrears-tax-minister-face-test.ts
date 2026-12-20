// V3.1038 — saving/arrears + tax/minister face promises
// re-verified by execution. Saving is a protected reserve
// inside the citizen's own wealth (no separate bank account,
// no return) and crown arrears are one aggregate pool, never
// a per-worker debt record. Wage tax withholds from the wage
// only, only collected tax reaches the treasury, and the
// minister is plan only. Face defects fixed: the bank
// istisna arrears number, the decision-chain arrears number
// and the justice-stop arrears reason stood with no aggregate
// declaration; the advisor fiscal heading and the bare
// «بلا ضريبة أو منحة» labels read as a comprehensive tax
// switch. No economy numbers changed, no Firebase publishing.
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
const bank = src('src/components/BankOverlay.tsx');
check('bank istisna arrears number declares aggregate',
  bank.includes('عليك أجور متأخرة مجمعة ${state.arrears} ذهب') &&
  !bank.includes('عليك أجور متأخرة ${state.arrears} ذهب'));
const audit = src('src/game/integrationAudit.ts');
check('decision chain arrears declares aggregate',
  audit.includes('ومتأخرات مجمعة ${formatSilverAr(m.arrearsSilver)}') &&
  !audit.includes('ومتأخرات ${m.arrearsGold} ذهب'));
const identity = src('src/game/kingdomIdentity.ts');
check('justice stop arrears reason declares aggregate',
  identity.includes("'متأخرات أجور مجمعة قائمة'") &&
  !identity.includes("'متأخرات أجور قائمة'"));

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
const advisor = src('src/components/AdvisorOverlay.tsx');
check('advisor fiscal heading and none label name salaries',
  advisor.includes('>السياسة المالية للمرتبات</span>') &&
  advisor.includes("'بلا ضريبة مرتبات أو منحة'") &&
  !advisor.includes('>السياسة المالية</span>') &&
  !advisor.includes("'بلا ضريبة أو منحة'"));
const inspector = src('src/components/Inspector.tsx');
check('inspector none labels and apply button name salaries',
  inspector.includes("'بلا ضريبة مرتبات أو منحة'") &&
  inspector.includes("label: 'بلا ضريبة مرتبات أو منحة'") &&
  inspector.includes('اعتماد سياسة المرتبات') &&
  !inspector.includes("'بلا ضريبة أو منحة'") &&
  !inspector.includes('اعتماد السياسة المالية'));
check('collected-only limit still declared beside policy',
  inspector.includes('اللي يوصل الخزنة هو المحصّل فعلًا.'));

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
  'بلا ضريبة مرتبات أو منحة',
  'السياسة المالية للمرتبات',
  'متأخرات أجور مجمعة قائمة',
  'اعتماد سياسة المرتبات',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1038', !!ver && Number(ver[1]) >= 1038, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
