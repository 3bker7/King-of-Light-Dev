// V3.1021 — claim record / central capacity / alert press /
// visit movement face promises, verified by execution.
// Claim record lives in the player's save on their device, not
// an official anti-tamper proof; central capacity stays 3000
// per good however many warehouses stand. Alert/advisor press
// only routes (arms a build tool or opens a panel) — it does
// not build, pay, hire or fix; visit movement is display only,
// not a live broadcast. Proven face defects fixed: alert route
// buttons said «بناء بيت/محل/المشروع» while handlers only arm
// the build tool; alerts title/press promised «حل» while press
// only opens routes; claim/invite lines stated absolute
// no-repeat without the save constraint and used «موثوق».
// Wording only. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { getStorageCapacityPerGood, getStorageHeadroom }
  from '../src/game/constants';
import { claimPressFundingSpendView, inviteCodeStatusAr,
  createOpenGoalsState } from '../src/game/openGoals';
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

// Claim record execution: lines declare save-on-device and no
// official anti-tamper proof; no absolute no-repeat line.
const cv = claimPressFundingSpendView(
  undefined, 10, 0, 100, false, 0, Date.now());
check('claim face declares record in your save on device',
  cv.linesAr.some((l) => l.includes('سجل الاستلام في حفظك على جهازك')));
check('claim face declares no official anti-tamper proof',
  cv.linesAr.some((l) => l.includes('مش تأكيد رسمي ضد التلاعب')));
check('claim no-repeat line constrained to your save',
  !cv.linesAr.includes('المسجل مستلم ما يتصرفش تاني.')
  && cv.linesAr.some((l) => l.includes('المسجل مستلم في حفظك')));

// Invite claim lines: constrained to the save, plain words.
const claimed = { ...createOpenGoalsState(),
  inviteCodeStatus: 'accepted', claimed: ['invite-code'] } as any;
const already = { ...createOpenGoalsState(),
  inviteCodeStatus: 'already' } as any;
check('invite claimed line constrained to your save',
  inviteCodeStatusAr(claimed).includes('في حفظك'),
  inviteCodeStatusAr(claimed));
check('invite already line constrained to your save',
  inviteCodeStatusAr(already).includes('في حفظك'),
  inviteCodeStatusAr(already));
const openGoals = readFileSync('src/game/openGoals.ts', 'utf8');
const inviteView = readFileSync('src/game/inviteView.ts', 'utf8');
check('invite faces carry no technical موثوق word',
  !openGoals.includes('موثوق') && !inviteView.includes('موثوق'));

// Alert press execution: route buttons only arm/open, labels
// must say so; hints declare the limit.
const unstaffed = alertRoutes(
  { kind: 'unstaffed', cubeId: 1, slot: 0 } as any, 2, false);
const landReq = alertRoutes(
  { kind: 'land_request', cubeId: 1, slot: 0, themeId: 'farm' } as any,
  2, false);
const labels = [...unstaffed, ...landReq].map((r) => r.labelAr);
check('alert arm buttons say جهّز, not بناء',
  labels.includes('جهّز بيتًا') && labels.includes('جهّز محلًا')
  && labels.includes('جهّز المشروع بنفسك')
  && !labels.some((l) => l.startsWith('بناء')),
  labels.join(' | '));
check('alert route hints declare press does not fix',
  unstaffed.some((r) => r.hintAr.includes('مش بيبنيه'))
  && landReq.some((r) => r.hintAr.includes('مش بيقبل الطلب')));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('alerts title names route, not fix',
  inspector.includes('التنبيهات — مشكلة وسبب وطريق')
  && !inspector.includes('التنبيهات — مشكلة وسبب وحل'));
check('alert press label names routes, not fixes',
  inspector.includes('اضغط للطرق')
  && !inspector.includes('اضغط للحلول')
  && !inspector.includes('إخفاء الحلول'));

// Advisor press declaration pinned in source lines.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
check('advisor face declares press builds/pays/hires/fixes nothing',
  advisor.includes('الضغط ما بيبنيش ولا يدفع')
  && advisor.includes('ولا يشغّل حد ولا يصلح السبب'));

// Visit movement execution: display only, not live broadcast.
const vv = visitKingdomPublishedSimulationView(null);
check('unpublished visit declares no movement notice',
  !vv.linesAr.some((l) => l.includes('حركة السكان للعرض'))
  && vv.linesAr.some((l) => l.includes('شكل المملكة غير منشور')));
check('visit face declares not a live broadcast',
  vv.linesAr.some((l) => l.includes('مش بثًا حيًا من مملكته')));

check('version stamp is V3.1021', Number(GAME_VERSION.replace('V3.','')) >= 1021,
  GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
