// V3.361 — embassy fee arrears on an ACTIVE agreement.
// Defect proven by execution: an active embassy with one missed
// month (feeArrearsMonths=1, fee 250) paid only the current 250 at
// the next monthly processing and its arrears were erased to 0 —
// the missed month's fee was forgiven and the People's Palace lost
// it — while a suspended embassy owed arrears + current (750 for
// 2 missed). The display agreed with the forgiveness: catch-up due
// showed 0 and no line named the arrears. Fix, no fee/threshold
// numbers change: active and suspended owe the same arrears +
// current month, paid in full or arrears + 1 (2 suspends, 3
// dissolves, no partial), and both views declare the amount due
// before the processing. Privilege stays ACTIVE-agreement-only.
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  computeMonthlyEmbassyFeeStep,
  embassyAllianceView,
  embassyRequestFeePrivilegeView,
  getActiveAlliedUids,
} from '../src/net/worldEmbassies';
import type { EmbassyAgreement } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.361', GAME_VERSION);

const ag = (
  status: EmbassyAgreement['status'],
  arrears = 0
): EmbassyAgreement => ({
  id: `host-${status}`, hostUid: 'host', guestUid: 'me', status,
  priceAgreed: 500, feeArrearsMonths: arrears, createdMonth: 1,
  priceSettled: true, dissolveEffectiveMonth: null, rejectedMonth: null,
  hostNameAr: 'المضيفة', guestNameAr: 'الضيفة',
});

// 1. The defect: active + 1 missed month owes 500, not 250.
const rich = computeMonthlyEmbassyFeeStep(ag('active', 1), 250, 1000, 10);
ok(rich.feePaid === 500 && rich.nextArrears === 0 && rich.nextStatus === 'active',
  'active arrears paid in full: arrears + current', JSON.stringify(rich));

// 2. Covering only the current month no longer erases the debt:
//    nothing is paid, arrears reach 2 and the embassy suspends.
const short = computeMonthlyEmbassyFeeStep(ag('active', 1), 250, 250, 10);
ok(short.feePaid === 0 && short.nextArrears === 2 && short.nextStatus === 'suspended',
  'current-month-only gold does not erase arrears', JSON.stringify(short));

// 3. Unchanged paths: clean active pays one fee; suspended catch-up
//    and thresholds are exactly as before.
const clean = computeMonthlyEmbassyFeeStep(ag('active', 0), 250, 250, 10);
ok(clean.feePaid === 250 && clean.nextArrears === 0 && clean.nextStatus === 'active',
  'clean active pays exactly one monthly fee');
const revived = computeMonthlyEmbassyFeeStep(ag('suspended', 2), 250, 750, 10);
ok(revived.feePaid === 750 && revived.nextStatus === 'active' && revived.nextArrears === 0,
  'suspended catch-up unchanged');
const late1 = computeMonthlyEmbassyFeeStep(ag('active', 0), 250, 0, 10);
const late3 = computeMonthlyEmbassyFeeStep(ag('suspended', 2), 250, 0, 10);
ok(late1.nextArrears === 1 && late1.nextStatus === 'active'
  && late3.nextArrears === 3 && late3.nextStatus === 'dissolved',
  'arrears thresholds unchanged (1 active, 3 dissolved)');

// 4. Pending/dissolved still pay nothing and gain no privilege.
for (const st of ['pending', 'dissolved'] as const) {
  const step = computeMonthlyEmbassyFeeStep(ag(st), 250, 1000, 10);
  ok(step.feePaid === 0 && getActiveAlliedUids([ag(st)], 'me').size === 0,
    `${st}: no fee, no privilege`);
}
ok(getActiveAlliedUids([ag('active', 1)], 'me').has('host')
  && getActiveAlliedUids([ag('suspended', 2)], 'me').size === 0,
  'privilege still reads the ACTIVE agreement only');

// 5. Display declares the active arrears before processing.
const alliance = embassyAllianceView([ag('active', 1)], 100);
ok(alliance.catchupDueGold(ag('active', 1)) === 500
  && alliance.statusAr(ag('active', 1)).includes('500 ذهب')
  && alliance.statusAr(ag('active', 1)).includes('مش بتتمسح بدفع شهر واحد'),
  'alliance view names active arrears due');
const view = embassyRequestFeePrivilegeView({
  agreements: [ag('active', 1)], myUid: 'me', worldInflationIndex: 100,
  pendingPaymentGold: 0, embassyPlotAgreementIds: [],
});
ok(view.monthlyFeeAsGuestGold === 250 && view.catchupDueAsGuestGold === 500
  && view.linesAr[2].includes('500 ذهب'),
  'request/fee view declares arrears + current due', JSON.stringify(view.linesAr[2]));

console.log(`v3361 embassy active arrears fee: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
