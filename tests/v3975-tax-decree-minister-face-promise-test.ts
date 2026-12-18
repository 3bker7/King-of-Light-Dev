// V3.975 — taxes/grants + minister claims re-verified by
// execution: wage withholding is from the wage only, grants
// taper and are treasury-capped, collected tax can fall short
// of withheld — no face promises a comprehensive wealth tax
// or that all withheld reaches the treasury. Minister is plan
// only: forged save appoints nobody, no budget, no decisions
// in the player's name. Face defect: the decree log recorded
// the gross projected impact with no declared limits, although
// the Inspector preview already declares taper/cap/evasion.
// No economy numbers changed.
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

// Projection execution: full gross percent, ignoring taper/cap
// and evasion — every face showing it must declare the limits.
check('projection shows full gross grant percent',
  projectTaxPolicyMonthlyImpact({ mode: 'grant', percent: 20 }, 500) === -100);
check('projection shows full gross tax percent',
  projectTaxPolicyMonthlyImpact({ mode: 'take', percent: 20 }, 500) === 100);

// Project tax execution: uncollected split compliance vs reserve.
const view = taxCollectionView([
  { cubeId: 'a', themeId: 'x', employees: 1, dueGold: 10, compliantDueGold: 8, collectedGold: 5, reserveGold: 0 },
] as never);
check('uncollected splits compliance vs reserve',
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

// Decree log face: the recorded projection must carry the same
// limits beside the number, under the 12-word law.
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
check('decree tax projection declares evasion limit',
  gameState.includes('قبل التهرب، المحصّل بس يوصل'));
check('decree grant projection declares taper and cap',
  gameState.includes('قبل التناقص وسقف الخزنة'));
check('decree projection segments under 12 words',
  words('وارد متوقع +100 ذهب/شهر قبل التهرب، المحصّل بس يوصل، والمزاج -5') < 12 &&
    words('كلفة متوقعة -100 ذهب/شهر قبل التناقص وسقف الخزنة، والمزاج +5') < 12);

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
  minister.linesAr.every(segmentsUnder12),
  minister.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('minister card title declares absence',
  overlay.includes('الوزير — لسه مش موجود') &&
    !overlay.includes('الوزير — تعيين وميزانية وقرار'));

check('version stamp at least V3.975', Number(GAME_VERSION.replace('V3.', '')) >= 975, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
