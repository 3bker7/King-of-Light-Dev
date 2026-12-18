// V3.837 — advisor nearest investment candidate: progress, plan and
// blockers were joined into long visual lines past احمد's under-12 law.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  deriveInvestmentOutlook,
  investmentOutlookNearestLinesAr,
} from '../src/game/privateLand';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const fresh: any = createFreshGameState(3);
const saver = {
  ...fresh.citizens[0], id: 777, name: 'مواطن عادي', wealth: 20,
  wageSilver: 0, birthMonth: 30, spouseId: null, jobCubeId: null,
  jobThemeId: null, employerId: null, homeCubeId: null, memories: [],
  skills: { shop: 6 },
  traits: { ...fresh.citizens[0].traits, ambition: 'balanced' },
};
const outlook: any = deriveInvestmentOutlook({
  cubes: fresh.cubes, citizens: [saver], landRequests: [],
  totalMonths: 60, prices: fresh.prices,
});
const nearest = outlook?.nearest;
check('nearest candidate exists', !!nearest, JSON.stringify(outlook));

const lines = nearest ? investmentOutlookNearestLinesAr(nearest) : [];
check('facts are separate lines', lines.length >= 5, JSON.stringify(lines));
check('every fact line under 12 words', lines.every((l: string) => words(l) < 12), JSON.stringify(lines));
check('progress and remaining named', lines.some((l: string) => l.includes('جمع')) && lines.some((l: string) => /ينقصه|بلغها/.test(l)), JSON.stringify(lines));
check('plan parts named separately', lines.some((l: string) => l.includes('الأرض')) && lines.some((l: string) => l.includes('احتياطي')) && lines.some((l: string) => l.includes('تمويل')), JSON.stringify(lines));

const blockerLines = nearest?.blockerLinesAr ?? [];
check('blocker lines exist', blockerLines.length > 0, JSON.stringify(nearest));
check('every blocker line under 12 words', blockerLines.every((l: string) => words(l) < 12), JSON.stringify(blockerLines));
check('blocker text keeps line breaks', !!nearest && nearest.blockerAr === blockerLines.join('\n'), nearest?.blockerAr);

const adv = read('src/components/AdvisorOverlay.tsx');
check('advisor renders nearest fact lines', adv.includes('investmentOutlookNearestLinesAr'));
check('advisor preserves blocker breaks', /whitespace-pre-line[^>]*>\s*\{investmentOutlook\.nearest\.blockerAr\}/.test(adv));
check('old joined fact sentence gone', !adv.includes('ذهب لازم يجمعها بنفسه'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
