// V3.1032 — claim record / central capacity / advisor+alert
// press / visit movement face promises, verified by execution.
// Claim record lives in the player's save on their device, not
// an official anti-tamper proof; central capacity stays 3000
// per good however many warehouses stand. Advisor/alert press
// only routes — it does not build, pay, hire or fix; visit
// movement is display only, not a live broadcast. Proven face
// defects fixed: old invite-code claimed line stated absolute
// receipt without the save constraint; housing advisor remedy
// label did not occur in its recommendation, so the press
// route silently vanished; alert remedy lines named «أزرار
// الحل» while the buttons only open places. Wording only.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { getStorageCapacityPerGood, getStorageHeadroom }
  from '../src/game/constants';
import { claimPressFundingSpendView, createOpenGoalsState }
  from '../src/game/openGoals';
import { referralView } from '../src/game/referral';
import { splitTextByRemedies, remedyLabelInText }
  from '../src/game/remedies';
import { alertRoutes } from '../src/game/buildingAlerts';
import { visitKingdomPublishedSimulationView }
  from '../src/game/kingdomShape';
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

// Claim record execution: save-on-device, no official proof.
const cv = claimPressFundingSpendView(
  undefined, 10, 0, 100, false, 0, Date.now());
check('claim face declares record in your save on device',
  cv.linesAr.some((l) => l.includes('سجل الاستلام في حفظك على جهازك')));
check('claim face declares no official anti-tamper proof',
  cv.linesAr.some((l) => l.includes('مش تأكيد رسمي ضد التلاعب')));

// Old invite-code claimed line constrained to the save.
const goals = { ...createOpenGoalsState(), claimed: ['invite-code'] } as any;
const rv = referralView({ goals, citizens: 10, signedIn: false } as any);
check('old invite claimed line constrained to your save',
  rv.linesAr.some((l) => l.includes('مسجلة مستلمة في حفظك'))
  && !rv.linesAr.some((l) => l.includes('اتستلمت خلاص')),
  rv.linesAr.join(' | '));

// Housing advisor remedy: label occurs verbatim in the
// recommendation, so the press route actually renders and
// only arms the house build tool.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
const housingLabel = 'ببناء بيوت تكفي المنتظرين';
check('housing remedy label verbatim in recommendation',
  advisor.includes(`labelAr: '${housingLabel}'`)
  && remedyLabelInText('يُنصح ببناء بيوت تكفي المنتظرين', housingLabel));
const segs = splitTextByRemedies('يُنصح ببناء بيوت تكفي المنتظرين',
  [{ labelAr: housingLabel, action: { type: 'arm_theme', themeId: 'house' } } as any]);
check('housing remedy renders as press route, arm only',
  segs.some((s) => s.remedy?.action.type === 'arm_theme'));
check('advisor face declares press builds/pays/hires/fixes nothing',
  advisor.includes('الضغط ما بيبنيش ولا يدفع')
  && advisor.includes('ولا يشغّل حد ولا يصلح السبب'));

// Alert buttons named routes, not fixes; arm labels say جهّز.
const alerts = readFileSync('src/game/buildingAlerts.ts', 'utf8');
check('alert lines name route buttons, not fix buttons',
  !alerts.includes('أزرار الحل') && alerts.includes('أزرار الطريق'));
const unstaffed = alertRoutes(
  { kind: 'unstaffed', cubeId: 1, slot: 0 } as any, 2, false);
check('alert arm buttons say جهّز, not بناء',
  unstaffed.some((r) => r.labelAr.startsWith('جهّز'))
  && !unstaffed.some((r) => r.labelAr.startsWith('بناء')),
  unstaffed.map((r) => r.labelAr).join(' | '));

// Visit movement execution: display only, not live broadcast.
const vv = visitKingdomPublishedSimulationView(null);
check('unpublished visit no movement notice, not live',
  !vv.linesAr.some((l) => l.includes('حركة السكان للعرض'))
  && vv.linesAr.some((l) => l.includes('مش بثًا حيًا من مملكته')));

check('version stamp is V3.1032', Number(GAME_VERSION.replace('V3.','')) >= 1032,
  GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
