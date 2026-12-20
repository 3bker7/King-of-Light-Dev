// V3.953 — claim + build/materials claims verified by
// execution. Claim anti-repeat is a local claimed list, no
// server proof — declared. Central storage cap is 3000 per
// good and a built warehouse does not raise it — declared in
// both material branches. The level-1 picked-material header
// must not assemble one visual block of 12+ words.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { claimPressFundingSpendView, createOpenGoalsState } from '../src/game/openGoals';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { getStorageCapacityPerGood, STORAGE_BASE_PER_GOOD } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Claim face: local record, no server proof promised.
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

// Level-1 picked header: split blocks, no 12+ word assembly.
const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
check('picked header no longer one assembled block',
  !card.includes('دلوقتي البناء من غيرها ومفيش خصم.\n            </div>'));
check('picked header declares no deduction now as own block',
  card.includes('<span className="block">دلوقتي البناء من غيرها ومفيش خصم</span>'));

check('version at least V3.953',
  Number(GAME_VERSION.split('.')[1]) >= 953, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
