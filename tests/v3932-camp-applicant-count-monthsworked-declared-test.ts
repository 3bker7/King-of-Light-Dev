// V3.932 — civil-registry monthsWorked + arrival-camp representation.
// Execution: deceased monthsWorked is always written 0 (no lifetime
// work counter exists) and no component displays it — pinned, no
// invented total. Camp residentIds holds housing-queue applicants
// only, not every homeless family member, and tents are a fixed
// 2-3 visual — face defect fixed: the camp card now declares the
// count is applicants only, their families wait with them, and the
// tents are scenery, not one tent per family.
import { readFileSync, readdirSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  syncArrivalCamp, arrivalCampCardLinesAr,
} from '../src/game/arrivalCamp';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok(Number(GAME_VERSION.split('.')[1]) >= 932, 'version at least V3.932', GAME_VERSION);

// Execution 1: monthsWorked written zero, never displayed.
const mortality = readFileSync('src/game/mortality.ts', 'utf8');
ok(mortality.includes('monthsWorked: 0'),
  'deceased monthsWorked always written zero');
const componentFiles = readdirSync('src/components')
  .filter((f) => f.endsWith('.tsx'));
const displayedIn = componentFiles.filter((f) =>
  readFileSync(`src/components/${f}`, 'utf8').includes('monthsWorked'));
ok(displayedIn.length === 0,
  'monthsWorked not displayed in any component', displayedIn);

// Execution 2: homeless family — camp holds applicant only.
const T = Date.UTC(2026, 11, 18, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const head = fresh.citizens[0];
const spouse = fresh.citizens[1];
const child = fresh.citizens[2];
const familyIds = new Set([head.id, spouse.id, child.id]);
const citizens = fresh.citizens.map((c: any) => {
  if (c.id === head.id) return {
    ...c, homeCubeId: null, hotelCubeId: null, householdId: 9901,
    spouseId: spouse.id, housingRequestMonth: 0, birthMonth: fresh.totalMonths - 360, inCamp: false,
  };
  if (c.id === spouse.id) return {
    ...c, homeCubeId: null, hotelCubeId: null, householdId: 9901,
    spouseId: head.id, housingRequestMonth: null, birthMonth: fresh.totalMonths - 336, inCamp: false,
  };
  if (c.id === child.id) return {
    ...c, homeCubeId: null, hotelCubeId: null, householdId: 9901,
    parentIds: [head.id, spouse.id], housingRequestMonth: null, birthMonth: fresh.totalMonths - 96,
    inCamp: false,
  };
  return c;
});
const synced = syncArrivalCamp(citizens, fresh.cubes, fresh.totalMonths, null);
const campFamily = synced.camp.residentIds.filter((id: number) =>
  familyIds.has(id));
ok(campFamily.length === 1,
  'camp holds one applicant for the homeless family', campFamily);
const homelessFamily = synced.citizens.filter((c: any) =>
  familyIds.has(c.id) && c.homeCubeId === null);
ok(homelessFamily.length === 3,
  'all three family members are actually homeless',
  homelessFamily.map((c: any) => c.id));

// Face (defect fixed): card declares applicant-only count, family
// waiting too, tents are scenery not per-family.
const lines = arrivalCampCardLinesAr(2, ['أ', 'ب']);
ok(lines.includes('العدد ده لأصحاب الطلبات بس.'),
  'camp card declares applicant-only count', lines);
ok(lines.includes('أسرهم مستنية معاهم بلا بيت.'),
  'camp card declares families wait too', lines);
ok(lines.includes('الخيام منظر، مش خيمة لكل أسرة.'),
  'camp card declares tents are scenery', lines);
ok(lines.every((l) => wordCount(l) < 12),
  'camp card lines under 12 words', lines);

// Tent count is a fixed visual in the engine (pinned).
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(engine.includes('tentCount = camp.residentIds.length >= 4 ? 3 : 2'),
  'tent count fixed 2-3 visual pinned');

if (failures > 0) {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
}
console.log('\nall checks passed');
