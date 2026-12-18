// V3.340 — embassy/alliance request, fee and privilege honesty.
// Bilateral request with host consent and a suitable plot, guest-only
// monthly fee to the People's Palace settled only inside the guest's
// monthly processing (no pay-now button), ACTIVE-only allied market
// privilege at the 80% split. No collective political alliance, no
// numbers changed. Defects fixed: suspended text promised a payment
// press that does not exist, missing-plot text invented its reason,
// and the propose button stayed enabled for a pair that would refuse.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  checkEmbassyAcceptance,
  computeEmbassyFee,
  computeMonthlyEmbassyFeeStep,
  embassyAllianceView,
  embassyProposeGate,
  embassyRequestFeePrivilegeView,
  getActiveAlliedUids,
} from '../src/net/worldEmbassies';
import { computeSaleSplitSilver } from '../src/net/marketCurrency';
import type { EmbassyAgreement } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
// V3.926: face lines were shortened into explicit short segments
// (under-12-words law); normalize whitespace before phrase checks.
const norm = (s: string) => s.replace(/\s+/g, ' ');
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.340 (${GAME_VERSION})`);

const ag = (
  id: string,
  hostUid: string,
  guestUid: string,
  status: EmbassyAgreement['status'],
  extra: Partial<EmbassyAgreement> = {}
): EmbassyAgreement => ({
  id, hostUid, guestUid, status,
  priceAgreed: 300, feeArrearsMonths: 0, createdMonth: 1,
  priceSettled: false, dissolveEffectiveMonth: null, rejectedMonth: null,
  hostNameAr: 'المضيفة', guestNameAr: 'الضيفة', ...extra,
});

const agreements = [
  ag('in-pending', 'me', 'ally1', 'pending'),
  ag('out-pending', 'ally2', 'me', 'pending'),
  ag('host-active', 'me', 'ally3', 'active', { priceSettled: true }),
  ag('guest-active', 'ally4', 'me', 'active'),
  ag('guest-suspended', 'ally5', 'me', 'suspended', { feeArrearsMonths: 2 }),
  ag('old-dissolved', 'ally6', 'me', 'dissolved', { rejectedMonth: 10 }),
  ag('other', 'x', 'y', 'active'),
];
const view = embassyRequestFeePrivilegeView({
  agreements,
  myUid: 'me',
  worldInflationIndex: 120,
  pendingPaymentGold: 450,
  embassyPlotAgreementIds: [],
});
ok(view.titleAr === 'السفارة والتحالف — طلب ورسم وامتياز'
  && view.incomingPending === 1 && view.outgoingPending === 1
  && view.activeAsHost === 1 && view.activeAsGuest === 1
  && view.suspendedCount === 1 && view.dissolvedCount === 1
  && view.slotsUsed === 5 && view.slotsFree === 0,
  'live counts separate direction/status, slots capped at 4 free floor');
ok(view.currentFeeGold === 300 && computeEmbassyFee(120) === 300
  && view.monthlyFeeAsGuestGold === 600
  && view.catchupDueAsGuestGold === 900
  && view.unsettledConsiderationAsGuestGold === 600
  && view.pendingCollectGold === 450
  && view.hostedWithoutPlotCount === 1,
  'fee/catchup/unsettled/collect/plot counts are live and exact');
ok(view.linesAr.length === 5
  && norm(view.linesAr[0]).includes('إرسال الطلب مش بيخصم حاجة')
  && norm(view.linesAr[0]).includes('ملكيتها تفضل له')
  && norm(view.linesAr[1]).includes('الضيف بس يدفع 300 ذهب شهريًا لقصر الشعب مش للمضيف')
  && norm(view.linesAr[1]).includes('مفيش زر دفع فوري')
  && norm(view.linesAr[1]).includes('تأخير شهرين يوقف الامتياز و3 شهور يحلّ')
  && norm(view.linesAr[2]).includes('متأخرات سفاراتك النشطة المتأخرة والموقوفة 900 ذهب')
  && norm(view.linesAr[3]).includes('النشطة بس تفتح عروض «للحلفاء فقط»')
  && norm(view.linesAr[3]).includes('يدفع 80%')
  && norm(view.linesAr[3]).includes('مفيش خصم بورصة ولا دفاع مشترك ولا تحالف جماعي')
  && norm(view.linesAr[4]).includes('سبب غيابها مش مسجل'),
  'lines declare request, fee, arrears, privilege and plot limits');

const unknown = embassyRequestFeePrivilegeView({
  agreements, myUid: 'me', worldInflationIndex: null,
  pendingPaymentGold: 0, embassyPlotAgreementIds: ['host-active'],
});
ok(unknown.currentFeeGold === null && unknown.monthlyFeeAsGuestGold === null
  && unknown.catchupDueAsGuestGold === null
  && unknown.hostedWithoutPlotCount === 0
  && unknown.linesAr[1].includes('مش هيتخصم رسم ولا يتحسب تأخير'),
  'unknown inflation fee is never guessed');

// Defect: suspended revival is monthly processing, not a press.
const alliance = embassyAllianceView(agreements, 120);
const suspendedText = alliance.statusAr(agreements[4]);
ok(norm(suspendedText).includes('مفيش زر دفع فوري')
  && norm(suspendedText).includes('ترجع نشطة بمعالجة شهر الضيف')
  && norm(suspendedText).includes('900 ذهب'),
  'suspended text names monthly processing, no phantom pay press');
const stepPoor = computeMonthlyEmbassyFeeStep(agreements[4], 300, 899, 5);
const stepRich = computeMonthlyEmbassyFeeStep(agreements[4], 300, 900, 5);
ok(stepPoor.nextStatus === 'dissolved' && stepPoor.feePaid === 0
  && stepRich.nextStatus === 'active' && stepRich.feePaid === 900
  && stepRich.nextArrears === 0,
  'engine: catchup 900 revives, shortfall at 3 arrears dissolves');

// Privilege: active only, exact 80% split, palace zero.
ok(getActiveAlliedUids(agreements, 'me').size === 2
  && getActiveAlliedUids([agreements[0], agreements[4]], 'me').size === 0,
  'only active embassies count as allied');
const allied = computeSaleSplitSilver(1000, true);
const normal = computeSaleSplitSilver(1000, false);
ok(allied.buyerPaysSilver === 800 && allied.sellerGetsSilver === 800
  && allied.palaceGetsSilver === 0
  && normal.buyerPaysSilver === 1000 && normal.sellerGetsSilver === 950
  && normal.palaceGetsSilver === 50,
  'allied split 80/80/0 vs normal 100/95/5 exact');

// Defect: propose gate names refusal before the press.
const gateBase = { agreements, myUid: 'me', priceAgreed: 300, currentWorldMonth: 10 };
ok(!embassyProposeGate({ ...gateBase, targetHostUid: 'ally2' }).ok,
  'propose gate refuses existing pending pair before press');
ok(!embassyProposeGate({ ...gateBase, targetHostUid: 'ally6' }).ok,
  'propose gate refuses rejection cooldown month before press');
ok(embassyProposeGate({
  agreements: [], myUid: 'me', targetHostUid: 'ally9',
  priceAgreed: 300, currentWorldMonth: 10,
}).ok, 'propose gate allows a clean pair');
ok(!embassyProposeGate({
  agreements: [], myUid: 'me', targetHostUid: 'ally9',
  priceAgreed: 99, currentWorldMonth: 10,
}).ok, 'propose gate refuses below-minimum consideration');
ok(!embassyProposeGate({ ...gateBase, targetHostUid: 'newhost' }).ok,
  'propose gate refuses when slots are full');

// Acceptance gate reused by overlay: full other slots refuse by name.
ok(!checkEmbassyAcceptance(agreements[0], 'me', 4).ok
  && checkEmbassyAcceptance(agreements[0], 'me', 3).ok,
  'acceptance gate names full slots, allows under cap');

// Overlay wiring: view card, gates, no invented plot reason.
const overlay = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
const embassiesSrc = readFileSync('src/net/worldEmbassies.ts', 'utf8');
ok(overlay.includes('embassyRequestFeePrivilegeView({')
  && overlay.includes('requestFeePrivilegeView.titleAr')
  && overlay.includes('embassyProposeGate({')
  && overlay.includes('disabled={busy || !proposeGate.ok}')
  && overlay.includes('checkEmbassyAcceptance(')
  && overlay.includes('disabled={busy || !acceptGate.ok}')
  && norm(embassiesSrc).includes('سبب غيابها مش مسجل')
  && !overlay.includes('لعدم توفر أرض حدودية فارغة'),
  'overlay reads the view, gates both buttons, invents no plot reason');

console.log(`v3340 embassy request fee privilege: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
