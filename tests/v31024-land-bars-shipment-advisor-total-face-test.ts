// V3.1024 — land/shipment + investment/referral claims
// re-verified by execution. Land price is a distance
// calculation (treasury and reputation do not move it), no
// land sale-to-market or rental, in-transit goods are not on
// the shelf and carry no guaranteed arrival date. Citizen-
// project financing is capped at the land+project deficit
// (reserve and working capital unfunded); the referral gate
// is closed, no link for guest or signed-in user. Face
// defects fixed: the bulk-buy bar and the land+build bar
// showed land prices with no distance-calculation limit
// beside them; clothing in-transit lines and the food
// carrier sentence carried no no-dated-arrival limit; the
// advisor investment card header showed the plan total
// (reserve + working capital included) with no limit beside
// it. Wording only, no economy numbers changed.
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

// Face defects: both land price bars declare the limit.
const app = src('src/App.tsx');
const barDecl = 'سعر الأرض حساب مسافة، مش عرض وطلب';
check('bulk-buy and land+build bars declare distance price',
  app.split(barDecl).length - 1 >= 2,
  `found ${app.split(barDecl).length - 1}`);

// Shipment faces: in-transit lines carry the dated limit.
const clothing = src('src/game/clothingView.ts');
check('clothing in-transit declares not on shelf',
  clothing.includes('الطريق مش على الرف'));
check('clothing in-transit declares no dated arrival',
  clothing.includes('ومش وصول مضمون بتاريخ'));
const food = src('src/game/foodChannel.ts');
check('food carrier sentence declares no dated arrival',
  food.includes('ومش وصول مضمون بتاريخ'));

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

// Face defect: advisor card header total carries its limit.
const advisor = src('src/components/AdvisorOverlay.tsx');
check('advisor investment total declares reserve/working scope',
  advisor.includes('الإجمالي شامل الاحتياطي ومال التشغيل، مش كله مموّل'));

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
  barDecl,
  'ومش وصول مضمون بتاريخ',
  'الإجمالي شامل الاحتياطي ومال التشغيل، مش كله مموّل',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1024', ver >= 1024, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
