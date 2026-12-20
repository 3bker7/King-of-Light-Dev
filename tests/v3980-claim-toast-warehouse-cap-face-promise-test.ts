// V3.980 — claim-record + warehouse-cap claims re-verified by
// execution: the claim record is local in the save with no
// server anti-tamper proof, so refusal toasts must scope the
// anti-repeat to the recorded claim, not promise an absolute
// never-again; central storage cap is 3000 per good and a
// built warehouse does not raise it, so the warehouse/shop
// limits line must declare the 3000 cap beside the
// does-not-expand declaration. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  claimPressFundingSpendView, createOpenGoalsState,
} from '../src/game/openGoals';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { getBuildingInfo } from '../src/game/buildingInfo';
import {
  getStorageCapacityPerGood, STORAGE_BASE_PER_GOOD,
} from '../src/game/constants';
import {
  warehouseShopShipmentCapacityTransportView,
} from '../src/game/warehouseShopView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Claim face: local record, no server proof, scoped anti-repeat.
const cv = claimPressFundingSpendView(
  createOpenGoalsState(), 10, 10000, 100, false, 0,
  Date.UTC(2026, 11, 18, 12));
check('face declares claim record local',
  cv.linesAr.some((l) => l.includes('سجل الاستلام في حفظك على جهازك')),
  cv.linesAr.join(' | '));
check('face declares no server anti-tamper proof',
  cv.linesAr.some((l) => l.includes('مش تأكيد رسمي ضد التلاعب')));
check('no claim line promises server protection',
  !cv.linesAr.some((l) => /حماية خادم|محمي خادمي|يمنع التلاعب/.test(l)),
  cv.linesAr.join(' | '));
check('anti-repeat scoped to recorded claim',
  cv.linesAr.some((l) => l.includes('المسجل مستلم في حفظك ما يتصرفش تاني')));
const gs = readFileSync('src/game/gameState.ts', 'utf8');
check('no refusal toast promises absolute never-again',
  !gs.includes('مفيش استلام تاني'));
check('open-goal refusal scoped to local record',
  gs.includes('المسجلة مستلمة في حفظك — مفيش صرف تاني منها'));
check('objective refusal scoped to local record',
  (gs.match(/المسجلة مستلمة في حفظك/g) ?? []).length >= 2);
check('claim segments under 12 words',
  cv.linesAr.every((s) => words(s) < 12),
  cv.linesAr.filter((s) => words(s) >= 12).join(' | '));

// Storage cap by execution: built warehouses add nothing.
check('central cap is 3000 per good', STORAGE_BASE_PER_GOOD === 3000);
const withWarehouses: any = [
  { themeId: 'warehouse_bldg' }, { themeId: 'warehouse_bldg' },
  { themeId: 'warehouse_bldg' },
];
check('built warehouses do not raise central cap',
  getStorageCapacityPerGood(withWarehouses) === 3000,
  String(getStorageCapacityPerGood(withWarehouses)));
check('cap same with no buildings',
  getStorageCapacityPerGood([] as any) === 3000);
const mv = materialRequirementsView({
  themeId: 'farm' as any, level: 1,
  warehouse: fresh.warehouse, gold: fresh.gold,
  prices: fresh.prices, cubes: fresh.cubes,
});
check('material face declares cap + warehouse limit',
  mv.linesAr.some((l) => l.includes('سعة المركزي 3000 وحدة لكل خامة'))
  && mv.linesAr.some((l) => l.includes('المخزن المبني ما بيرفعهاش')),
  mv.linesAr.join(' | '));
const info = getBuildingInfo('warehouse_bldg' as any);
check('warehouse summary declares central cap not raised',
  !!info && info.summary.includes('ما بيرفعش سعة المركزي 3000'),
  info?.summary ?? 'no info');
const wv = warehouseShopShipmentCapacityTransportView(fresh, 129, 0);
const limits = wv.linesAr.find((l) => l.startsWith('الحدود:')) ?? '';
check('limits line declares built warehouse does not expand central',
  limits.includes('المخزن المبني ما بيوسّعوش'), limits);
check('limits line declares central cap 3000 per good',
  limits.includes('سعة المركزي 3000 وحدة لكل خامة'), limits);
check('limits segments under 12 words',
  limits.split('\n').every((s) => words(s) < 12), limits);

const [maj, min] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.980',
  maj > 3 || (maj === 3 && min >= 980), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3980 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
