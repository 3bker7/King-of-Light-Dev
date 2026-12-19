// V3.947 — taxes/grants + minister claims verified by
// execution: wage withholding is on the wage only, grants are
// treasury money tapering to zero for the rich, project tax
// splits uncollected into compliance vs protected reserve —
// no face promises a comprehensive wealth tax or that all
// withheld reaches the treasury (declared V3.928). Minister is
// plan only (declared V3.929): forged save appoints nobody.
// Face defect: Inspector rendered taxCollectionView lines
// without whitespace-pre-line, swallowing explicit breaks and
// assembling segments over the under-12-words law. No economy
// numbers changed.
import { readFileSync } from 'node:fs';
import {
  applyWageTaxTransform,
  taxCollectionView,
  wageGrantTaperFactor,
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
const grantPoor = applyWageTaxTransform(100, { mode: 'grant', percent: 10 }, 1000, 0);
const grantRich = applyWageTaxTransform(100, { mode: 'grant', percent: 10 }, 1000, 500);
const grantCapped = applyWageTaxTransform(100, { mode: 'grant', percent: 10 }, 3, 0);
check('grant pays poor citizen from treasury cap',
  grantPoor.bonus === 10 && grantPoor.credit === 110, JSON.stringify(grantPoor));
check('grant stops for the rich', grantRich.bonus === 0 && wageGrantTaperFactor(420) === 0);
check('grant shrinks to treasury available', grantCapped.bonus === 3);

// Project tax execution: uncollected split compliance vs reserve.
const view = taxCollectionView([
  { cubeId: 1, themeId: 'bakery', employees: 3, dueGold: 14,
    compliancePercent: 50, compliantDueGold: 7, collectedGold: 5,
    uncollectedGold: 9, reserveGold: 100 },
  { cubeId: 2, themeId: 'mill', employees: 1, dueGold: 10,
    compliancePercent: 100, collectedGold: 8,
    uncollectedGold: 2, reserveGold: 50 },
] as never);
check('project tax totals measured',
  view.dueGold === 24 && view.collectedGold === 13 && view.uncollectedGold === 11,
  JSON.stringify(view));
check('compliance shortfall split', view.complianceShortfallGold === 7);
check('reserve shortfall split', view.reserveShortfallGold === 2);
check('old statement split declared unknown', view.unknownSplitGold === 2);
check('face declares reserve never taxed',
  view.linesAr.some((l) => l.includes('محمي ومش بيتفرض عليه ضريبة أبدًا')),
  view.linesAr.join(' | '));
check('face declares uncollected not carried as debt',
  view.linesAr.some((l) => l.includes('مش بيترحّل دين للشهر الجاي')),
  view.linesAr.join(' | '));
const empty = taxCollectionView([]);
check('empty tax face declares no collection',
  empty.linesAr.some((l) => l.includes('فمفيش جباية ولا غير محصّل')),
  empty.linesAr.join(' | '));

// Tax lines: segments under 12, assembled over 12 — rendering
// must preserve the explicit breaks.
const allLines = [...view.linesAr, ...empty.linesAr];
check('tax segments under 12 words', allLines.every(segmentsUnder12),
  allLines.filter((l) => !segmentsUnder12(l)).join(' | '));
check('tax assembled line reaches 12 words',
  allLines.some((l) => words(l) >= 12), allLines.join(' | '));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('Inspector preserves tax-collection line breaks',
  /taxCollectionView\(\s*state\.lastMonthStats\.projectTaxStatements\s*\)\.linesAr\.map\(\(line\) => \(\s*<div key=\{line\} className="whitespace-pre-line">/.test(inspector));

// Wage-tax face: collected-only declared, no wealth-tax promise.
check('face declares only collected reaches treasury',
  inspector.includes('اللي يوصل الخزنة هو المحصّل فعلًا.'));
check('face declares grant from treasury tapering',
  inspector.includes('المنحة من الخزنة فوق المرتب.') &&
    inspector.includes('وبتقف عند الأغنياء تمامًا.'));
check('no comprehensive wealth tax promise',
  !inspector.includes('ضريبة على كل الثروة') &&
    !inspector.includes('كل المخصوم يوصل الخزنة'));

// Minister execution: forged save appoints nobody, no budget.
const minister = ministerStatusView({ minister: { name: 'مزور', budgetGold: 999 } });
check('minister not implemented or appointed',
  !minister.implemented && !minister.appointed &&
    minister.budgetGold === null && minister.decisionsMade === 0,
  JSON.stringify(minister));
check('face declares no appointment or dismissal button',
  minister.linesAr.includes('مفيش وزير معيّن، ومفيش زر تعيين أو عزل.'));
check('face declares no minister budget',
  minister.linesAr.includes('مفيش ميزانية وزير ولا أجر ولا رسم.'));
check('face declares nobody decides for the king',
  minister.linesAr.includes('إنت اللي بتقرر، محدش بالنيابة عنك.'));
check('minister segments under 12 words',
  minister.linesAr.every(segmentsUnder12),
  minister.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 947, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3947 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
