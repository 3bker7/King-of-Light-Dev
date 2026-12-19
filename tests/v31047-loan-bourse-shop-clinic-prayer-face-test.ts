// V3.1047 — loan/bourse + shop/clinic/prayer claims verified
// by execution. Qard hasan is paid from People's Palace gold,
// People's Bank gold unmoved; world bourse is last saved price
// only. A shop without a working seller is not a point of
// sale; medicine is clinic stock, no named pharmacy; prayer
// times fixed monthly table, Maghrib 1080, approximate.
// Face defects fixed: advisor active-loan line named no
// palace source beside it; clothing-shop card's shop line
// promised selling with no seller limit; clothing counter
// called a staffed shop «يبيع فعلًا» even with an empty
// shelf (selling criteria never look at stock).
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { executeTakeLoan, isEligibleCollateralCube } from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { getPrayerTimesForDay } from '../src/game/prayer';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 19, 12), 11, createSeededRng(11));

const elig = fresh.cubes.filter((c: any) =>
  isEligibleCollateralCube(fresh.cubes, c, null, fresh.camp?.cubeId ?? null));
const collSum = elig.reduce(
  (a: number, c: any) => a + getCubePurchasePrice(fresh.cubes, c), 0);
const principal = Math.min(500, collSum);
const palaceBefore = fresh.palaceOfPeople.gold;
const bankBefore = fresh.peoplesBank.gold;
const loanRes = executeTakeLoan(fresh, {
  principal, termMonths: 6, collateralCubeIds: elig.map((c: any) => c.id),
});
check('loan succeeds by execution', loanRes.success, loanRes.errorAr ?? '');
check('palace paid the principal by execution',
  loanRes.state.palaceOfPeople.gold === palaceBefore - principal);
check('people bank gold did not move by execution',
  loanRes.state.peoplesBank.gold === bankBefore);

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
check('advisor active-loan line names palace source',
  advisor.includes('القرض الحسن من قصر الشعب: المسدّد') &&
  !advisor.includes('القرض الحسن القائم: المسدّد'));

const world = boursePriceDealSourceView(fresh, true);
check('world bourse declares last saved price only',
  world.linesAr.includes('المعروض: آخر سعر عالم محفوظ.') &&
  world.linesAr.includes('ومش بتحرك سعر العالم.'),
  world.linesAr.join(' | '));

const clothingCard = getBuildingInfo('clothing_shop')!;
check('clothing card shop line declares working seller only',
  (clothingCard.difference ?? '').split('\n').some((l) =>
    l.includes('يبيع طعام الرف والخبز') && l.includes('ببائع شغال بس')),
  clothingCard.difference ?? '');

const clothingView = citizenClothingPurchaseWearView(fresh as never);
check('clothing counter names staffed, not actually selling',
  clothingView.linesAr.some((l) => l.startsWith('مشغّل ببائع للشهر')) &&
  !clothingView.linesAr.some((l) => l.includes('يبيع فعلًا')),
  clothingView.linesAr.join(' | '));
check('clothing counter declares empty shelf does not sell',
  clothingView.linesAr.includes('الرف الفاضي مش بيبيع'),
  clothingView.linesAr.join(' | '));
const clothingSrc = readFileSync('src/game/clothingView.ts', 'utf8');
check('this-shop label names staffed, not selling',
  clothingSrc.includes("'المحل ده مشغّل ببائع'") &&
  !clothingSrc.includes("'المحل ده بيبيع'"));

const clinic = getBuildingInfo('clinic')!;
check('clinic card declares medicine is clinic stock',
  clinic.kingdomEffects.some((l) =>
    l.includes('الدواء مخزون عيادة، مش رف محل')));
const clinicView = readFileSync('src/game/clinicShopView.ts', 'utf8');
check('shop view declares no seller means no buying now',
  clinicView.includes('رف مليان من غير بائع') &&
  clinicView.includes('مفيش صيدلية مسماة'));

const times = getPrayerTimesForDay(1);
check('five prayers by execution', times.length === 5);
check('maghrib fixed at game sunset 1080 by execution',
  times.find((t) => t.key === 'maghrib')?.minute === 1080);
const mosque = getBuildingInfo('mosque')!;
check('mosque card declares approximate kingdom times',
  (mosque.difference ?? '').includes('مواقيت المملكة تقريبية، مش شرعية دقيقة'),
  mosque.difference ?? '');

const fixedLines = [
  ...(clothingCard.difference ?? '').split('\n'),
  ...clothingView.linesAr.filter((l) =>
    l.startsWith('مشغّل ببائع') || l.includes('الرف الفاضي')),
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12),
  fixedLines.filter((l) => words(l) >= 12).join(' | '));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1047', !!ver && Number(ver[1]) >= 1047, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
