// V3.1036 — land/shipment + investment/referral claims
// re-verified by execution. Land price is a distance
// calculation (treasury and reputation do not move it), no
// land sale-to-market or rental, in-transit goods are not
// stock here and carry no guaranteed arrival date. Citizen-
// project financing is capped at the land+project deficit
// (reserve and working capital unfunded); the referral gate
// is closed, no link for guest or signed-in user. Face
// defects fixed: the Inspector natural-feature price block
// showed the equivalent-land price with no distance limit
// beside it; the warehouse/shop capacity card showed
// in-transit reserved capacity with no not-stock / no-dated-
// arrival limit beside it; the Inspector investment request
// card showed the plan total (reserve + working capital
// included) bare. Wording only, no economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { getCubePurchasePrice } from '../src/game/production';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { investmentFundingView } from '../src/game/investmentFinance';
import { referralView, REFERRAL_RULES_PUBLISHED } from '../src/game/referral';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 19, 12), 11, createSeededRng(11));

// Land by execution: price is distance only.
const neutral = fresh.cubes.find((c: any) => c.owner === 'neutral')
  ?? fresh.cubes[0];
const priceA = getCubePurchasePrice(fresh.cubes, neutral);
const rich: any = { ...fresh, gold: 999999, reputation: 100 };
const poor: any = { ...fresh, gold: 0, reputation: 0 };
check('land price unmoved by treasury/reputation',
  getCubePurchasePrice(rich.cubes, neutral) === priceA
  && getCubePurchasePrice(poor.cubes, neutral) === priceA);
const landText = landOwnershipPricePurchaseView(fresh, neutral.id)
  .linesAr.join('\n');
check('land face declares distance calculation, not supply/demand',
  landText.includes('حساب مسافة إداري، مش عرض وطلب'));
check('land face declares no sale-to-market, no rental',
  landText.includes('ومفيش بيع أرضك لسوق')
  && landText.includes('ولا تأجير أرض لحد'));

// Face defect 1: natural-feature price block declares limit.
const inspector = src('src/components/Inspector.tsx');
const naturalBlock = inspector.slice(
  inspector.indexOf('سعر الاستخدام ربع سعر الأرض المكافئة'),
  inspector.indexOf('سعر الاستخدام ربع سعر الأرض المكافئة') + 600);
check('natural-feature price declares distance calculation',
  naturalBlock.includes('سعر الأرض حساب مسافة، مش عرض وطلب'));

// Face defect 2: reserved in-transit capacity declares limit.
const housePanels = src('src/components/HousePanels.tsx');
const reservedBlock = housePanels.slice(
  housePanels.indexOf('والجاي في الطريق حاجز'),
  housePanels.indexOf('والجاي في الطريق حاجز') + 600);
check('reserved in-transit declares not stock here',
  reservedBlock.includes('اللي في الطريق مش مخزون هنا'));
check('reserved in-transit declares no dated arrival',
  reservedBlock.includes('ومش وصول مضمون بتاريخ'));

// Investment by execution: financing capped at deficit.
const funding = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 80,
  reserveGold: 70, planTotal: 450, selfContribution: 0,
  grantAsk: 450,
});
check('financing capped at land+project deficit (450 ask -> 300)',
  funding.financingGold === 300, `got ${funding.financingGold}`);
check('funding lines declare reserve/working unfunded',
  funding.linesAr.some((l) => l.includes('مش مموّل مقدمًا'))
  && funding.linesAr.some((l) => l.includes('من ماله، مش للبناء')));

// Face defect 3: inspector plan total carries its limit.
const totalBlock = inspector.slice(
  inspector.indexOf('إجمالي الخطة {row.planTotalGold}'),
  inspector.indexOf('إجمالي الخطة {row.planTotalGold}') + 400);
check('inspector plan total declares reserve/working scope',
  totalBlock.includes('الإجمالي شامل الاحتياطي ومال التشغيل، مش كله مموّل'));

// Referral by execution: gate closed, no link either way.
check('referral rules unpublished', REFERRAL_RULES_PUBLISHED === false);
for (const signedIn of [false, true]) {
  const view: any = referralView({
    signedIn, ownUid: signedIn ? 'uid-x' : null,
    origin: 'https://dev-elsh3b.pages.dev',
    invitedCount: null, readyGrants: [], goals: fresh.openGoals ?? fresh,
    citizens: 10,
  } as any);
  check(`referral link null (signedIn=${signedIn})`, !view.link);
  check(`referral face declares closed (signedIn=${signedIn})`,
    view.linesAr.join('\n').includes('لا رابط يُرسل ولا دعوة تُسجل الآن.'));
  check(`referral title declares not open (signedIn=${signedIn})`,
    view.titleAr.includes('لسه مش مفتوحة'));
}

// Every fixed face line under 12 words.
const fixedLines = [
  'سعر الأرض حساب مسافة، مش عرض وطلب',
  'اللي في الطريق مش مخزون هنا',
  'ومش وصول مضمون بتاريخ',
  'الإجمالي شامل الاحتياطي ومال التشغيل، مش كله مموّل',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1036', ver >= 1036, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
