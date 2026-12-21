// V3.1026 — saving/arrears + tax/minister face promises
// re-verified by execution. Saving is a protected reserve
// inside the citizen's own wealth (no separate bank account,
// no return) and crown arrears are one aggregate pool, never
// a per-worker debt record. Wage tax withholds from the wage
// only, only collected tax reaches the treasury, project tax
// due is 8 + 2 per actual employee (never 10%), and the
// minister is plan only. Face defects fixed: arrears numbers
// in stars/trust details, istisna line, observatory, extraction
// gate and mizan detector stood with no aggregate declaration;
// the palace tax note named a bare tax; the land-sale decree
// promised a 10% business tax that does not exist; the advisor
// investment-empty line named saving with no own-money limit.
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
const advisorOverlay = src('src/components/AdvisorOverlay.tsx');
check('advisor saving line declares own money',
  advisorOverlay.includes('مفيش طلبات: شغل وادخار من ماله نصف الأرض والمشروع.') &&
  !advisorOverlay.includes('محتاج شغل وادخار نصف الأرض'));

// Arrears faces: every crown arrears number declares aggregate.
const hud = src('src/game/hudDetails.ts');
check('stars stability arrears declares aggregate',
  hud.includes('متأخرات مجمعة ${Math.round(state.arrears)} ذهب تخصم من الثقة') &&
  !hud.includes('`متأخرات ${Math.round(state.arrears)} ذهب تخصم'));
check('trust line arrears declares aggregate',
  hud.includes('المتأخرات المجمعة ${Math.round(state.arrears)} ذهب بتخصم') &&
  !hud.includes('المتأخرات ${Math.round(state.arrears)} ذهب بتخصم'));
check('istisna arrears line declares aggregate',
  hud.includes('ومتأخرات استصناع مجمعة: ${istisnaArrears} ذهب.') &&
  !hud.includes('`ومتأخرات استصناع: ${istisnaArrears} ذهب.`'));
const audit = src('src/game/integrationAudit.ts');
check('observatory and gate arrears declare aggregate',
  audit.includes('متأخرات رواتب مجمعة: ${formatSilverAr(m.arrearsSilver)}') &&
  audit.includes('متأخرات رواتب مجمعة ${formatSilverAr(arrearsSilver)}') &&
  !audit.includes('`متأخرات رواتب: ${m.arrearsGold}') &&
  !audit.includes('مغلقة: متأخرات رواتب ${Math.floor'));
const mizan = src('src/game/mizanDetectors.ts');
check('mizan detector arrears declares aggregate',
  mizan.includes('متأخرات أجور مجمعة ${last.arrearsSilver} فضة قائمة.') &&
  !mizan.includes('`متأخرات أجور ${last.arrearsSilver}'));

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
const monthly = src('src/game/monthlyProcessor.ts');
check('project tax due is 8 plus 2 per employee by execution source',
  monthly.includes('const dueTax = 8 + employees * 2;'));
const gameState = src('src/game/gameState.ts');
check('land decree names real project tax, no 10 percent promise',
  gameState.includes('ضريبة مشروع شهريًا: 8 ذهب + 2 ذهب عن كل موظف') &&
  !gameState.includes('ضريبة أعمال 10%'));
const inspector = src('src/components/Inspector.tsx');
check('palace tax note names salary tax, collected only declared',
  inspector.includes('ضريبة المرتبات تُخصم قبل وصول المرتب.') &&
  !inspector.includes('>الضريبة تُخصم قبل وصول المرتب.<') &&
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
  'ضريبة مشروع شهريًا: 8 ذهب + 2 ذهب عن كل موظف',
  'ضريبة المرتبات تُخصم قبل وصول المرتب.',
  'مفيش طلبات: شغل وادخار من ماله نصف الأرض والمشروع.',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1026', !!ver && Number(ver[1]) >= 1026, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
