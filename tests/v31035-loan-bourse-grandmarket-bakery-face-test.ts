// V3.1035 — loan/bourse + shop/clinic/prayer claims verified
// by execution. Qard hasan is paid from People's Palace gold,
// People's Bank gold unmoved; world bourse is last saved price
// only. Shop/grand-market/bakery without a working seller is
// not a point of sale; medicine is clinic stock, no named
// pharmacy; prayer times fixed monthly table, Maghrib 1080.
// Face defects fixed: bourse chip and trade-difference line
// named world bourse/today prices with no last-saved limit
// beside them; grand-market, bakery-card and sells-header
// lines promised selling with no seller limit beside them.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { executeTakeLoan, isEligibleCollateralCube } from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { buildingSellsLinesAr, getBuildingInfo } from '../src/game/buildingInfo';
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

const world = boursePriceDealSourceView(fresh, true);
check('world bourse declares last saved price only',
  world.linesAr.includes('المعروض: آخر سعر عالم محفوظ.') &&
  world.linesAr.includes('ومش بتحرك سعر العالم.'),
  world.linesAr.join(' | '));

const boursePanel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
check('bourse chip declares last saved price beside name',
  boursePanel.includes('<span>بورصة العالم — آخر سعر محفوظ</span>'));
const grand = getBuildingInfo('grand_market')!;
check('trade line declares world bourse last saved',
  (grand.difference ?? '').includes(
    'البورصة شاشة أسعار، وبورصة العالم آخر سعر محفوظ.'),
  grand.difference ?? '');
check('grand market card declares working seller only',
  (grand.difference ?? '').includes('ببائع شغال بس'),
  grand.difference ?? '');
const bakery = getBuildingInfo('bakery')!;
check('bakery card shop line declares working seller only',
  (bakery.difference ?? '').split('\n').some((l) =>
    l.includes('يبيع طعام الرف والخبز') && l.includes('ببائع شغال بس')),
  bakery.difference ?? '');
const shop = getBuildingInfo('shop')!;
check('shop card bakery line declares working seller only',
  (shop.difference ?? '').split('\n').some((l) =>
    l.includes('يصنع الخبز ويبيعه') && l.includes('ببائع شغال بس')),
  shop.difference ?? '');
check('sells header declares working seller only',
  buildingSellsLinesAr(['bread'])[0] ===
    'يبيع للمواطنين ببائع شغال بس:',
  buildingSellsLinesAr(['bread']).join(' | '));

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
  'بورصة العالم — آخر سعر محفوظ',
  ...(grand.difference ?? '').split('\n'),
  ...(bakery.difference ?? '').split('\n'),
  ...(shop.difference ?? '').split('\n'),
  buildingSellsLinesAr(['bread'])[0],
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12),
  fixedLines.filter((l) => words(l) >= 12).join(' | '));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1035', !!ver && Number(ver[1]) >= 1035, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
