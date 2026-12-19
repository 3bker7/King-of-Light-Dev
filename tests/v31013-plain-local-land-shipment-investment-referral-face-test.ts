// V3.1013 — Instinct plain-language priority + land/shipment
// and investment/referral claims re-verified by execution.
// «محلي»/«إثبات»/«موثّق» on the player's face become plain
// «على جهازك»/«تأكيد» wording with the meaning still declared.
// Land price is an administrative distance calculation (treasury
// and reputation do not move it), no land sale-to-market or
// rental action exists, in-transit goods are not destination
// stock. Citizen-project financing is capped at the land+project
// deficit (reserve and working capital unfunded); the referral
// gate is closed, no link for guest or signed-in user. Face
// defects fixed: the advisor request-facts card listed working
// capital + reserve + financing with no unfunded limit beside
// the numbers, and the material-chain pulse listed in-transit
// units with no not-stock / no-dated-arrival limit beside them.
// No economy numbers changed, no Firebase publishing.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { getCubePurchasePrice } from '../src/game/production';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { investmentFundingView } from '../src/game/investmentFinance';
import { investmentRequestFactsLinesAr } from '../src/game/citizenInvestmentView';
import { referralView, REFERRAL_RULES_PUBLISHED } from '../src/game/referral';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 19, 12), 11, createSeededRng(11));

// Plain language: no technical «محلي/إثبات/موثّق/توثيق» left in
// the goals/objectives/referral/invite player faces.
for (const p of [
  'src/game/openGoals.ts', 'src/components/Objectives.tsx',
  'src/game/referral.ts', 'src/game/inviteView.ts',
]) {
  const t = src(p);
  check(`${p} face free of محلي`, !/محلي/.test(t));
  check(`${p} face free of إثبات`, !/إثبات/.test(t));
  check(`${p} face free of موثّق/توثيق`, !/موثّق|توثيق/.test(t));
}
const goals = src('src/game/openGoals.ts');
check('login recording declared on-device plainly',
  goals.includes('تسجيل الدخول والساعة على جهازك بس.'));
check('no official-confirmation limit declared plainly',
  goals.includes('مش تأكيد رسمي لحضورك.'));
check('claim record declared on-device plainly',
  goals.includes('سجل الاستلام في حفظك على جهازك.'));
check('objectives daily header plain',
  src('src/components/Objectives.tsx')
    .includes('أهداف اليوم — الدخول والساعة تسجيل على جهازك.'));

// Land by execution: price is distance only — treasury and
// reputation do not move it; face declares the limits.
const neutral = fresh.cubes.find((c: any) => c.owner === 'neutral')
  ?? fresh.cubes[0];
const priceA = getCubePurchasePrice(fresh.cubes, neutral);
const rich: any = { ...fresh, gold: 999999, reputation: 100 };
const poor: any = { ...fresh, gold: 0, reputation: 0 };
check('land price unmoved by treasury/reputation',
  getCubePurchasePrice(rich.cubes, neutral) === priceA
  && getCubePurchasePrice(poor.cubes, neutral) === priceA);
const landView = landOwnershipPricePurchaseView(fresh, neutral.id);
const landText = landView.linesAr.join('\n');
check('land face declares distance calculation, not supply/demand',
  landText.includes('حساب مسافة إداري، مش عرض وطلب'));
check('land face declares no sale-to-market, no rental',
  landText.includes('ومفيش بيع أرضك لسوق')
  && landText.includes('ولا تأجير أرض لحد'));

// Shipment face: chain pulse in-transit line carries its limit.
const chains = src('src/game/materialChains.ts');
check('chain pulse declares in-transit is not stock here',
  chains.includes('اللي في الطريق مش مخزون هنا'));
check('chain pulse declares no dated arrival promise',
  chains.includes('ومش وصول مضمون بتاريخ'));

// Investment by execution: financing capped at land+project
// deficit even when the request covers reserve + working money.
const funding = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 80,
  reserveGold: 70, planTotal: 450, selfContribution: 0,
  grantAsk: 450,
});
check('financing capped at land+project deficit (450 ask -> 300)',
  funding.financingGold === 300, `got ${funding.financingGold}`);
const facts = investmentRequestFactsLinesAr({
  landPriceGold: 100, projectCostGold: 200, workingCapitalGold: 80,
  reserveGold: 70, purseGold: 10, financingGold: 300,
  treasuryGold: 500,
});
check('request facts declare financing scope beside numbers',
  facts.some((l) => l.includes('التمويل لعجز الأرض والمشروع بس')));
check('request facts declare reserve/working unfunded',
  facts.some((l) => l.includes('الاحتياطي ومال التشغيل مش مموّلين')));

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
}

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1013', ver >= 1013, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
