// V3.991 — taxes/grants + minister claims re-verified by
// execution: wage withholding is from the wage only (zero wage
// withholds zero), only collected tax reaches the treasury,
// grant tapers and is treasury-capped, preview is gross before
// taper/cap/evasion. Minister is plan only: forged save
// appoints nobody, no budget, no decisions in player's name.
// Face defect: two loading tips promised tax "enriches/fills
// the treasury" absolutely, with no collected-only or
// salary-only limit beside them. No economy numbers changed.
import { readFileSync } from 'node:fs';
import {
  applyWageTaxTransform,
  projectTaxPolicyMonthlyImpact,
  taxCollectionView,
} from '../src/game/taxPolicy';
import { ministerStatusView } from '../src/game/minister';
import { LOADING_TIPS_AR, LOADING_TIP_CATALOG } from '../src/components/bootMilestone';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Wage tax execution: withholding from wage only, exact split;
// zero wage withholds zero — tax alone fills nothing.
const taxed = applyWageTaxTransform(100, { mode: 'take', percent: 10 });
check('wage tax withholds from wage exactly',
  taxed.credit === 90 && taxed.withheld === 10 && taxed.bonus === 0,
  JSON.stringify(taxed));
const noWage = applyWageTaxTransform(0, { mode: 'take', percent: 50 });
check('zero wage withholds zero at any percent',
  noWage.withheld === 0 && noWage.credit === 0, JSON.stringify(noWage));
// Grant execution: treasury-capped, tapers to zero for rich.
check('grant stops for the rich',
  applyWageTaxTransform(100, { mode: 'grant', percent: 10 }, 1000, 500).bonus === 0);
check('grant shrinks to treasury available',
  applyWageTaxTransform(100, { mode: 'grant', percent: 10 }, 3, 0).bonus === 3);
// Preview execution: full gross percent before limits.
check('preview gross before taper cap evasion',
  projectTaxPolicyMonthlyImpact({ mode: 'grant', percent: 20 }, 500) === -100 &&
    projectTaxPolicyMonthlyImpact({ mode: 'take', percent: 20 }, 500) === 100);
// Project tax: collected can fall short of due.
const view = taxCollectionView([
  { cubeId: 'a', themeId: 'x', employees: 1, dueGold: 10, compliantDueGold: 8, collectedGold: 5, reserveGold: 0 },
] as never);
check('collected falls short of due, split declared',
  view.complianceShortfallGold === 2 && view.reserveShortfallGold === 3,
  JSON.stringify(view));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('preview declares grant taper and treasury cap',
  inspector.includes('قبل التناقص وسقف الخزنة.'));
check('preview declares only collected tax arrives',
  inspector.includes('قبل أي تهرب، المحصّل بس يوصل.'));
check('face declares only collected reaches treasury',
  inspector.includes('اللي يوصل الخزنة هو المحصّل فعلًا.'));
check('no comprehensive wealth tax promise',
  !inspector.includes('ضريبة على كل الثروة') &&
    !inspector.includes('كل المخصوم يوصل الخزنة'));

// Loading tips face: no absolute enrich/fill promise; the tax
// tips name salary tax and collected-only beside the claim.
const allTips = [...LOADING_TIPS_AR, ...LOADING_TIP_CATALOG.map((t) => t.text)];
check('no tip promises tax enriches treasury absolutely',
  !allTips.some((t) => t.includes('بتغني الخزنة')));
check('no tip promises tax fills treasury absolutely',
  !allTips.some((t) => t.includes('تملأ الخزنة')));
const taxTips = allTips.filter((t) => t.includes('ضريبة'));
check('every tax tip declares collected-only',
  taxTips.length >= 2 && taxTips.every((t) => t.includes('المحصّل بس يوصل الخزنة')),
  taxTips.join(' | '));
check('tax tips under 12 words',
  taxTips.every((t) => words(t) < 12), taxTips.join(' | '));

// Minister execution: forged save appoints nobody.
const minister = ministerStatusView({ minister: { name: 'x', budget: 999 } });
check('forged minister appoints nobody, no budget, no decisions',
  minister.implemented === false && minister.appointed === false &&
    minister.budgetGold === null && minister.decisionsMade === 0,
  JSON.stringify(minister));
check('face declares no appointment, budget or deputy',
  minister.linesAr.includes('مفيش وزير معيّن، ومفيش زر تعيين أو عزل.') &&
    minister.linesAr.includes('مفيش ميزانية وزير ولا أجر ولا رسم.') &&
    minister.linesAr.includes('إنت اللي بتقرر، محدش بالنيابة عنك.'));
check('minister segments under 12 words',
  minister.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)));
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('minister card title declares absence',
  overlay.includes('الوزير — لسه مش موجود') &&
    !overlay.includes('الوزير — تعيين وميزانية وقرار'));

check('version stamp at least V3.991', Number(GAME_VERSION.replace('V3.', '')) >= 991, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
