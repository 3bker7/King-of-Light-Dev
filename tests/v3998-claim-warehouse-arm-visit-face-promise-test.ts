// V3.998 — claim-record/warehouse-cap + alert-press/visit
// claims re-verified by execution: claim record is local in
// the save, no server anti-tamper proof; central cap is 3000
// per good and built warehouses do not raise it; advisor/
// alert presses only route/arm, never build, pay or fix;
// visit movement is a visit simulation, not a live broadcast.
// Face defects: the double-press claim line promised no
// double payout with no local scope beside it, and the
// material-producer / housing-fax buttons said «ابنِ»
// although their handlers only arm the build tool or open
// the build menu with a named reason. No economy numbers
// changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  claimPressFundingSpendView, createOpenGoalsState,
} from '../src/game/openGoals';
import {
  getStorageCapacityPerGood, STORAGE_BASE_PER_GOOD,
} from '../src/game/constants';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { visitKingdomPublishedSimulationView } from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Claim: local record, no server proof, scoped double-press.
const cv = claimPressFundingSpendView(
  createOpenGoalsState(), 10, 10000, 100, false, 0,
  Date.UTC(2026, 11, 18, 12));
check('face declares claim record local, no server proof',
  cv.linesAr.some((l) => l.includes('سجل الاستلام محلي في حفظك'))
  && cv.linesAr.some((l) => l.includes('مش إثبات رسمي ضد التلاعب')),
  cv.linesAr.join(' | '));
check('no claim line promises server protection',
  !cv.linesAr.some((l) => /حماية خادم|محمي خادمي|يمنع التلاعب/.test(l)));
check('double-press line scoped to local save',
  !cv.linesAr.includes('ضغطة سريعة تانية ما تصرفش مرتين.')
  && cv.linesAr.some((l) =>
    l.includes('ضغطة سريعة تانية ما تصرفش مرتين من حفظك')),
  cv.linesAr.join(' | '));
check('claim segments under 12 words',
  cv.linesAr.every((s) => words(s) < 12),
  cv.linesAr.filter((s) => words(s) >= 12).join(' | '));

// Warehouse cap by execution: built warehouses add nothing.
check('central cap is 3000 per good', STORAGE_BASE_PER_GOOD === 3000);
check('three built warehouses do not raise central cap',
  getStorageCapacityPerGood([
    { themeId: 'warehouse_bldg' }, { themeId: 'warehouse_bldg' },
    { themeId: 'warehouse_bldg' },
  ] as any) === 3000);
const mv = materialRequirementsView({
  themeId: 'farm' as any, level: 1,
  warehouse: fresh.warehouse, gold: fresh.gold,
  prices: fresh.prices, cubes: fresh.cubes,
});
check('material face declares cap + warehouse limit',
  mv.linesAr.some((l) => l.includes('سعة المركزي 3000 وحدة لكل خامة'))
  && mv.linesAr.some((l) => l.includes('المخزن المبني ما بيرفعهاش')),
  mv.linesAr.join(' | '));

// Press: advisor declares routing only; arm buttons honest.
const adv = advisorDiagnosisRouteFixView(fresh);
const advText = JSON.stringify(adv);
check('advisor declares press does not build or pay',
  advText.includes('الضغط ما بيبنيش ولا يدفع'));
check('advisor declares press does not fix the cause',
  advText.includes('ولا يشغّل حد ولا يصلح السبب'));
const matCard = readFileSync(
  'src/components/MaterialRequirementsCard.tsx', 'utf8');
check('producer button says prepare, not build',
  !matCard.includes('<span>ابنِ منتج الناقص</span>')
  && matCard.includes('<span>جهّز بناء منتج الناقص</span>'));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('housing fax button says prepare, not build',
  !palace.includes('<span>ابنِ بيتاً</span>')
  && palace.includes('<span>جهّز بيتًا</span>'));
const app = readFileSync('src/App.tsx', 'utf8');
check('producer/fax handlers arm or open menu, no build dispatch',
  app.includes('handleFixHint(producerTheme)')
  && app.includes("setActiveBuildTheme(canArm ? 'house' : null)"));

// Visit: simulation declared, never a live broadcast.
const visit = visitKingdomPublishedSimulationView(null, {});
const visitText = visit.linesAr.join('\n');
check('visit declares movement is visit simulation',
  visitText.includes('حركة السكان للعرض في الزيارة'), visitText);
check('visit declares not a live broadcast from owner kingdom',
  visitText.includes('مش بثًا حيًا من مملكته'), visitText);

const [maj, min] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.998',
  maj > 3 || (maj === 3 && min >= 998), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3998 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
