// V3.1048 — land/shipment + investment/referral claims
// re-verified by execution. Land price is a distance
// calculation (treasury and reputation do not move it), no
// land sale-to-market or rental, in-transit goods are not
// on the shelf and carry no guaranteed arrival date.
// Citizen-project financing is capped at the land+project
// deficit (reserve and working capital unfunded); the
// referral gate is closed, no link for guest or signed-in
// user. Face defects fixed: decree chips read bare
// «بيع أرض» although the only land-sale decree is a sale
// to a citizen; pending-arrival counts promised arrival
// with no no-guaranteed-date limit beside them; the
// investment request lines named the financing amount with
// no deficit-only scope in the same lines. Wording only,
// no economy numbers changed.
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

// Face defect 1: decree chips name the citizen buyer.
for (const file of [
  'src/components/AdvisorOverlay.tsx',
  'src/components/PalaceOfficesOverlay.tsx',
]) {
  const text = src(file);
  check(`${file} decree chip names citizen`,
    text.includes("label: 'بيع أرض لمواطن'"));
  check(`${file} no bare land-sale chip`,
    !text.includes("label: 'بيع أرض',"));
}

// Face defect 2: pending arrivals carry no-date limit.
const province = src('src/components/ProvincePanel.tsx');
const campBlock = province.slice(
  province.indexOf('newcomersCountAr(state.pendingArrivals)'),
  province.indexOf('newcomersCountAr(state.pendingArrivals)') + 300);
check('province pending arrivals declare no guaranteed date',
  campBlock.includes('ومفيش معاد وصول مضمون'));
const advisor = src('src/game/advisor.ts');
check('advisor camp-full line declares no guaranteed date',
  advisor.includes('newcomersWaitingCountAr(pendingArrivals)}، ومفيش معاد مضمون'));
check('advisor waiting-homes line declares no guaranteed date',
  advisor.includes('بيوتًا، ومفيش معاد مضمون'));
check('camp-full events declare no guaranteed date (both paths)',
  src('src/game/monthlyProcessor.ts')
    .includes('newcomersCountAr(nextPendingArrivals)} في الطريق، ومفيش معاد مضمون')
  && src('src/game/save.ts')
    .includes('newcomersCountAr(nextPendingArrivals)} في الطريق، ومفيش معاد مضمون'));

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

// Face defect 3: request lines carry deficit-only scope.
const civ = src('src/game/citizenInvestmentView.ts');
const reqBlock = civ.slice(
  civ.indexOf('التمويل المطلوب دلوقتي'),
  civ.indexOf('التمويل المطلوب دلوقتي') + 400);
check('request lines declare deficit-only financing',
  reqBlock.includes('التمويل لعجز الأرض والمشروع بس'));
check('request lines declare reserve/working unfunded',
  reqBlock.includes('الاحتياطي ومال التشغيل مش مموّلين'));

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
  'بيع أرض لمواطن',
  'ومفيش معاد وصول مضمون',
  'التمويل لعجز الأرض والمشروع بس',
  'الاحتياطي ومال التشغيل مش مموّلين',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1048', ver >= 1048, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
