// V3.1044 — claim record / central capacity / advisor+alert
// press / visit movement face promises, verified by execution.
// Claim record lives in the player's save on their device, not
// an official anti-tamper proof; central capacity stays 3000
// per good however many warehouses stand. Advisor/alert press
// only routes — it does not build, pay, hire or fix; visit
// movement is display only, not a live broadcast, and presence
// «حاضر الآن» only inside its bounded window. Proven face
// defects fixed: invite-code claimed line and alliance/invest
// card lines stated absolute receipt / no-loss without the
// save constraint; warehouse/shop capacity lines showed their
// kg/litre capacity without the central 3000 limit beside it.
// Wording only. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { getStorageCapacityPerGood, getStorageHeadroom }
  from '../src/game/constants';
import {
  claimPressFundingSpendView, createOpenGoalsState, openGoalCards,
} from '../src/game/openGoals';
import { inviteCodeVerificationRewardView } from '../src/game/inviteView';
import { alertRoutes } from '../src/game/buildingAlerts';
import { visitKingdomPublishedSimulationView }
  from '../src/game/kingdomShape';
import { presenceStatusAr } from '../src/net/worldTypes';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

// Central capacity execution: three built warehouses raise
// nothing; capacity stays 3000 per good.
const wh = (id: number) => ({ id, themeId: 'warehouse_bldg' }) as any;
check('central capacity 3000 with three warehouses',
  getStorageCapacityPerGood([wh(1), wh(2), wh(3)]) === 3000);
check('headroom capped at central 3000',
  getStorageHeadroom([wh(1)], { wheat: 2990 } as any, 'wheat' as any) === 10);

// Warehouse/shop capacity lines declare the central limit
// beside their own kg/litre capacity.
const panels = readFileSync('src/components/HousePanels.tsx', 'utf8');
check('capacity lines declare central 3000 limit beside capacity',
  panels.includes('ما بيرفعش سعة المركزي 3000 وحدة لكل خامة'));

// Claim record execution: save-on-device, no official proof.
const cv = claimPressFundingSpendView(
  undefined, 10, 0, 100, false, 0, Date.now());
check('claim face declares record in your save on device',
  cv.linesAr.some((l) => l.includes('سجل الاستلام في حفظك على جهازك')));
check('claim face declares no official anti-tamper proof',
  cv.linesAr.some((l) => l.includes('مش تأكيد رسمي ضد التلاعب')));

// Invite-code claimed line constrained to the save.
const goals = { ...createOpenGoalsState(), claimed: ['invite-code'] } as any;
const iv = inviteCodeVerificationRewardView({
  goals, nowMs: Date.now(), signedIn: false, citizens: 10,
  treasurySilverTotal: 0, coinPriceSilver: 100,
});
check('invite claimed line constrained to your save',
  iv.linesAr.some((l) => l.includes('مسجلة مستلمة في حفظك'))
  && !iv.linesAr.some((l) => l.includes('جائزته استُلمت — مرة واحدة')),
  iv.linesAr.join(' | '));

// Invest/alliance card lines constrained to the save, no
// absolute no-loss / receipt promise.
const cards = openGoalCards(
  { ...createOpenGoalsState(), allianceClaimed: true } as any,
  0, Date.now()) as any[];
const invest = cards.filter((c) =>
  c.id === 'invest-500' || c.id === 'invest-2000');
check('invest nature constrained to your save',
  invest.length === 2
  && invest.every((c) => c.natureAr.includes('تراكمي')
    && !c.natureAr.includes('لا يضيع')),
  invest.map((c) => c.natureAr).join(' | '));
const alliance = cards.find((c) => c.id === 'alliance');
check('alliance claimed status constrained to your save',
  !!alliance && alliance.statusAr.includes('في حفظك')
  && !alliance.statusAr.includes('تمت المكافأة'),
  alliance?.statusAr ?? 'missing');

check('no absolute claimed status left in goal cards',
  !readFileSync('src/game/openGoals.ts', 'utf8')
    .includes('تمت المكافأة'));

// Advisor/alert press only routes; arm labels say جهّز.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
check('advisor face declares press builds/pays/hires/fixes nothing',
  advisor.includes('الضغط ما بيبنيش ولا يدفع')
  && advisor.includes('ولا يشغّل حد ولا يصلح السبب'));
const unstaffed = alertRoutes(
  { kind: 'unstaffed', cubeId: 1, slot: 0 } as any, 2, false);
check('alert arm buttons say جهّز, not بناء',
  unstaffed.some((r) => r.labelAr.startsWith('جهّز'))
  && !unstaffed.some((r) => r.labelAr.startsWith('بناء')),
  unstaffed.map((r) => r.labelAr).join(' | '));

// Visit movement execution: display only, not live broadcast;
// presence «حاضر الآن» only inside its bounded window.
const vv = visitKingdomPublishedSimulationView(null);
check('unpublished visit no movement notice, not live',
  !vv.linesAr.some((l) => l.includes('حركة السكان للعرض'))
  && vv.linesAr.some((l) => l.includes('مش بثًا حيًا من مملكته')));
const now = Date.now();
check('fresh presence live but movement display declared',
  presenceStatusAr(now, now).live
  && presenceStatusAr(now, now).labelAr.includes('مش بثًا حيًا'));
check('stale presence not live, last published picture',
  !presenceStatusAr(now - 3_600_000, now).live
  && presenceStatusAr(now - 3_600_000, now).labelAr
    .includes('آخر صورة منشورة'));

check('version stamp is V3.1044', Number(GAME_VERSION.replace('V3.','')) >= 1044,
  GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
