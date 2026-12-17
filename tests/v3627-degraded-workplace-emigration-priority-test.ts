// V3.627 — reconcile emigration priority reads raw job records:
// a worker in a degraded stopped workplace (produces nothing, paid
// no wage, walks to no shift — V3.552/V3.621), a demolished
// workplace, or a degraded second slot was read as employed, so a
// younger truly-jobless single left the kingdom before the older
// stopped worker. Same law as workingCitizenIds (V3.611): callers
// pass the standing-workplace set. Standing controls keep leaving
// last.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { reconcileCitizens } from '../src/game/citizens';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.627', parseFloat(GAME_VERSION.slice(1)) >= 3.627, GAME_VERSION);

const base: any = createFreshGameState();
const totalMonths = base.totalMonths;
// Older single A (stopped-seat holder) vs younger single B (jobless).
// Shrink by one: priority 1 removes the oldest unemployed single.
const departedId = (workingIds: ReadonlySet<number>): number => {
  const a = {
    ...base.citizens[0], id: 9001, spouseId: null, householdId: 9001,
    birthMonth: totalMonths - 40 * 12,
    jobCubeId: 5, jobSlot: 0, jobThemeId: 'quarry', employerId: null,
    parentIds: null,
  };
  const b = {
    ...base.citizens[1], id: 9002, spouseId: null, householdId: 9002,
    birthMonth: totalMonths - 25 * 12,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    parentIds: null,
  };
  const rec = reconcileCitizens({
    citizens: [a, b] as any,
    nextCitizenId: 9003,
    population: 1,
    totalMonths,
    citizenWealth: 0,
    policeRecords: [],
    workingIds,
  } as any);
  return rec.departedCitizens[0]?.id ?? -1;
};

// Stopped / demolished / degraded-second-slot seat: A is not in the
// standing set, so A is unemployed and, being oldest, leaves first.
ok('degraded workplace: stopped worker leaves first',
  departedId(new Set()) === 9001, String(departedId(new Set())));
// Standing workplace (first or second slot): A really works, so the
// jobless younger single still leaves first.
ok('standing workplace: jobless leaves first',
  departedId(new Set([9001])) === 9002, String(departedId(new Set([9001]))));

console.log(fails ? `${fails} FAIL` : 'v3627 ok');
process.exit(fails ? 1 : 0);
