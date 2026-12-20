// V3.964 — claim-record + storage-cap claims re-verified by
// execution. The claim record is local in the save with no
// server anti-tamper proof, so the face must scope its
// anti-repeat line to the recorded claim, not promise an
// absolute never-again. Central storage cap is 3000 per good
// and a built warehouse does not raise it; the warehouse
// building summary itself must declare that, with its line
// break preserved. No economy numbers changed.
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
check('anti-repeat scoped to recorded claim, not absolute',
  cv.linesAr.some((l) => l.includes('المسجل مستلم في حفظك ما يتصرفش تاني'))
    && !cv.linesAr.some((l) => l.includes('المصروف خلاص ما يتصرفش تاني')),
  cv.linesAr.join(' | '));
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

// Material face declares cap + warehouse limit, both levels.
for (const level of [1, 2] as const) {
  const mv = materialRequirementsView({
    themeId: 'farm' as any, level,
    warehouse: fresh.warehouse, gold: fresh.gold,
    prices: fresh.prices, cubes: fresh.cubes,
  });
  check(`level ${level} face declares central cap 3000`,
    mv.linesAr.some((l) => l.includes('سعة المركزي 3000 وحدة لكل خامة')),
    mv.linesAr.join(' | '));
  check(`level ${level} face declares warehouse does not raise it`,
    mv.linesAr.some((l) => l.includes('المخزن المبني ما بيرفعهاش')));
  check(`level ${level} material segments under 12 words`,
    mv.linesAr.every((s) => words(s) < 12),
    mv.linesAr.filter((s) => words(s) >= 12).join(' | '));
}

// Warehouse building summary declares the central limit itself.
const info = getBuildingInfo('warehouse_bldg' as any);
check('warehouse summary declares central cap not raised',
  !!info && info.summary.includes('ما بيرفعش سعة المركزي 3000'),
  info?.summary ?? 'no info');
check('warehouse summary segments under 12 words',
  !!info && info.summary.split('\n').every((s) => words(s) < 12),
  info?.summary ?? 'no info');
const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
check('building summary preserves explicit breaks',
  /whitespace-pre-line[^>]*>\{info\.summary\}/.test(card));

check('version at least V3.964',
  Number(GAME_VERSION.replace('V3.','')) >= 964, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
