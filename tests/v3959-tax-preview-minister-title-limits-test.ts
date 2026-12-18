// V3.959 — taxes/grants + minister claims re-verified by
// execution: wage withholding is on the wage only, grants are
// treasury-capped and taper to zero for the rich, project tax
// splits uncollected into compliance vs protected reserve —
// no face promises a comprehensive wealth tax or that all
// withheld reaches the treasury. Minister is plan only:
// forged save appoints nobody, no budget, no decisions.
// Face defects: (1) the treasury-impact preview showed the
// full gross percent with no declared limits, although the
// grant tapers/caps and collected tax can fall short;
// (2) the minister card title promised appointment, budget
// and decision that do not exist. No economy numbers changed.
import { readFileSync } from 'node:fs';
import {
  applyWageTaxTransform,
  projectTaxPolicyMonthlyImpact,
  taxCollectionView,
} from '../src/game/taxPolicy';
import { ministerStatusView } from '../src/game/minister';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Wage tax execution: withholding from wage only, exact split.
const taxed = applyWageTaxTransform(100, { mode: 'take', percent: 10 });
check('wage tax withholds from wage exactly',
  taxed.credit === 90 && taxed.withheld === 10 && taxed.bonus === 0,
  JSON.stringify(taxed));
// Grant execution: treasury-capped, tapers to zero for rich.
const grantRich = applyWageTaxTransform(100, { mode: 'grant', percent: 10 }, 1000, 500);
const grantCapped = applyWageTaxTransform(100, { mode: 'grant', percent: 10 }, 3, 0);
check('grant stops for the rich', grantRich.bonus === 0);
check('grant shrinks to treasury available', grantCapped.bonus === 3);

// Preview execution: full gross percent, ignoring taper/cap —
// so its face must declare those limits beside the number.
check('preview shows full gross grant percent',
  projectTaxPolicyMonthlyImpact({ mode: 'grant', percent: 20 }, 500) === -100);
check('preview shows full gross tax percent',
  projectTaxPolicyMonthlyImpact({ mode: 'take', percent: 20 }, 500) === 100);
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

// Project tax execution: uncollected split compliance vs reserve.
const view = taxCollectionView([
  { cubeId: 1, themeId: 'bakery', employees: 3, dueGold: 14,
    compliancePercent: 50, compliantDueGold: 7, collectedGold: 5,
    uncollectedGold: 9, reserveGold: 100 },
] as never);
check('project tax split measured',
  view.complianceShortfallGold === 7 && view.reserveShortfallGold === 2,
  JSON.stringify(view));
check('tax segments under 12 words',
  view.linesAr.every(segmentsUnder12), view.linesAr.join(' | '));

// Minister execution: forged save appoints nobody, no budget.
const minister = ministerStatusView({ minister: { name: 'مزور', budgetGold: 999 } });
check('minister not implemented or appointed',
  !minister.implemented && !minister.appointed &&
    minister.budgetGold === null && minister.decisionsMade === 0,
  JSON.stringify(minister));
check('face declares no appointment, budget or deputy',
  minister.linesAr.includes('مفيش وزير معيّن، ومفيش زر تعيين أو عزل.') &&
    minister.linesAr.includes('مفيش ميزانية وزير ولا أجر ولا رسم.') &&
    minister.linesAr.includes('إنت اللي بتقرر، محدش بالنيابة عنك.'));
check('minister segments under 12 words',
  minister.linesAr.every(segmentsUnder12),
  minister.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
// Card title must not promise appointment/budget/decision.
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('minister card title declares absence',
  overlay.includes('الوزير — لسه مش موجود') &&
    !overlay.includes('الوزير — تعيين وميزانية وقرار'));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.959', !!ver && Number(ver[1]) >= 959, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
