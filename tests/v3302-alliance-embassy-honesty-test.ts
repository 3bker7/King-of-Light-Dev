// V3.302 — alliance/embassy honesty: bilateral embassy request,
// approval, hosting and market privilege are real while ACTIVE; a
// collective political alliance and the >3-player goal record do not
// exist. No numbers changed, no political alliance invented.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards, openGoalLines,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  computeEmbassyFee, computeMonthlyEmbassyFeeStep, embassyAllianceView,
  EMBASSY_MAX_PRICE, EMBASSY_MIN_PRICE, getActiveAlliedUids,
} from '../src/net/worldEmbassies';
import { computeSaleSplit } from '../src/net/worldMarket';
import type { EmbassyAgreement } from '../src/net/worldTypes';

let pass = 0, fail = 0;
// V3.1269: the face wraps phrases across display lines; pin the
// same phrases with whitespace flattened so a line wrap alone
// cannot break an assertion (wording itself unchanged).
const flat = (t: string) => t.replace(/\s+/g, ' ');
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.302 (${GAME_VERSION})`);

const ag = (status: EmbassyAgreement['status'], extra: Partial<EmbassyAgreement> = {}): EmbassyAgreement => ({
  id: `host-${status}`, hostUid: 'host', guestUid: 'guest', status,
  priceAgreed: 300, feeArrearsMonths: 0, createdMonth: 1,
  priceSettled: false, dissolveEffectiveMonth: null, rejectedMonth: null,
  hostNameAr: 'المضيفة', guestNameAr: 'الضيفة', ...extra,
});
const agreements = [
  ag('pending'), ag('active'), ag('suspended', { feeArrearsMonths: 2 }), ag('dissolved'),
];
const view = embassyAllianceView(agreements, 120);
ok(view.pendingCount === 1 && view.activeCount === 1
  && view.suspendedCount === 1 && view.nonDissolvedCount === 3,
  'counts separate pending/active/suspended/non-dissolved');
ok(view.currentFeeGold === 300 && computeEmbassyFee(120) === 300
  && computeEmbassyFee(80) === 200 && computeEmbassyFee(100) === 250,
  'monthly fee formula unchanged');
ok(flat(view.worksAr).includes('طلب سفارة وموافقة أو رفض المضيف')
  && flat(view.worksAr).includes('من غير نقل ملكيتها')
  && flat(view.worksAr).includes('السفارة النشطة بس')
  && flat(view.worksAr).includes('يدفع 80%')
  && flat(view.worksAr).includes('قصر الشعب ياخد صفر'),
  'works text names request, plot, active-only market privilege');
ok(flat(view.doesNotWorkAr).includes('تحالف جماعي سياسي')
  && flat(view.doesNotWorkAr).includes('دفاع مشترك')
  && flat(view.doesNotWorkAr).includes('نقل أرض')
  && flat(view.doesNotWorkAr).includes('تصويت وقرارات جماعية')
  && flat(view.doesNotWorkAr).includes('عقوبات أو طرد')
  && flat(view.doesNotWorkAr).includes('مفيش خصم سفارات في البورصة')
  && flat(view.doesNotWorkAr).includes('مش بتثبت هدف'),
  'does-not-work text names absent political alliance');
ok(flat(view.feeAr).includes('الضيف يدفع الرسم الشهري 300 ذهب لقصر الشعب، مش للمضيف')
  && flat(view.feeAr).includes('مرة واحدة بس')
  && flat(view.feeAr).includes('تأخير شهرين يوقف')
  && flat(view.feeAr).includes('3 شهور يحلّ'),
  'fee text names payer, destination, thresholds');
const unknown = embassyAllianceView(agreements, null);
ok(unknown.currentFeeGold === null
  && flat(unknown.feeAr).includes('لسه مش معروف')
  && flat(unknown.feeAr).includes('مش هتخمنه')
  && flat(unknown.feeAr).includes('مش هيتخصم رسم ولا يتحسب تأخير'),
  'unknown inflation fee is not guessed or charged');
ok(flat(view.statusAr(ag('pending'))).includes('مفيش ميزة سوق ومفيش مقابل أو رسم اتخصم')
  && flat(view.statusAr(ag('pending'))).includes('شهر عالمي كامل'),
  'pending has no privilege/deduction and names rejection cooldown');
ok(flat(view.statusAr(ag('active'))).includes('ميزة السوق شغالة')
  && flat(view.statusAr(ag('active'))).includes('لسه ما اتسددش')
  && flat(view.statusAr(ag('active', { priceSettled: true }))).includes('اتسدد'),
  'active status separates privilege from consideration settlement');
ok(view.catchupDueGold(ag('suspended', { feeArrearsMonths: 2 })) === 900
  && flat(view.statusAr(ag('suspended', { feeArrearsMonths: 2 }))).includes('900 ذهب')
  && flat(view.statusAr(ag('suspended', { feeArrearsMonths: 2 }))).includes('ميزة السوق واقفة'),
  'suspended catch-up is arrears plus current month');
ok(flat(view.statusAr(ag('dissolved'))).includes('مفيش ميزة سوق'),
  'dissolved has no privilege');
ok(getActiveAlliedUids(agreements, 'guest').size === 1
  && getActiveAlliedUids([ag('pending'), ag('suspended')], 'guest').size === 0,
  'only active embassy counts as allied');
const normal = computeSaleSplit(1000, false);
const allied = computeSaleSplit(1000, true);
ok(normal.buyerPaysSilver === 1000 && normal.sellerGetsSilver === 950
  && normal.palaceGetsSilver === 50
  && allied.buyerPaysSilver === 800 && allied.sellerGetsSilver === 800
  && allied.palaceGetsSilver === 0,
  'market split numbers unchanged');
ok(EMBASSY_MIN_PRICE === 100 && EMBASSY_MAX_PRICE === 100000,
  'consideration range unchanged');
const late1 = computeMonthlyEmbassyFeeStep(ag('active'), 300, 0, 5);
const late2 = computeMonthlyEmbassyFeeStep(
  ag('active', { feeArrearsMonths: 1 }), 300, 0, 6);
const late3 = computeMonthlyEmbassyFeeStep(
  ag('suspended', { feeArrearsMonths: 2 }), 300, 0, 7);
ok(late1.nextArrears === 1 && late1.nextStatus === 'active'
  && late2.nextArrears === 2 && late2.nextStatus === 'suspended'
  && late3.nextArrears === 3 && late3.nextStatus === 'dissolved',
  'arrears thresholds unchanged');

const T = Date.UTC(2026, 11, 15, 12);
const goals = { ...createOpenGoalsState(), accountCreatedMs: T };
const card = openGoalCards(goals, 0, T, 0).find((c) => c.id === 'alliance');
ok(!!card && !card.ready && card.claimIds.length === 0
  && card.statusAr.includes('مفيش سجل تحالف جماعي مؤكد بعد'),
  'alliance goal card honestly waits for a group record');
ok(card?.rewards.map((r) => `${r.kind}:${r.amount}`).join(',') === 'diamonds:3',
  'alliance goal reward unchanged');
ok(openGoalLines(goals, 0).join('\n').includes('لا يُحسب من السفارات الثنائية'),
  'goal lines name bilateral embassies as insufficient');

const overlay = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok(overlay.includes('embassyAllianceView(agreements, worldInflationIndex)')
  && overlay.includes('allianceView.worksAr')
  && overlay.includes('allianceView.doesNotWorkAr')
  && overlay.includes('allianceView.feeAr')
  && overlay.includes('allianceView.statusAr(ag)'),
  'overlay reads the one honest alliance view');
ok(overlay.includes('إرسال الطلب مش بيخصم حاجة')
  && overlay.includes('proposeGate.reasonAr')
  && overlay.includes('EMBASSY_MAX_PRICE'),
  'overlay names no-deduction, cap and price range');
ok(!overlay.includes('التحالف النشط يمنح خصم 20% وإعفاء 5%'),
  'old compressed privilege claim removed');
const map = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok(map.includes('سفارة موقوفة (ميزة السوق واقفة)')
  && !map.includes("return 'سفارة معلّقة'"),
  'map names suspended honestly');

console.log(`v3302-alliance-embassy-honesty ${pass}/${pass + fail}`);
if (fail) process.exit(1);
