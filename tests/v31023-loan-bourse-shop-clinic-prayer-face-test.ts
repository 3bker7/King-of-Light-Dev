// V3.1023 — loan/bourse + shop/clinic/prayer claims verified
// by execution. Qard hasan is paid from People's Palace gold,
// People's Bank gold unmoved; world bourse is last saved price
// only. Shop without a working seller is not a point of sale;
// medicine is clinic stock, no named pharmacy; prayer times
// are a fixed monthly table, Maghrib at game sunset 1080.
// Face defects fixed: away-report loan lines named no source;
// shop/clothing building cards promised selling with no seller
// limit beside them; mosque card named prayer with no
// approximate-times limit beside it. Wording only.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { executeTakeLoan, isEligibleCollateralCube } from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { getBuildingInfo } from '../src/game/buildingInfo';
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

// Loan execution: palace pays, bank gold does not move.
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

// World bourse: last saved price only, declared.
const world = boursePriceDealSourceView(fresh, true);
check('world bourse declares last saved price only',
  world.linesAr.includes('المعروض: آخر سعر عالم محفوظ.') &&
  world.linesAr.includes('ومش بتحرك سعر العالم.'),
  world.linesAr.join(' | '));

// Away report loan lines must name the palace source.
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
check('away loan paid line names palace',
  away.includes('أقساط قرض حسن لقصر الشعب دُفعت أثناء غيابك'));
check('away loan deferred line names palace',
  away.includes('أقساط قرض حسن لقصر الشعب مؤجلة أثناء غيابك'));
check('away report never names bank as loan source',
  !away.includes('قرض حسن من بنك الشعب') &&
  !away.includes('أقساط قرض حسن لبنك الشعب'));

// Shop/clinic faces: seller limit and clinic-stock limit.
const shop = getBuildingInfo('shop')!;
check('shop card declares working seller only',
  (shop.difference ?? '').includes('ببائع شغال بس'),
  shop.difference ?? '');
const clothing = getBuildingInfo('clothing_shop')!;
check('clothing card declares working seller only',
  (clothing.difference ?? '').includes('ببائع شغال بس'),
  clothing.difference ?? '');
const clinic = getBuildingInfo('clinic')!;
check('clinic card declares medicine is clinic stock',
  clinic.kingdomEffects.some((l) =>
    l.includes('الدواء مخزون عيادة، مش رف محل')));
const clinicView = readFileSync('src/game/clinicShopView.ts', 'utf8');
check('shop view declares no seller means no buying now',
  clinicView.includes('رف مليان من غير بائع') &&
  clinicView.includes('مفيش صيدلية مسماة'));

// Prayer execution: fixed table, Maghrib at sunset 1080.
const times = getPrayerTimesForDay(1);
check('five prayers by execution', times.length === 5);
check('maghrib fixed at game sunset 1080 by execution',
  times.find((t) => t.key === 'maghrib')?.minute === 1080);
const mosque = getBuildingInfo('mosque')!;
check('mosque card declares approximate kingdom times',
  (mosque.difference ?? '').includes('مواقيت المملكة تقريبية، مش شرعية دقيقة'),
  mosque.difference ?? '');

// Every fixed face line under 12 words.
const fixedLines = [
  'أقساط قرض حسن لقصر الشعب دُفعت أثناء غيابك',
  'أقساط قرض حسن لقصر الشعب مؤجلة أثناء غيابك',
  ...(shop.difference ?? '').split('\n'),
  ...(clothing.difference ?? '').split('\n'),
  ...(mosque.difference ?? '').split('\n'),
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12),
  fixedLines.filter((l) => words(l) >= 12).join(' | '));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1023', !!ver && Number(ver[1]) >= 1023, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
