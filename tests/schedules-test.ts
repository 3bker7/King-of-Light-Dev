// Noor Al-Shaab — V5 Prompt 1 Part 2 (daily schedules) truth audit
// Run: bun tests/schedules-test.ts
import { createFreshGameState } from '../src/game/gameState';
import { getCitizenShift, getSchedulePhase } from '../src/game/schedules';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// The schedule module verifies the job against a REAL player-owned cube carrying the
// exact theme — so the test kingdom must actually contain those buildings.
const rawBase: any = createFreshGameState(1_000_000);
const themeByCubeId: Record<number, string> = { 118: 'bakery', 119: 'sea', 129: 'quarry', 141: 'clinic' };
const base: any = {
  ...rawBase,
  cubes: rawBase.cubes.map((c: any) => (themeByCubeId[c.id] ? { ...c, themeId: themeByCubeId[c.id] } : c)),
};
const TM = base.totalMonths;
const atMinute = (st: any, minute: number) => ({ ...st, clock: { secondsOfDay: minute * 60, totalGameSeconds: ((minute * 60 - 8 * 3600) + 86400) % 86400 } }); // V3.2771: one-clock invariant derives time-of-day from totalGameSeconds (08:00 start)
const mkCit = (id: number, patch: any): any => ({
  ...base.citizens[0], id, householdId: 9000 + id, spouseId: null,
  birthMonth: TM - 30, jobCubeId: null, jobThemeId: null, ...patch,
});

const baker = mkCit(201, { jobCubeId: 118, jobThemeId: 'bakery' });
const fisher = mkCit(202, { jobCubeId: 119, jobThemeId: 'sea' });
const quarryman = mkCit(203, { jobCubeId: 129, jobThemeId: 'quarry' });
const doctor = mkCit(204, { jobCubeId: 141, jobThemeId: 'clinic' });
const child = mkCit(205, { birthMonth: TM - 8, jobCubeId: 118, jobThemeId: 'bakery' }); // forged job on a child
const unemployed = mkCit(206, {});

// Templates + jitter bounds (locked: EARLY 06-16, DAY 08-18, jitter ±30)
{
  const b = getCitizenShift(baker, base);
  check('baker gets the EARLY template', b?.template === 'EARLY', JSON.stringify(b));
  check('baker shift within 06:00±30 -> 16:00±30', !!b && b.startMinute >= 330 && b.startMinute <= 390 && b.endMinute >= 930 && b.endMinute <= 990);
  check('fisher is EARLY too', getCitizenShift(fisher, base)?.template === 'EARLY');
  const q = getCitizenShift(quarryman, base);
  check('quarry worker gets the DAY template', q?.template === 'DAY', JSON.stringify(q));
  check('DAY shift within 08:00±30 -> 18:00±30, never crossing midnight', !!q && q.startMinute >= 450 && q.startMinute <= 510 && q.endMinute >= 1050 && q.endMinute <= 1110 && q.endMinute < 1440);
  check('clinic worker is DAY (not in the EARLY list)', getCitizenShift(doctor, base)?.template === 'DAY');
  check('jitter is deterministic per citizen', JSON.stringify(getCitizenShift(baker, base)) === JSON.stringify(b));
  check('different citizens may differ (jitter varies by id)', [201, 202, 203, 204, 207, 208].some((id) =>
    JSON.stringify(getCitizenShift(mkCit(id, { jobCubeId: 118, jobThemeId: 'bakery' }), base)) !== JSON.stringify(b)));
}

// The truth audit: bodies (phases) at sampled hours
check('baker at 07:00 is working', getSchedulePhase(baker, atMinute(base, 420)) === 'working');
check('baker at 12:00 is working', getSchedulePhase(baker, atMinute(base, 720)) === 'working');
check('baker at 04:00 is asleep', getSchedulePhase(baker, atMinute(base, 240)) === 'sleep');
check('baker at 23:00 is asleep', getSchedulePhase(baker, atMinute(base, 1380)) === 'sleep');
check('day worker at 12:00 is working', getSchedulePhase(quarryman, atMinute(base, 720)) === 'working');
check('day worker at 06:30 is still home (morning)', getSchedulePhase(quarryman, atMinute(base, 390)) === 'home_morning');
check('day worker at 23:30 is asleep', getSchedulePhase(quarryman, atMinute(base, 1410)) === 'sleep');
check('day worker in the evening (19:30) is in evening phase', getSchedulePhase(quarryman, atMinute(base, 1170)) === 'evening');

// Forgery resistance
check('a child with a forged job gets NO work shift', (() => { const s = getCitizenShift(child, base); return s === null || s.template === 'SCHOOL'; })());
check('the forged child is never working at noon', getSchedulePhase(child, atMinute(base, 720)) !== 'working');
check('unemployed adult has no shift', getCitizenShift(unemployed, base) === null);
check('unemployed is never working or commuting', !['working', 'commute'].includes(getSchedulePhase(unemployed, atMinute(base, 720))));
check('unemployed sleeps at 23:00 like everyone else', getSchedulePhase(unemployed, atMinute(base, 1380)) === 'sleep');

// Night emptiness: at 03:00 every non-night citizen sleeps
{
  const everyone = [baker, fisher, quarryman, doctor, child, unemployed];
  check('at 03:00 the whole sample sleeps', everyone.every((c) => getSchedulePhase(c, atMinute(base, 180)) === 'sleep'));
}

console.log(`\n==== SCHEDULES RESULT: ${pass} passed, ${fail} failed ====`);
